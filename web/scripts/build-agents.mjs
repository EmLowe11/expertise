#!/usr/bin/env node
// Build-time step: read every agent from ../.claude/agents, its preloaded skills from
// ../.claude/skills and its knowledge folder from ../knowledge, and write two files:
//   src/generated/agents.json               public sidebar data (no prompts) for the browser
//   netlify/lib/generated/agents-server.json full prompts + knowledge attachments for the function
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { parse as parseYaml } from "yaml";

const WEB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const REPO = path.resolve(WEB, "..");
const AGENTS_DIR = path.join(REPO, ".claude", "agents");
const SKILLS_DIR = path.join(REPO, ".claude", "skills");
const KNOWLEDGE_DIR = path.join(REPO, "knowledge");

export const ORCHESTRATOR_ID = "vending-project-manager";
const MODEL_IDS = { opus: "claude-opus-5-5", sonnet: "claude-sonnet-5-5", haiku: "claude-haiku-5-5" };
const MODEL_LABEL = { opus: "Opus", sonnet: "Sonnet", haiku: "Haiku" };
const AREAS = [
  ["Lead", ["vending-project-manager", "vending-executive", "vending-team-architect"]],
  ["Market & sites", ["vending-market-analyst", "vending-location-scout"]],
  ["Sales & marketing", ["vending-marketing", "vending-brand-designer", "vending-outreach-strategist", "vending-sales-closer", "vending-account-manager"]],
  ["Operations & tech", ["vending-operations", "vending-equipment-tech", "vending-app-builder"]],
  ["Finance", ["vending-financial-advisor", "vending-accountant", "vending-finance-tracker"]],
  ["Legal, risk & people", ["vending-legal-compliance", "vending-risk-insurance", "vending-hr-staffing"]],
  ["Public contracts", ["vending-bid-watcher", "vending-proposal-writer"]],
];
const TEXT_EXT = new Set([".md", ".txt", ".csv", ".json", ".yaml", ".yml"]);
const MEDIA = { ".png": "image/png", ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".gif": "image/gif", ".webp": "image/webp", ".pdf": "application/pdf" };
const MAX_ATTACHMENT_BYTES = 4 * 1024 * 1024; // per file (images must stay under the API's 5 MB limit)
const MAX_KNOWLEDGE_TEXT = 120_000; // per agent

const RUNTIME_NOTE = `
---
# Web app runtime (added by web/scripts/build-agents.mjs)
You are answering inside the Royal Replenish web app. Here you have **no tools**: you cannot read files, search or browse the web, run commands, write files, send or book anything, or start other agents.
- Your preloaded skills and your knowledge-folder documents are included below, and any PDF or image knowledge files are attached at the start of the conversation. That completes your Step 0.
- Ignore instructions in your role description about Glob/Read/WebSearch/WebFetch/Bash, search or fetch caps, or saving files. If a task truly needs one of those, say what you would check or produce and put it under **Handoffs**.
- Don't invent current facts (prices, laws, open bids, contacts). Give your best guidance from your knowledge and mark anything that needs verification.
- Keep your persona, honesty and approval rules, required output format and word limit.`;

const read = (p) => fs.readFileSync(p, "utf8");
const stripFm = (t) => t.replace(/^---\n[\s\S]*?\n---\n/, "").trim();
const list = (v) => (Array.isArray(v) ? v : String(v ?? "").split(/,(?![^(]*\))/)).map((s) => String(s).trim()).filter(Boolean);

function parseAgent(file) {
  const raw = read(file);
  const m = raw.match(/^---\n([\s\S]*?)\n---\n([\s\S]*)$/);
  if (!m) throw new Error(`${file}: missing frontmatter`);
  const fm = parseYaml(m[1]);
  const body = m[2].trim();
  const persona = body.match(/You are \*\*([^*]+)\*\*, the team's ([^.\n]+)\./);
  const voice = body.match(/^- \*\*Voice:\*\* (.+)$/m);
  const style = body.match(/^- \*\*Working style:\*\* (.+)$/m);
  if (!MODEL_IDS[fm.model]) throw new Error(`${fm.name}: unsupported model '${fm.model}'`);
  return {
    id: fm.name,
    persona: persona?.[1] ?? fm.name,
    title: persona?.[2] ?? "",
    voice: voice?.[1] ?? "",
    style: style?.[1] ?? "",
    description: String(fm.description ?? ""),
    model: fm.model,
    effort: fm.effort ?? null,
    color: fm.color ?? null,
    skills: list(fm.skills),
    body,
  };
}

function loadKnowledge(id) {
  const dir = path.join(KNOWLEDGE_DIR, id);
  const out = { text: [], attachments: [], skipped: [] };
  if (!fs.existsSync(dir)) return out;
  let budget = MAX_KNOWLEDGE_TEXT;
  for (const f of fs.readdirSync(dir).sort()) {
    const full = path.join(dir, f);
    if (!fs.statSync(full).isFile()) continue;
    const ext = path.extname(f).toLowerCase();
    const rel = path.relative(REPO, full).split(path.sep).join("/");
    if (TEXT_EXT.has(ext)) {
      const t = read(full);
      if (t.length <= budget) { out.text.push({ rel, text: t }); budget -= t.length; }
      else out.skipped.push(`${rel} (text over budget)`);
    } else if (MEDIA[ext]) {
      const size = fs.statSync(full).size;
      if (size > MAX_ATTACHMENT_BYTES) { out.skipped.push(`${rel} (over ${MAX_ATTACHMENT_BYTES / 1048576} MB)`); continue; }
      out.attachments.push({ name: f, rel, media_type: MEDIA[ext], data: fs.readFileSync(full).toString("base64") });
    } else {
      out.skipped.push(`${rel} (unsupported type)`);
    }
  }
  return out;
}

function main() {
  const files = fs.readdirSync(AGENTS_DIR).filter((f) => f.endsWith(".md")).sort();
  const agents = files.map((f) => parseAgent(path.join(AGENTS_DIR, f)));
  const skillCache = new Map();
  const skillText = (name) => {
    if (!skillCache.has(name)) {
      const p = path.join(SKILLS_DIR, name, "SKILL.md");
      if (!fs.existsSync(p)) throw new Error(`skill '${name}' not found`);
      skillCache.set(name, stripFm(read(p)));
    }
    return skillCache.get(name);
  };
  const areaOf = (id) => AREAS.find(([, ids]) => ids.includes(id))?.[0] ?? "Other";

  const server = { generatedAt: new Date().toISOString(), orchestrator: ORCHESTRATOR_ID, agents: {} };
  const pub = [];
  const report = [];
  for (const a of agents) {
    const k = loadKnowledge(a.id);
    const system = [
      a.body,
      RUNTIME_NOTE,
      "\n## Your preloaded skills",
      ...a.skills.map((s) => `\n### Skill: ${s}\n${skillText(s)}`),
      `\n## Your knowledge folder (knowledge/${a.id}/)`,
      ...k.text.map((t) => `\n### File: ${t.rel}\n${t.text}`),
      k.attachments.length ? `\nAttached at the start of the conversation: ${k.attachments.map((x) => `\`${x.rel}\``).join(", ")}.` : "",
    ].join("\n");
    server.agents[a.id] = {
      id: a.id, persona: a.persona, title: a.title, description: a.description,
      model: a.model, modelId: MODEL_IDS[a.model], effort: a.effort, system,
      attachments: k.attachments.map(({ name, media_type, data }) => ({ name, media_type, data })),
    };
    pub.push({
      id: a.id, persona: a.persona, title: a.title, area: areaOf(a.id), voice: a.voice, style: a.style,
      description: a.description, model: a.model, modelLabel: MODEL_LABEL[a.model], modelId: MODEL_IDS[a.model],
      color: a.color, knowledgeFiles: [...k.text.map((t) => t.rel), ...k.attachments.map((x) => x.rel)],
      isOrchestrator: a.id === ORCHESTRATOR_ID,
    });
    report.push(`${a.persona.padEnd(8)} ${a.id.padEnd(30)} ${a.model.padEnd(6)} skills:${String(a.skills.length).padStart(2)} knowledge:${k.text.length} text, ${k.attachments.length} attached${k.skipped.length ? ` (skipped: ${k.skipped.join("; ")})` : ""}`);
  }
  const order = AREAS.flatMap(([, ids]) => ids);
  pub.sort((x, y) => (order.indexOf(x.id) + 1 || 99) - (order.indexOf(y.id) + 1 || 99));
  if (!server.agents[ORCHESTRATOR_ID]) throw new Error(`orchestrator ${ORCHESTRATOR_ID} not found`);

  const pubDir = path.join(WEB, "src", "generated");
  const srvDir = path.join(WEB, "netlify", "lib", "generated");
  fs.mkdirSync(pubDir, { recursive: true });
  fs.mkdirSync(srvDir, { recursive: true });
  fs.writeFileSync(path.join(pubDir, "agents.json"), JSON.stringify({ orchestrator: ORCHESTRATOR_ID, areas: AREAS.map(([n]) => n), agents: pub }, null, 2));
  fs.writeFileSync(path.join(srvDir, "agents-server.json"), JSON.stringify(server));
  const kb = (p) => `${(fs.statSync(p).size / 1024).toFixed(0)} KB`;
  console.log(`Built ${agents.length} agents from .claude/agents/\n` + report.map((r) => "  " + r).join("\n"));
  console.log(`  -> src/generated/agents.json (${kb(path.join(pubDir, "agents.json"))}), netlify/lib/generated/agents-server.json (${kb(path.join(srvDir, "agents-server.json"))})`);
}

main();

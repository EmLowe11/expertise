#!/usr/bin/env node
// Ask Jade (Royal Replenish's marketing & promotions lead) a question with the Claude Agent SDK.
//
//   node ask-jade.mjs "How should I pitch a warehouse near the Sanford airport?"
//   node ask-jade.mjs --check            # load + verify Jade without calling the API
//   node ask-jade.mjs --agent vending-sales-closer "..."   # any agent in .claude/agents/
//
// Jade is loaded from .claude/agents/vending-marketing.md. Her preloaded skills
// (.claude/skills/<name>/SKILL.md) and the text files in her knowledge folder
// (knowledge/vending-marketing/) are added to her prompt. Binary knowledge files
// (PDF, images) are listed so she can open them with the Read tool.
import { query } from "@anthropic-ai/claude-agent-sdk";
import { parse as parseYaml } from "yaml";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import http from "node:http";

const REPO_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const TEXT_EXT = new Set([".md", ".txt", ".csv", ".json", ".yaml", ".yml"]);
const MAX_TEXT_BYTES = 200_000; // safety cap on knowledge text added to the prompt

// ---------- load the agent from .claude/agents/ ----------
export function loadAgent(agentName) {
  const file = path.join(REPO_ROOT, ".claude", "agents", `${agentName}.md`);
  if (!fs.existsSync(file)) throw new Error(`Agent file not found: ${path.relative(REPO_ROOT, file)}`);
  const raw = fs.readFileSync(file, "utf8");
  const m = raw.match(/^---\n([\s\S]*?)\n---\n([\s\S]*)$/);
  if (!m) throw new Error(`${file}: missing YAML frontmatter`);
  const fm = parseYaml(m[1]);
  const body = m[2].trim();
  const list = (v) => (Array.isArray(v) ? v : String(v ?? "").split(/,(?![^(]*\))/)).map((s) => String(s).trim()).filter(Boolean);

  // Skills: inline each preloaded skill (SDK can't preload them once project settings are off).
  const skills = list(fm.skills).map((name) => {
    const p = path.join(REPO_ROOT, ".claude", "skills", name, "SKILL.md");
    if (!fs.existsSync(p)) throw new Error(`${agentName}: skill '${name}' not found at ${path.relative(REPO_ROOT, p)}`);
    const text = fs.readFileSync(p, "utf8").replace(/^---\n[\s\S]*?\n---\n/, "").trim();
    return { name, text };
  });

  // Knowledge folder: inline text files, list binary ones.
  const kDir = path.join(REPO_ROOT, "knowledge", agentName);
  const knowledge = { text: [], binary: [] };
  let budget = MAX_TEXT_BYTES;
  if (fs.existsSync(kDir)) {
    for (const f of fs.readdirSync(kDir).sort()) {
      const full = path.join(kDir, f);
      if (!fs.statSync(full).isFile()) continue;
      const rel = path.relative(REPO_ROOT, full);
      if (TEXT_EXT.has(path.extname(f).toLowerCase())) {
        const t = fs.readFileSync(full, "utf8");
        if (t.length <= budget) { knowledge.text.push({ rel, text: t }); budget -= t.length; }
        else knowledge.binary.push({ rel, note: "large text file: open with Read" });
      } else {
        knowledge.binary.push({ rel, note: `${path.extname(f).slice(1).toUpperCase()} file: open with Read` });
      }
    }
  }

  const prompt = [
    body,
    "\n---\n# Runtime context (added by sdk/ask-jade.mjs)",
    `You are running as a standalone agent through the Claude Agent SDK. The working directory is the project root, so repo paths like \`docs/07-marketing.md\` and \`knowledge/${agentName}/\` work with Read and Glob. You cannot spawn other agents; put cross-team questions under **Handoffs**.`,
    "\n## Your preloaded skills",
    ...skills.map((s) => `\n### Skill: ${s.name}\n${s.text}`),
    `\n## Your knowledge folder (knowledge/${agentName}/), already loaded. This counts as Step 0 for text files.`,
    ...knowledge.text.map((k) => `\n### File: ${k.rel}\n${k.text}`),
    knowledge.binary.length
      ? "\n### Files to open with the Read tool when relevant (Read can view PDFs and images)\n" + knowledge.binary.map((b) => `- \`${b.rel}\` (${b.note})`).join("\n")
      : "",
  ].join("\n");

  const tools = list(fm.tools);
  const disallowedTools = list(fm.disallowedTools);
  return {
    name: fm.name,
    file: path.relative(REPO_ROOT, file),
    persona: (body.match(/You are \*\*(\w+)\*\*/) || [])[1] ?? fm.name,
    model: fm.model,
    effort: fm.effort,
    maxTurns: fm.maxTurns,
    skills,
    knowledge,
    definition: {
      description: fm.description,
      prompt,
      ...(tools.length ? { tools } : {}),
      ...(disallowedTools.length ? { disallowedTools } : {}),
      ...(fm.model ? { model: fm.model } : {}),
      ...(fm.effort ? { effort: fm.effort } : {}),
      ...(fm.maxTurns ? { maxTurns: fm.maxTurns } : {}),
    },
  };
}

// ---------- build SDK options ----------
function buildOptions(agent, { env, abortController } = {}) {
  const d = agent.definition;
  return {
    cwd: REPO_ROOT,
    agents: { [agent.name]: d }, // programmatic definition overrides the same-named file agent
    agent: agent.name, // run it as the MAIN thread (same as `claude --agent`)
    // Don't load project settings: the repo's CLAUDE.md tells sessions to act as the
    // orchestrator (Morgan), which would conflict with Jade's role.
    settingSources: [],
    ...(d.model ? { model: d.model } : {}),
    ...(d.tools ? { tools: d.tools, allowedTools: d.tools } : {}), // only her tools exist, all pre-approved
    disallowedTools: [...new Set([...(d.disallowedTools ?? []), "Agent"])],
    permissionMode: "dontAsk", // anything not pre-approved is denied, never prompted
    maxTurns: d.maxTurns ?? 15,
    maxBudgetUsd: Number(process.env.JADE_MAX_BUDGET_USD ?? 1),
    ...(env ? { env } : {}),
    ...(abortController ? { abortController } : {}),
  };
}

// ---------- --check: load and verify without calling the API ----------
async function check(agent) {
  const kb = (n) => `${(n / 1024).toFixed(1)} KB`;
  console.log(`Loaded ${agent.persona} (${agent.name}) from ${agent.file}`);
  console.log(`  model: ${agent.model}  effort: ${agent.effort ?? "-"}  maxTurns: ${agent.maxTurns}`);
  console.log(`  tools: ${agent.definition.tools?.join(", ")}`);
  console.log(`  skills inlined (${agent.skills.length}): ${agent.skills.map((s) => s.name).join(", ")}`);
  console.log(`  knowledge text inlined: ${agent.knowledge.text.map((k) => k.rel).join(", ") || "none"}`);
  console.log(`  knowledge to open with Read: ${agent.knowledge.binary.map((b) => b.rel).join(", ") || "none"}`);
  console.log(`  system prompt size: ${kb(agent.definition.prompt.length)}`);

  // Start the SDK against a local fake API server with a dummy key, so nothing reaches
  // Anthropic. Capture the first /v1/messages request the SDK sends and inspect it.
  let captured;
  const server = http.createServer((req, res) => {
    let body = "";
    req.on("data", (c) => (body += c));
    req.on("end", () => {
      if (req.method === "POST" && req.url.includes("/v1/messages") && !captured) {
        try { captured = JSON.parse(body); } catch {}
      }
      res.writeHead(400, { "content-type": "application/json" });
      res.end(JSON.stringify({ type: "error", error: { type: "invalid_request_error", message: "check mode: offline fake API" } }));
    });
  });
  await new Promise((r) => server.listen(0, "127.0.0.1", r));
  const abortController = new AbortController();
  const env = { ...process.env, ANTHROPIC_API_KEY: "sk-ant-check-only-not-a-real-key", ANTHROPIC_BASE_URL: `http://127.0.0.1:${server.address().port}`, CLAUDE_CODE_MAX_RETRIES: "0" };
  delete env.CLAUDE_CODE_OAUTH_TOKEN;
  delete env.ANTHROPIC_AUTH_TOKEN;
  const timer = setTimeout(() => abortController.abort(), 90_000);
  let init;
  try {
    for await (const msg of query({ prompt: "check", options: buildOptions(agent, { env, abortController }) })) {
      if (msg.type === "system" && msg.subtype === "init") init = msg;
      if (captured || msg.type === "result") break;
    }
  } catch (e) {
    if (!init) throw e;
  } finally {
    clearTimeout(timer);
    abortController.abort();
    server.close();
  }
  if (!init) throw new Error("SDK did not report an init message");
  const ok = (cond, label) => { console.log(`${cond ? "PASS" : "FAIL"}  ${label}`); return cond; };
  console.log(`\nSDK init (Claude Code ${init.claude_code_version ?? "?"}):`);
  const results = [
    ok(init.agents?.includes(agent.name), `agent '${agent.name}' registered (agents: ${init.agents?.length})`),
    ok(String(init.model).includes(agent.model), `main-thread model is ${init.model} (wanted ${agent.model})`),
    ok(init.permissionMode === "dontAsk", `permission mode ${init.permissionMode}`),
    ok(agent.definition.tools.every((t) => init.tools.includes(t)) && !init.tools.includes("Agent") && !init.tools.includes("Bash") && !init.tools.includes("Write"),
      `tools available: ${init.tools.join(", ")}`),
  ];
  if (captured) {
    const sys = JSON.stringify(captured.system ?? "");
    const toolNames = (captured.tools ?? []).map((t) => t.name);
    console.log(`\nRequest the SDK would send to the API (captured by the local fake server):`);
    results.push(
      ok(String(captured.model).includes(agent.model), `model: ${captured.model}`),
      ok(sys.includes(`You are **${agent.persona}**`), `system prompt contains ${agent.persona}'s persona`),
      ok(agent.skills.every((s) => sys.includes(`Skill: ${s.name}`)), `system prompt contains all ${agent.skills.length} skills`),
      ok(agent.knowledge.text.every((k) => sys.includes(`File: ${k.rel}`)), `system prompt contains knowledge files`),
      ok(!sys.includes("act as **Morgan**"), "project CLAUDE.md (orchestrator role) not loaded"),
      ok(toolNames.length > 0 && !toolNames.includes("Agent") && !toolNames.includes("Bash"), `tools sent: ${toolNames.join(", ")}`),
    );
  } else {
    results.push(ok(false, "captured the SDK's API request"));
  }
  if (!results.every(Boolean)) process.exit(1);
  console.log("\nCheck passed. Nothing was sent to Anthropic (fake local API, dummy key).");
}

// ---------- ask a question ----------
async function ask(agent, question) {
  let result;
  for await (const msg of query({ prompt: question, options: buildOptions(agent) })) {
    if (msg.type === "result") result = msg;
  }
  if (!result) throw new Error("No result returned");
  if (result.subtype !== "success") {
    console.error(`${agent.persona} stopped early: ${result.subtype}${result.errors ? ` (${result.errors.join("; ")})` : ""}`);
    process.exit(1);
  }
  console.log(result.result);
  console.error(`\n[${agent.persona} · ${result.num_turns} turns · $${(result.total_cost_usd ?? 0).toFixed(4)}]`);
}

// ---------- CLI ----------
const args = process.argv.slice(2);
let agentName = "vending-marketing";
const ai = args.indexOf("--agent");
if (ai !== -1) { agentName = args[ai + 1]; args.splice(ai, 2); }
const isCheck = args.includes("--check");
const question = args.filter((a) => a !== "--check").join(" ").trim();

try {
  const agent = loadAgent(agentName);
  if (isCheck) await check(agent);
  else if (!question) {
    console.error('Usage: node ask-jade.mjs "your question"   |   node ask-jade.mjs --check');
    process.exit(2);
  } else {
    if (!process.env.ANTHROPIC_API_KEY) console.error("Note: ANTHROPIC_API_KEY is not set; the SDK will try other configured credentials.");
    await ask(agent, question);
  }
} catch (e) {
  console.error(`Error: ${e.message}`);
  process.exit(1);
}

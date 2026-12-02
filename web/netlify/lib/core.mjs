// Shared server code for the Netlify Functions. Runs only on Netlify, never in the browser.
// ANTHROPIC_API_KEY and APP_PASSCODE come from Netlify environment variables.
import Anthropic from "@anthropic-ai/sdk";
import crypto from "node:crypto";
import data from "./generated/agents-server.json" with { type: "json" };

export const AGENTS = data.agents;
export const ORCHESTRATOR_ID = data.orchestrator;

const EFFORT_ORDER = ["low", "medium", "high", "xhigh", "max"];
// Models that support the server-side refusal fallback (Haiku 5.5 has none).
const FALLBACK_MODELS = new Set(["claude-opus-5-5", "claude-sonnet-5-5"]);

const env = (k) => globalThis.Netlify?.env?.get?.(k) ?? process.env[k];

/** Read ANTHROPIC_API_KEY, tolerating common paste mistakes: surrounding spaces or
 *  line breaks, wrapping quotes, or a leading "Bearer ". */
export function readApiKey() {
  const raw = env("ANTHROPIC_API_KEY");
  if (raw == null) return { key: "", raw: null, issues: [] };
  const issues = [];
  let key = String(raw);
  if (key !== key.trim()) issues.push("had spaces or line breaks at the start/end (ignored)");
  key = key.trim();
  if (/^["'].*["']$/.test(key)) { issues.push("was wrapped in quotes (ignored)"); key = key.slice(1, -1).trim(); }
  if (/^bearer\s+/i.test(key)) { issues.push('started with "Bearer " (ignored)'); key = key.replace(/^bearer\s+/i, ""); }
  if (/\s/.test(key)) issues.push("contains spaces or line breaks in the middle: re-copy the key");
  return { key, raw, issues };
}

/** Safe description of the key (never the key itself). Real Anthropic keys show
 *  their public prefix and last 4 characters; anything else shows only its length. */
export function keyFingerprint(key) {
  if (!key) return "none";
  if (!looksLikeAnthropicKey(key)) return `a ${key.length}-character value that is NOT an Anthropic API key (those start with "sk-ant-" and are about 100 characters)`;
  return `${key.slice(0, 10)}…${key.slice(-4)} (${key.length} characters)`;
}

export const looksLikeAnthropicKey = (key) => /^sk-ant-[A-Za-z0-9_-]{20,}$/.test(key);

// ---------- request helpers ----------
export function json(status, body) {
  return new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json", "cache-control": "no-store" } });
}

/** Returns a Response to send back if the request isn't allowed, otherwise null. */
export function guard(req) {
  if (req.method !== "POST") return json(405, { error: "Use POST." });
  const k = readApiKey().key;
  if (k && !looksLikeAnthropicKey(k)) return json(503, { error: `ANTHROPIC_API_KEY in Netlify is ${keyFingerprint(k)}. It may be a password or passcode pasted into the wrong variable. Create a key at platform.claude.com → Settings → API keys, paste it into ANTHROPIC_API_KEY, then redeploy.` });
  if (!k) return json(503, { error: "Server is missing ANTHROPIC_API_KEY. Add it in Netlify → Site configuration → Environment variables, then redeploy." });
  const expected = env("APP_PASSCODE");
  if (!expected) return json(503, { error: "Server is missing APP_PASSCODE. Add it in Netlify → Site configuration → Environment variables (it protects your API key from strangers), then redeploy." });
  const given = req.headers.get("x-app-passcode") ?? "";
  const a = crypto.createHash("sha256").update(given).digest();
  const b = crypto.createHash("sha256").update(expected).digest();
  if (!crypto.timingSafeEqual(a, b)) return json(401, { error: "Wrong passcode." });
  return null;
}

export async function readBody(req, maxChars = 200_000) {
  const text = await req.text();
  if (text.length > maxChars) throw new HttpError(413, "Request too large.");
  try { return JSON.parse(text); } catch { throw new HttpError(400, "Body must be JSON."); }
}

export class HttpError extends Error {
  constructor(status, message) { super(message); this.status = status; }
}

/** Validate a chat history: [{role:'user'|'assistant', content:string}], starting and ending with user. */
export function cleanMessages(messages, { maxMessages = 30, maxChars = 8_000 } = {}) {
  if (!Array.isArray(messages) || messages.length === 0) throw new HttpError(400, "messages must be a non-empty array.");
  const recent = messages.slice(-maxMessages);
  while (recent.length && recent[0].role !== "user") recent.shift();
  const out = recent.map((m) => {
    if (!m || (m.role !== "user" && m.role !== "assistant") || typeof m.content !== "string" || !m.content.trim()) {
      throw new HttpError(400, "Each message needs role 'user' or 'assistant' and non-empty text content.");
    }
    if (m.content.length > maxChars) throw new HttpError(413, `A message is longer than ${maxChars} characters.`);
    return { role: m.role, content: m.content };
  });
  if (!out.length || out[out.length - 1].role !== "user") throw new HttpError(400, "The last message must be from the user.");
  return out;
}

export function getAgent(id) {
  const a = AGENTS[id];
  if (!a) throw new HttpError(404, `Unknown agent '${id}'.`);
  return a;
}

/** Agent's own effort, capped by MAX_EFFORT (default "medium") so replies stay inside function time limits. */
export function effortFor(agent) {
  const cap = env("MAX_EFFORT") || "medium";
  const want = agent.effort || cap;
  const i = Math.min(EFFORT_ORDER.indexOf(want) < 0 ? 1 : EFFORT_ORDER.indexOf(want), EFFORT_ORDER.indexOf(cap) < 0 ? 1 : EFFORT_ORDER.indexOf(cap));
  return EFFORT_ORDER[i];
}

/** Put the agent's knowledge attachments (PDFs, images) in front of the first user message. */
export function withAttachments(agent, messages) {
  if (!agent.attachments?.length) return messages;
  const blocks = [{ type: "text", text: `Reference files from your knowledge folder (context, not the question): ${agent.attachments.map((a) => a.name).join(", ")}` }];
  for (const f of agent.attachments) {
    blocks.push(f.media_type === "application/pdf"
      ? { type: "document", source: { type: "base64", media_type: f.media_type, data: f.data }, title: f.name }
      : { type: "image", source: { type: "base64", media_type: f.media_type, data: f.data } });
  }
  blocks[blocks.length - 1].cache_control = { type: "ephemeral" }; // cache system + attachments
  const [first, ...rest] = messages;
  return [{ role: "user", content: [...blocks, { type: "text", text: first.content }] }, ...rest];
}

export function client() {
  return new Anthropic({ apiKey: readApiKey().key, maxRetries: 1 });
}

function baseParams({ modelId, system, messages, maxTokens, effort }) {
  return {
    model: modelId,
    max_tokens: maxTokens,
    system: [{ type: "text", text: system, cache_control: { type: "ephemeral" } }],
    messages,
    output_config: { effort },
  };
}

/** Stream a reply. onText(text) gets each text delta. Resolves to { stopReason, usage, model, fallbackFrom }. */
export async function streamReply({ modelId, system, messages, maxTokens, effort, onText }) {
  const params = baseParams({ modelId, system, messages, maxTokens, effort });
  const c = client();
  // Opus 5.5 / Sonnet 5.5: server-side fallback re-runs a declined request on a fallback model.
  const stream = FALLBACK_MODELS.has(modelId)
    ? c.beta.messages.stream({ ...params, betas: ["server-side-fallback-2026-07-01"], fallbacks: "default" })
    : c.messages.stream(params);
  for await (const event of stream) {
    if (event.type === "content_block_delta" && event.delta.type === "text_delta") onText(event.delta.text);
  }
  const final = await stream.finalMessage();
  const fb = final.content.find((b) => b.type === "fallback");
  return { stopReason: final.stop_reason, usage: final.usage, model: final.model, fallbackFrom: fb?.from?.model ?? null, stopDetails: final.stop_details ?? null };
}

/** Non-streaming JSON answer constrained by a JSON schema (used for planning). */
export async function jsonReply({ modelId, system, messages, maxTokens, effort, schema }) {
  const params = { ...baseParams({ modelId, system, messages, maxTokens, effort }), output_config: { effort, format: { type: "json_schema", schema } } };
  const c = client();
  const res = FALLBACK_MODELS.has(modelId)
    ? await c.beta.messages.create({ ...params, betas: ["server-side-fallback-2026-07-01"], fallbacks: "default" })
    : await c.messages.create(params);
  if (res.stop_reason === "refusal") throw new HttpError(422, "The request was declined by the model's safety filters.");
  const text = res.content.filter((b) => b.type === "text").map((b) => b.text).join("");
  try { return JSON.parse(text); } catch { throw new HttpError(502, "The planner returned an unreadable plan. Please try again."); }
}

/** Wrap streamReply in a newline-delimited JSON streaming Response:
 *  {"type":"delta","text":"..."} ... then {"type":"done",...} or {"type":"error","message":"..."} */
export function ndjsonStream(run) {
  const enc = new TextEncoder();
  const body = new ReadableStream({
    async start(controller) {
      const send = (obj) => controller.enqueue(enc.encode(JSON.stringify(obj) + "\n"));
      try {
        const result = await run((text) => send({ type: "delta", text }));
        if (result.stopReason === "refusal") send({ type: "error", message: "The model declined this request (safety filter). Try rephrasing." });
        send({ type: "done", stopReason: result.stopReason, model: result.model, fallbackFrom: result.fallbackFrom,
          truncated: result.stopReason === "max_tokens", usage: result.usage ? { input: result.usage.input_tokens, output: result.usage.output_tokens, cacheRead: result.usage.cache_read_input_tokens ?? 0 } : null });
      } catch (e) {
        send({ type: "error", message: errorMessage(e) });
      } finally {
        controller.close();
      }
    },
  });
  return new Response(body, { status: 200, headers: { "content-type": "application/x-ndjson; charset=utf-8", "cache-control": "no-store", "x-content-type-options": "nosniff" } });
}

export function errorMessage(e) {
  if (e instanceof HttpError) return e.message;
  if (e instanceof Anthropic.AuthenticationError) {
    const detail = e.error?.error?.message ? ` Anthropic said: "${e.error.error.message}".` : "";
    return `The Anthropic API key was rejected (key in use: ${keyFingerprint(readApiKey().key)}).${detail} If you already fixed the key in Netlify, you must redeploy (Deploys → Trigger deploy) before the change takes effect. Click "Check connection" below for details.`;
  }
  if (e instanceof Anthropic.PermissionDeniedError) return `The API key isn't allowed to do this (403): ${e.message}. Check the key's workspace permissions in the Claude Console.`;
  if (e instanceof Anthropic.RateLimitError) return "Rate limited by the Anthropic API. Wait a minute and try again.";
  if (e instanceof Anthropic.BadRequestError) {
    const m = e.error?.error?.message ?? e.message ?? "";
    if (/credit balance is too low/i.test(m)) return "Your Anthropic account has no API credit available. In platform.claude.com → Settings → Billing, check that the credit purchase went through and that it's in the same organization as the API key used in Netlify. New credits can take a few minutes to activate. No redeploy is needed; just send a new message.";
    return `The API rejected the request: ${m}`;
  }
  if (e instanceof Anthropic.APIError) return `Anthropic API error ${e.status ?? ""}: ${e.message}`;
  return `Server error: ${e?.message ?? e}`;
}

/** Common wrapper: guard + JSON errors for non-streaming failures. */
export function handler(fn) {
  return async (req) => {
    const blocked = guard(req);
    if (blocked) return blocked;
    try {
      return await fn(req);
    } catch (e) {
      return json(e instanceof HttpError ? e.status : 500, { error: errorMessage(e) });
    }
  };
}

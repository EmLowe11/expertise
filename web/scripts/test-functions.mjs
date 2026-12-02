#!/usr/bin/env node
// Offline test for the Netlify Functions: runs the real function code against a local fake
// Anthropic API (no API key, no cost). Checks auth, validation, streaming and the exact
// request each agent sends (model, effort, fallbacks, prompt, knowledge attachments).
// Run: npm test   (after `npm run generate` or `npm run build`)
import http from "node:http";

const captured = [];
const server = http.createServer((req, res) => {
  let body = "";
  req.on("data", (c) => (body += c));
  req.on("end", () => {
    const parsed = JSON.parse(body || "{}");
    captured.push({ url: req.url, headers: req.headers, body: parsed });
    const auth = String(req.headers["authorization"] ?? req.headers["x-api-key"] ?? "");
    if (auth.includes("broke-key")) {
      res.writeHead(400, { "content-type": "application/json" });
      return res.end(JSON.stringify({ type: "error", error: { type: "invalid_request_error", message: "Your credit balance is too low to access the Anthropic API. Please go to Plans & Billing to upgrade or purchase credits." } }));
    }
    if (auth.includes("bad-key")) {
      res.writeHead(401, { "content-type": "application/json" });
      return res.end(JSON.stringify({ type: "error", error: { type: "authentication_error", message: "invalid x-api-key" } }));
    }
    if (req.method === "GET" && req.url.startsWith("/v1/models")) {
      res.writeHead(200, { "content-type": "application/json" });
      return res.end(JSON.stringify({ data: [{ type: "model", id: "claude-sonnet-5-5", display_name: "Claude Sonnet 5.5", created_at: "2026-01-01T00:00:00Z" }], has_more: false, first_id: "claude-sonnet-5-5", last_id: "claude-sonnet-5-5" }));
    }
    if (parsed.stream) {
      res.writeHead(200, { "content-type": "text/event-stream" });
      const ev = (type, data) => res.write(`event: ${type}\ndata: ${JSON.stringify({ type, ...data })}\n\n`);
      ev("message_start", { message: { id: "msg_test", type: "message", role: "assistant", model: parsed.model, content: [], stop_reason: null, stop_sequence: null, usage: { input_tokens: 12, output_tokens: 1 } } });
      ev("content_block_start", { index: 0, content_block: { type: "text", text: "" } });
      for (const t of ["Hello ", "from ", "the fake API."]) ev("content_block_delta", { index: 0, delta: { type: "text_delta", text: t } });
      ev("content_block_stop", { index: 0 });
      ev("message_delta", { delta: { stop_reason: "end_turn", stop_sequence: null }, usage: { output_tokens: 6 } });
      ev("message_stop", {});
      res.end();
    } else {
      const plan = { summary: "Bringing in Priya and Rosa.", experts: [{ id: "vending-financial-advisor", brief: "Size the deal." }, { id: "vending-location-scout", brief: "Check the site." }, { id: "vending-project-manager", brief: "should be dropped" }] };
      res.writeHead(200, { "content-type": "application/json" });
      res.end(JSON.stringify({ id: "msg_plan", type: "message", role: "assistant", model: parsed.model, content: [{ type: "text", text: JSON.stringify(plan) }], stop_reason: "end_turn", stop_sequence: null, usage: { input_tokens: 50, output_tokens: 40 } }));
    }
  });
});
await new Promise((r) => server.listen(0, "127.0.0.1", r));
process.env.ANTHROPIC_BASE_URL = `http://127.0.0.1:${server.address().port}`;
process.env.ANTHROPIC_API_KEY = "sk-ant-api03-TESTKEY0000000000000000000000-notreal";
process.env.APP_PASSCODE = "letmein";

const { default: chat } = await import("../netlify/functions/chat.mjs");
const { default: plan } = await import("../netlify/functions/plan.mjs");
const { default: synth } = await import("../netlify/functions/synthesize.mjs");
const { default: health } = await import("../netlify/functions/health.mjs");

let failures = 0;
const ok = (cond, label) => { console.log(`${cond ? "PASS" : "FAIL"}  ${label}`); if (!cond) failures++; };
const req = (path, body, pass = "letmein", method = "POST") =>
  new Request(`http://localhost${path}`, { method, headers: { "content-type": "application/json", "x-app-passcode": pass }, body: method === "POST" ? JSON.stringify(body) : undefined });
const ndjson = async (res) => (await res.text()).trim().split("\n").map((l) => JSON.parse(l));

// --- auth & validation ---
ok((await chat(req("/api/chat", {}, "wrong"))).status === 401, "wrong passcode → 401");
ok((await chat(req("/api/chat", {}, "letmein", "GET"))).status === 405, "GET → 405");
ok((await chat(req("/api/chat", { agentId: "nope", messages: [{ role: "user", content: "hi" }] }))).status === 404, "unknown agent → 404");
ok((await chat(req("/api/chat", { agentId: "vending-marketing", messages: [] }))).status === 400, "empty messages → 400");
ok((await chat(req("/api/chat", { agentId: "vending-marketing", messages: [{ role: "user", content: "x".repeat(9000) }] }))).status === 413, "oversized message → 413");
delete process.env.APP_PASSCODE;
ok((await chat(req("/api/chat", {}))).status === 503, "missing APP_PASSCODE → 503 (refuses to run unprotected)");
process.env.APP_PASSCODE = "letmein";

// --- Jade (Sonnet, with knowledge attachments) ---
captured.length = 0;
let res = await chat(req("/api/chat", { agentId: "vending-marketing", messages: [{ role: "user", content: "What should we update?" }, { role: "assistant", content: "Earlier answer" }, { role: "user", content: "And the card?" }] }));
let events = await ndjson(res);
let sent = captured[0];
ok(res.headers.get("content-type").includes("ndjson"), "chat streams NDJSON");
ok(events.filter((e) => e.type === "delta").map((e) => e.text).join("") === "Hello from the fake API." && events.at(-1).type === "done", "deltas + done event received");
ok(sent.body.model === "claude-sonnet-5-5", `Jade → model ${sent.body.model}`);
ok(sent.body.output_config?.effort === "medium", `effort ${sent.body.output_config?.effort}`);
ok(sent.body.fallbacks === "default" && String(sent.headers["anthropic-beta"]).includes("server-side-fallback-2026-07-01"), "server-side refusal fallback enabled");
const sys = sent.body.system[0].text;
ok(sys.includes("You are **Jade**") && sys.includes("### Skill: brand-voice-and-copywriting") && sys.includes("2026-12-02-brochure-review.md"), "system prompt = Jade + skills + knowledge text");
ok(sent.body.system[0].cache_control?.type === "ephemeral", "system prompt cached");
const first = sent.body.messages[0].content;
ok(Array.isArray(first) && first.some((b) => b.type === "document") && first.some((b) => b.type === "image") && first.at(-1).text === "What should we update?", "PDF card + brochure image attached before first question");
ok(sent.body.messages.length === 3 && sent.body.messages[2].content === "And the card?", "multi-turn history passed through");
ok(sent.headers["x-api-key"] === "sk-ant-api03-TESTKEY0000000000000000000000-notreal" || sent.headers["authorization"] === "Bearer sk-ant-api03-TESTKEY0000000000000000000000-notreal", "API key added server-side from the ANTHROPIC_API_KEY env var");

// --- Benny (Haiku, no fallback) ---
captured.length = 0;
await ndjson(await chat(req("/api/chat", { agentId: "vending-bid-watcher", brief: true, messages: [{ role: "user", content: "Any bids?" }] })));
sent = captured[0];
ok(sent.body.model === "claude-haiku-5-5" && sent.body.fallbacks === undefined, `Benny → ${sent.body.model}, no fallback param`);
ok(sent.body.system[0].text.includes("# Team run") && sent.body.max_tokens === 3000, "team brief mode adds report framing");

// --- Priya (Opus, effort capped) ---
captured.length = 0;
await ndjson(await chat(req("/api/chat", { agentId: "vending-financial-advisor", messages: [{ role: "user", content: "Max commission?" }] })));
ok(captured[0].body.model === "claude-opus-5-5" && captured[0].body.output_config.effort === "medium", `Priya → ${captured[0].body.model}, effort capped high→${captured[0].body.output_config.effort}`);

// --- Orchestrator ---
ok((await chat(req("/api/chat", { agentId: "vending-project-manager", messages: [{ role: "user", content: "hi" }] }))).status === 400, "Morgan via /api/chat → 400 (use team flow)");
captured.length = 0;
res = await plan(req("/api/plan", { question: "Should I take the airport warehouse?", context: "" }));
const p = await res.json();
ok(res.status === 200 && p.experts.length === 2 && !p.experts.some((e) => e.id === "vending-project-manager"), `plan → ${p.experts.map((e) => e.persona).join(", ")} (Morgan filtered out)`);
ok(captured[0].body.output_config?.format?.type === "json_schema" && captured[0].body.model === "claude-sonnet-5-5", "plan uses structured JSON output on Morgan's model");
ok(captured[0].body.system[0].text.includes("vending-legal-compliance: Adrian"), "planner sees the full roster");
captured.length = 0;
events = await ndjson(await synth(req("/api/synthesize", { question: "Should I?", reports: [{ id: "vending-financial-advisor", text: "Priya says yes at 5%." }] })));
ok(events.at(-1).type === "done" && captured[0].body.messages[0].content.includes("Report from Priya"), "synthesize streams a combined answer from the reports");
ok((await synth(req("/api/synthesize", { question: "q", reports: [] }))).status === 400, "synthesize with no reports → 400");

// --- API key problems & connection check ---
const good = process.env.ANTHROPIC_API_KEY;
process.env.ANTHROPIC_API_KEY = `  "${good}"\n`; // pasted with quotes and a trailing newline
captured.length = 0;
await ndjson(await chat(req("/api/chat", { agentId: "vending-bid-watcher", messages: [{ role: "user", content: "hi" }] })));
ok(String(captured[0].headers["authorization"]) === `Bearer ${good}`, "key pasted with quotes/newline is cleaned before use");
let h = await (await health(req("/api/health", {}))).json();
ok(h.ok === true && h.checks.some((c) => c.label.includes("format") && c.detail.includes("wrapped in quotes")), "health: passes and warns about the quotes");
process.env.ANTHROPIC_API_KEY = "sk-ant-api03-bad-key-0000000000000000000000WXYZ";
events = await ndjson(await chat(req("/api/chat", { agentId: "vending-bid-watcher", messages: [{ role: "user", content: "hi" }] })));
const err = events.find((e) => e.type === "error")?.message ?? "";
ok(err.includes("rejected") && err.includes("…WXYZ") && err.includes("redeploy") && err.includes("invalid x-api-key") && !err.includes("bad-key-00000000"), "rejected key → message shows last 4 chars, Anthropic's reason and the redeploy hint (never the full key)");
h = await (await health(req("/api/health", {}))).json();
ok(h.ok === false && h.checks.find((c) => c.label === "Anthropic accepts the key")?.ok === false, "health: live check reports the rejected key");
ok((await health(req("/api/health", {}, "wrong"))).status === 401, "health: wrong passcode → 401");
delete process.env.ANTHROPIC_API_KEY;
h = await (await health(req("/api/health", {}))).json();
ok(h.checks.some((c) => c.label === "ANTHROPIC_API_KEY" && !c.ok), "health: missing key reported");
process.env.ANTHROPIC_API_KEY = "sk-ant-api03-broke-key-00000000000000000000ABCD";
events = await ndjson(await chat(req("/api/chat", { agentId: "vending-bid-watcher", messages: [{ role: "user", content: "hi" }] })));
ok((events.find((e) => e.type === "error")?.message ?? "").includes("no API credit available"), "low credit balance → plain-English billing message");
process.env.ANTHROPIC_API_KEY = "Passw0rd!xyz"; // a passcode pasted into the key variable
captured.length = 0;
res = await chat(req("/api/chat", { agentId: "vending-bid-watcher", messages: [{ role: "user", content: "hi" }] }));
const notKey = (await res.json()).error ?? "";
ok(res.status === 503 && notKey.includes("NOT an Anthropic API key") && !notKey.includes("Passw") && !notKey.includes("!xyz") && captured.length === 0, "non-key value → clear 503, value not shown, nothing sent to Anthropic");
h = await (await health(req("/api/health", {}))).json();
ok(!JSON.stringify(h).includes("Passw") && !JSON.stringify(h).includes("!xyz") && h.ok === false, "health: non-key value reported without revealing it");
process.env.ANTHROPIC_API_KEY = good;

server.close();
console.log(failures ? `\n${failures} check(s) failed` : "\nAll function checks passed (fake API; no key used, no cost).");
process.exit(failures ? 1 : 0);

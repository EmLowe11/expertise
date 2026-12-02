// POST /api/plan: Morgan (orchestrator) decides which experts to bring in and writes each a brief.
// Body: { question, context? }  ->  { summary, experts: [{ id, persona, title, brief }] }
import { handler, readBody, json, AGENTS, ORCHESTRATOR_ID, jsonReply, effortFor, HttpError } from "../lib/core.mjs";

const MAX_EXPERTS = 4;

export default handler(async (req) => {
  const { question, context } = await readBody(req, 40_000);
  if (typeof question !== "string" || !question.trim()) throw new HttpError(400, "question is required.");
  if (question.length > 6_000) throw new HttpError(413, "Question is too long (6,000 characters max).");
  const morgan = AGENTS[ORCHESTRATOR_ID];
  const experts = Object.values(AGENTS).filter((a) => a.id !== ORCHESTRATOR_ID);
  const roster = experts.map((a) => `- ${a.id}: ${a.persona}, ${a.title}. ${a.description}`).join("\n");

  const system = `${morgan.system}

---
# Web app: planning step
You are planning a team answer in the Royal Replenish web app. You cannot call tools here. Instead, return a JSON plan: the app runs the experts you pick in parallel and then asks you to combine their reports.
Rules:
- Pick the FEWEST experts that cover the question: 1 to ${MAX_EXPERTS}. Don't pick yourself.
- Add vending-executive (Eleanor) only for a real decision involving money over $500, contracts, legal or tax risk, or likely disagreement between experts.
- Each brief must be self-contained (the experts can't see the conversation): include the owner's question, relevant facts from the context, what to deliver, and the expert's focus.
- summary: one sentence telling the owner who you're bringing in and why.

Available experts:
${roster}`;

  const schema = {
    type: "object",
    additionalProperties: false,
    required: ["summary", "experts"],
    properties: {
      summary: { type: "string" },
      experts: {
        type: "array",
        items: {
          type: "object",
          additionalProperties: false,
          required: ["id", "brief"],
          properties: { id: { type: "string", enum: experts.map((a) => a.id) }, brief: { type: "string" } },
        },
      },
    },
  };

  const userText = (typeof context === "string" && context.trim() ? `Earlier conversation (for context):\n${context.slice(-12_000)}\n\n` : "") + `Owner's question:\n${question}`;
  const plan = await jsonReply({
    modelId: morgan.modelId, system, maxTokens: 4000, effort: "low", schema,
    messages: [{ role: "user", content: userText }],
  });

  const seen = new Set();
  const picked = (plan.experts ?? [])
    .filter((e) => AGENTS[e.id] && e.id !== ORCHESTRATOR_ID && !seen.has(e.id) && seen.add(e.id))
    .slice(0, MAX_EXPERTS)
    .map((e) => ({ id: e.id, persona: AGENTS[e.id].persona, title: AGENTS[e.id].title, brief: String(e.brief).slice(0, 6_000) }));
  if (!picked.length) throw new HttpError(502, "Morgan couldn't pick any experts. Try rephrasing the question.");
  return json(200, { summary: String(plan.summary ?? ""), experts: picked });
});

export const config = { path: "/api/plan" };

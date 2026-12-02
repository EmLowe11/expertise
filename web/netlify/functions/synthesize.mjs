// POST /api/synthesize: Morgan combines the experts' reports into ONE answer (streamed).
// Body: { question, reports: [{ id, text }] }
import { handler, readBody, AGENTS, ORCHESTRATOR_ID, streamReply, ndjsonStream, HttpError } from "../lib/core.mjs";

export default handler(async (req) => {
  const { question, reports } = await readBody(req, 120_000);
  if (typeof question !== "string" || !question.trim()) throw new HttpError(400, "question is required.");
  if (!Array.isArray(reports) || !reports.length || reports.length > 6) throw new HttpError(400, "reports must have 1 to 6 items.");
  const morgan = AGENTS[ORCHESTRATOR_ID];
  const blocks = reports.map((r) => {
    const a = AGENTS[r.id];
    if (!a || typeof r.text !== "string") throw new HttpError(400, "Each report needs a known expert id and text.");
    return `## Report from ${a.persona} (${a.title})\n${r.text.slice(0, 15_000)}`;
  });

  const system = `${morgan.system}

---
# Web app: combine step
The experts have reported. Write ONE combined answer for the owner in your **Combined answer format**: Bottom line · What the experts found (credit each by first name and role, e.g. "Priya (Finance)") · Where they disagreed & how it was resolved · Needs your approval · Next steps (task, owner, date) · Files (write "none").
- 300 words or fewer unless the question needs a table. Don't paste the reports back to back.
- Only use facts from the reports and your context. Don't invent numbers.
- If a report is missing or failed, say so in one line.
- You can't send, book or save anything here. Anything outbound needs the owner's approval.`;

  return ndjsonStream((onText) =>
    streamReply({
      modelId: morgan.modelId, system, maxTokens: 4000, effort: "low", onText,
      messages: [{ role: "user", content: `Owner's question:\n${question.slice(0, 6_000)}\n\n${blocks.join("\n\n")}` }],
    }),
  );
});

export const config = { path: "/api/synthesize" };

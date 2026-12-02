// POST /api/chat: talk to one expert (streamed).
// Body: { agentId, messages: [{role, content}], brief?: boolean }
//   brief=true is used for team runs: shorter answer, framed as a report to Morgan.
import { handler, readBody, getAgent, cleanMessages, withAttachments, effortFor, streamReply, ndjsonStream, ORCHESTRATOR_ID, HttpError } from "../lib/core.mjs";

const TEAM_NOTE = `

---
# Team run
Morgan (the Project Manager & Orchestrator) brought you in on a team question and will combine your report with other experts'. Answer only your part, as a report to Morgan in your required format, in **350 words or fewer** (tables excluded). Put questions for other experts under **Handoffs**.`;

export default handler(async (req) => {
  const body = await readBody(req);
  const agent = getAgent(body.agentId);
  if (agent.id === ORCHESTRATOR_ID) throw new HttpError(400, "Use /api/plan and /api/synthesize to ask Morgan (the whole team).");
  const messages = withAttachments(agent, cleanMessages(body.messages));
  const team = body.brief === true;
  return ndjsonStream((onText) =>
    streamReply({
      modelId: agent.modelId,
      system: agent.system + (team ? TEAM_NOTE : ""),
      messages,
      maxTokens: team ? 3000 : 6000,
      effort: effortFor(agent),
      onText,
    }),
  );
});

export const config = { path: "/api/chat" };

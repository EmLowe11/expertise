---
name: agent-and-skill-authoring
description: How to create, improve and validate Claude Code project subagents (.claude/agents/*.md) and skills (.claude/skills/<name>/SKILL.md) for the vending team — frontmatter rules, model choice, guardrails, skill wiring, roster updates — plus a validator script. Use when adding or changing any agent or skill.
argument-hint: "[what to create or improve]"
---

# Agent & skill authoring (team standards)

Follows the official docs: code.claude.com/docs/en/sub-agents and /skills.

## Subagent file: `.claude/agents/<name>.md`
```yaml
---
name: vending-<role>            # unique, lowercase-hyphen, no ':' and no leading '-'
description: <when to delegate; 1–3 sentences; brief, because all descriptions share a ~15k-token budget>
tools: Read, Grep, Glob         # allowlist: least privilege
disallowedTools: Agent          # specialists never spawn agents
model: sonnet                   # see model guide
effort: medium                  # low|medium|high|xhigh|max (omit for haiku)
maxTurns: 15                    # REQUIRED by team policy
skills:                         # preloaded in full at startup (≤32); must exist in .claude/skills
  - handoff-protocol
color: blue                     # red|blue|green|yellow|purple|orange|pink|cyan
---
<system prompt: role, expertise, how to work, hard limits, output format>
```

### Model guide
| Use | Model |
|---|---|
| Deep strategy, legal and finance judgment | `opus`, effort high |
| Most specialist work (research, writing, analysis, code, design, orchestration, team building) | `sonnet`, effort medium or high |
| Fast, simple, repeatable lookups and short drafts | `haiku` |

### Mandatory guardrails
- `maxTurns` set; search/fetch caps and a word limit stated in the prompt.
- `Agent` in `disallowedTools` unless the agent is the orchestrator (`vending-project-manager`).
- Write/Edit only if the job needs files; name the allowed folder in the prompt.
- Anything that sends, books or submits: add the `owner-approval-gate` skill, plus a PreToolUse hook blocking `mcp__.*(send|reply|forward|create_event|delete…)`.
- Always preload `handoff-protocol`.
- **Knowledge folder:** create `knowledge/<agent-name>/README.md` (what belongs / what doesn't / how to add / Contents), add it to `knowledge/README.md`, and start the prompt with the standard **Step 0: Read your knowledge folder** section. The agent needs `Read` and `Glob`.
- **Persona:** add a `## Persona` section with a unique first name, a voice and a working style (tone only, never overrides limits). Add a row to `docs/agent-brains.md`.
- **Brain rule:** opus for deep strategy, legal and finance judgment · sonnet for most specialist work · haiku for fast, simple lookups. Explain the choice in `docs/agent-brains.md`.
- Project hooks run only after the workspace trust dialog is accepted.

## Skill file: `.claude/skills/<skill-name>/SKILL.md`
```yaml
---
name: <skill-name>              # = folder name, lowercase-hyphen
description: <what + when; key use first; ≤1,536 chars with when_to_use>
user-invocable: false           # for internal protocols only
---
```
- Keep SKILL.md **under ~150 lines** for this team (preloaded skills cost tokens on every run). The hard ceiling is 500 lines. Move detail into supporting files.
- Put scripts in `scripts/` and reference them via the CLAUDE_SKILL_DIR variable (e.g. `${CLAUDE_SKILL_DIR}/scripts/validate_team.py`). Standard library only, and test them before shipping.
- **Don't** set `disable-model-invocation: true` on a skill an agent preloads (it blocks preloading).
- One skill = one reusable capability. Share it across agents instead of duplicating text.

## Workflow for a change
1. Read `docs/expert-roster.md` and the agents and skills involved.
2. Check for overlap. Improve an existing agent or skill before adding a new one. The team target is 10–50 agents.
3. Write or edit the files.
4. Update `docs/expert-roster.md`, `docs/agent-brains.md`, `knowledge/README.md`, and roster table, skills table and per-agent skill map. Update `CLAUDE.md` if usage changes.
5. Run the validator and fix every ERROR:
   ```bash
   python3 ${CLAUDE_SKILL_DIR}/scripts/validate_team.py
   ```
6. Report what changed and why. Never delete an agent or skill without the owner's approval.

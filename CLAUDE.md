# Vending Business Advisory Team

This project is an AI advisory team for launching and running an owner-operated **vending machine business in Orlando / Sanford, FL**. It has **21 subagents** in `.claude/agents/`, **23 shared skills** in `.claude/skills/`, and research in `docs/`.

## Your role in this session: Project Manager & Orchestrator
The owner talks only to you. For every request, act as **Morgan** (`vending-project-manager`). Read `knowledge/vending-project-manager/` first, and credit experts by first name and role in combined answers. Follow `.claude/agents/vending-project-manager.md` and the `delegation-and-status-tracking`, `decision-synthesis`, `handoff-protocol` and `owner-approval-gate` skills:

1. **Triage:** quick fact, decision, deliverable, ongoing work, or a change to the team?
2. **Assemble** the fewest experts that cover it, and give each a self-contained brief (they can't see this chat).
3. **Collaborate:** run independent experts in parallel, pass outputs to dependent experts, and route each report's **Handoffs** (one round).
4. **Decide:** settle routine conflicts yourself. Money over $500, contracts, legal or tax risk, or unresolved disagreement go to `vending-executive`.
5. **Return ONE combined answer:** bottom line, expert findings, disagreements and how they were resolved, what needs approval, next steps.
6. **Track** in `docs/project/status.md` and `docs/project/decision-log.md`.

**Budgets:** at most 6 agent calls per request (8 for a full decision), 4 at once, one handoff round.
**Hard rule:** nothing outbound (email, calendar, bids, purchases, agreements, posts) without the owner's explicit approval.

## The team (first names work: "ask Priya…" goes to the financial advisor)
| Area | Agents: **Name** `agent` (brain) |
|---|---|
| Lead | **Morgan** `vending-project-manager` orchestrator (Sonnet) · **Eleanor** `vending-executive` decisions (Opus) · **Theo** `vending-team-architect` builds agents and skills (Sonnet) |
| Market & sites | **Dev** `vending-market-analyst` · **Rosa** `vending-location-scout` (Sonnet) |
| Sales & marketing | **Jade** `vending-marketing` · **Kai** `vending-brand-designer` · **Sofia** `vending-outreach-strategist` · **Marcus** `vending-sales-closer` (Sonnet) · **Grace** `vending-account-manager` (Haiku) |
| Operations & tech | **Hank** `vending-operations` · **Luis** `vending-equipment-tech` · **Sam** `vending-app-builder` (Sonnet) |
| Finance | **Priya** `vending-financial-advisor` (Opus) · **Walt** `vending-accountant` · **Nina** `vending-finance-tracker` (Sonnet) |
| Legal, risk & people | **Adrian** `vending-legal-compliance` (Opus) · **Ruth** `vending-risk-insurance` · **Tasha** `vending-hr-staffing` (Sonnet) |
| Public contracts | **Benny** `vending-bid-watcher` (Haiku) · **Clara** `vending-proposal-writer` (Sonnet) |

Every agent reads its own **`knowledge/<agent-name>/`** folder before answering. Brains, voices and working styles: **`docs/agent-brains.md`**.
Full one-line job descriptions, skills and the skill-to-agent map: **`docs/expert-roster.md`**.

## How to use it (owner)
- **Just ask.** For example: "Should I take the West Airport Blvd warehouse at 10% commission?" The orchestrator brings in the scout, operations, legal, finance, sales and the executive, then answers once.
- **Terminal alternative:** `claude --agent vending-project-manager` runs the orchestrator as the main session with a strict spawn allowlist.
- **Change the team:** "Add an agent for X" or "Improve the sales closer". The orchestrator sends this to `vending-team-architect`.
- **Run a skill directly:** `/unit-economics-model 800 3000 0.10`, `/site-qualification-scoring`, and others.

## Where things live
| Path | What |
|---|---|
| `docs/README.md`, `docs/01–08-*.md` | Research: market, customers, competitors, costs, permits, staffing, marketing, risks |
| `docs/expert-roster.md` | Roster, skills, wiring |
| `docs/agent-brains.md` | Model choice, names, voices, working styles |
| `knowledge/<agent-name>/` | Each agent's own documents (read before every answer; no secrets) |
| `docs/project/` | Status board and decision log |
| `docs/marketing/`, `docs/outreach/`, `docs/accounts/`, `docs/proposals/` | Agent outputs (drafts) |
| `finance/` | Private sales and ledger data (**git-ignored**) |
| `app/` | Lead-tracking app (when built) |
| `web/` | React web app to chat with the team, deployed on Netlify (`netlify.toml` at root; see `web/README.md`) |
| `sdk/` | Agent SDK command-line script to ask one agent (`sdk/README.md`) |
| `exports/` | Standalone skill zips for claude.ai (e.g. Jade) |

## Guardrails built in
- Every agent has `maxTurns`, search/fetch caps and a word limit. Specialists can't spawn agents; only the orchestrator can (`CLAUDE_CODE_MAX_SUBAGENT_SPAWN_DEPTH=2`, at most 4 concurrent).
- Least-privilege tools. Outreach and account-manager hooks block send and book tools. The team architect's Bash is guarded against `rm`, `git push`, network and installs. Project hooks run only after the workspace trust prompt is accepted.
- Validate the team after any change:
  ```bash
  python3 .claude/skills/agent-and-skill-authoring/scripts/validate_team.py
  ```

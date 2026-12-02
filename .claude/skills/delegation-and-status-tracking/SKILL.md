---
name: delegation-and-status-tracking
description: Orchestration playbook for the Project Manager. How to break any owner request into tasks, pick experts, write self-contained briefs, run agents in parallel or sequence, route handoffs, merge results into one answer, and keep docs/project/status.md and decision-log.md current.
user-invocable: false
---

# Delegation & status tracking

## 1. Triage the request
| Request type | Typical team |
|---|---|
| Quick fact (fee, rule, price) | 1 specialist |
| "Should I…?" decision | 2–4 specialists → `vending-executive` |
| Deliverable (flyer, proposal, app feature) | Builder agent + 1 reviewer |
| Ongoing work (weekly finances, bids) | 1 recurring agent |
| Change the team itself | `vending-team-architect` |

## 2. Write a self-contained brief (agents can't see the conversation)
```
GOAL: <one sentence>
CONTEXT: <facts from the owner + earlier agent outputs, pasted in>
READ: <docs/0X-*.md files that apply>
DELIVER: <exact output, format, word limit>
CONSTRAINTS: <budget, deadline, area>
```

## 3. Sequence
- Run independent tasks **in parallel** (4 at most at once).
- Run dependent tasks **in sequence**, passing outputs forward. Typical order: scout/analyst → operations/legal → finance → sales/marketing → executive.
- Collect every report's **Handoffs**, send each question to its named agent, then stop. That is **one round only**.

## 4. Combine into one answer
- Merge overlapping points. Keep the strongest evidence.
- Show disagreements explicitly ("Finance says 10% max; Sales wants 15%"). Resolve routine ones yourself; send money over $500, legal/tax risk, or contract decisions to `vending-executive`.
- The owner gets one answer, not a stack of reports.

## 5. Budgets
- 6 agent calls per request (8 for a full decision). One handoff round.
- If an agent returns partial work, report it and ask before continuing.

## 6. Tracking files
`docs/project/status.md` has one row per task:
`| # | Task | Owner (agent) | Status (Not started/In progress/Blocked/Done) | Due | Blockers |`

`docs/project/decision-log.md` gets one row per decision, appended and never edited:
`| Date | Decision | Decided by | Why |`

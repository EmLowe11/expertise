# Expert Roster: Vending Business Advisory Team

_The consultant's bench for launching a vending business in Orlando / Sanford, FL. Built from the research in [`docs/README.md`](README.md). Last updated December 2, 2026._

**21 agents** (13 original + 7 added Dec 2 + the `vending-team-architect` meta agent) and **23 shared skills**. Agents live in `.claude/agents/`; skills live in `.claude/skills/<name>/SKILL.md` and are preloaded into each agent through its `skills:` field.

**You talk to one agent: the Project Manager & Orchestrator.** It takes any question, brings in the right experts, has them work together, and returns one combined answer. The repo's `CLAUDE.md` makes every session act as the orchestrator automatically. In the terminal you can also run `claude --agent vending-project-manager`.

---

## 1. The roster

### Leadership & coordination
| Agent | Status | Model | One-line job description |
|---|---|---|---|
| `vending-project-manager` | **ORCHESTRATOR** | Sonnet (high) | Your single point of contact: takes any question, picks the experts, has them work together, and returns one combined answer. Also tracks status and decisions. |
| `vending-team-architect` | **META** | Sonnet (high) | Creates new agents and skills and improves existing ones to the official Claude Code format, then validates the whole team. |
| `vending-executive` | existing | Opus (high) | Acting CEO: weighs specialist reports, resolves conflicts, and makes the GO / NO-GO / GO-IF call with a 30-day plan. |

### Business strategy & market
| Agent | Status | Model | One-line job description |
|---|---|---|---|
| `vending-market-analyst` | **NEW** | Sonnet | Keeps market, customer and competitor research current, tracks competitors and new employers, and finds which products and sites perform best from sales data. |
| `vending-location-scout` | existing | Sonnet | Finds and ranks specific Sanford/Orlando sites to pitch, with traffic, incumbents, decision-maker role and timing. |

### Sales, marketing & customer relationships
| Agent | Status | Model | One-line job description |
|---|---|---|---|
| `vending-marketing` | existing | Sonnet | Positioning, copy and promotions that make you the local, responsive alternative to "free machine" competitors. |
| `vending-brand-designer` | **NEW** | Sonnet | Produces the real files (logo, flyer, pamphlet, wrap mockup, business card) as editable HTML/SVG and print-ready PDF. |
| `vending-outreach-strategist` | existing | Sonnet | Finds public business contacts, drafts outreach with attachments, and proposes visit times. Never sends without approval. |
| `vending-sales-closer` | existing | Sonnet | Pitch scripts, objection handling and commission negotiation to win placements, including from incumbents. |
| `vending-account-manager` | **NEW** | Haiku | Keeps placed hosts happy: check-ins, complaint replies, commission statements, at-risk flags and renewal offers (drafts only). |

### Operations & technical
| Agent | Status | Model | One-line job description |
|---|---|---|---|
| `vending-operations` | existing | Sonnet | Machines, suppliers, product mix, restocking schedules, route planning and storage. |
| `vending-equipment-tech` | **NEW** | Sonnet | Troubleshoots machines, sets up Nayax/Cantaloupe readers and telemetry, inspects used machines, and guards against skimmers. |
| `vending-app-builder` | existing | Sonnet (high) | Builds and maintains the lead-tracking app (pipeline, reminders, scoring, map, bids, per-machine sales). |

### Finance & accounting
| Agent | Status | Model | One-line job description |
|---|---|---|---|
| `vending-financial-advisor` | existing | Opus (high) | Budgets, financing, unit economics, break-even, maximum commission, and whether a site or route purchase is worth it. |
| `vending-accountant` | existing | Sonnet | Sets up the books, explains Florida sales tax by county, 1099s, and the federal tax basics. |
| `vending-finance-tracker` | existing | Sonnet | Weekly per-machine profit and loss, commissions owed, sales tax set-aside, cash runway and alerts from real sales data. |

### Legal, risk & people
| Agent | Status | Model | One-line job description |
|---|---|---|---|
| `vending-legal-compliance` | existing | Opus (high) | Licenses, tax receipts, placement contracts, liability and scam avoidance. |
| `vending-risk-insurance` | **NEW** | Sonnet (high) | Maintains the risk register and compares coverage (GL, BOP, equipment floater, auto, workers' comp), with a focus on Florida hurricanes. |
| `vending-hr-staffing` | **NEW** | Sonnet | When and whom to hire, Orlando pay vs. the $15 minimum wage, contractor vs. employee rules, workers' comp, onboarding and safety. |

### Public contracts
| Agent | Status | Model | One-line job description |
|---|---|---|---|
| `vending-bid-watcher` | existing | Haiku | Quick scan for open government and institutional vending bids in the area. |
| `vending-proposal-writer` | existing | Sonnet | Builds the compliance checklist, recommends bid or no-bid, and drafts proposals. Never submits. |

### Why these 7 were added (gaps found in the research)
| New agent | Research gap it fills |
|---|---|
| Project Manager & Orchestrator | You asked for one point of contact that combines expert answers. No existing agent could delegate. |
| Team Architect (meta) | Lets the team grow and improve itself: new experts, new skills, better prompts. |
| Market Analyst | Each research file ends with **open questions**, and competitor and incumbent data goes stale (`01`–`03`). |
| Brand Designer | The outreach agent needs a logo, flyer and pamphlet that don't exist yet. Marketing writes copy but can't make files. |
| Account Manager | Risk #2 is **losing sites through poor service or at renewal** (`08`). Nobody owned retention. |
| Equipment Tech | Breakdowns, card skimming and reader setup are top risks (`08`). Operations chooses machines but doesn't fix them. |
| Risk & Insurance | The research found an **unresolved hurricane / named-storm / floater coverage gap** (`08`). |
| HR & Staffing | `06-staffing.md` defines hiring phases, the $15 minimum wage and workers' comp rules, but nobody owned them. |

### Model mix
Full rationale, first names, voices and working styles: [agent-brains.md](agent-brains.md). Each agent's private documents: [`knowledge/`](../knowledge/README.md).

| Model | Count | Used for |
|---|---|---|
| **Opus** | 3 | Deep strategy, legal and finance judgment: Executive, Legal, Financial Advisor |
| **Sonnet** | 16 | Skilled specialist work: research, writing, analysis, coordination, code, design |
| **Haiku** | 2 | Simple, repeatable tasks: Bid Watcher, Account Manager |

---

## 2. Shared skills

A **skill** is a reusable know-how package (instructions, checklists, templates, scripts). Each skill is written once in `.claude/skills/<name>/SKILL.md` and **preloaded in full** into every agent that lists it under `skills:`. Skills with scripts: `unit-economics-model` (profit and max-commission calculator), `sales-csv-ledger-analysis` (ledger summary), `document-and-print-design` (HTML→PDF/PNG), `agent-and-skill-authoring` (team validator and Bash guard).

| # | Skill | What it gives the agent | Used by |
|---|---|---|---|
| 1 | `handoff-protocol` | Standard report format (Answer · Why · Risks · **Handoffs** · Confidence), word limits, and how to name which agent must weigh in next | **All 21 agents** |
| 2 | `delegation-and-status-tracking` | How to split work, write self-contained briefs, run tasks in parallel vs. in sequence, and update `status.md` / `decision-log.md` | project-manager, executive |
| 3 | `decision-synthesis` | Compare recommendations, surface conflicts, state trade-offs, and decide GO / NO-GO / GO-IF | executive, project-manager, financial-advisor |
| 4 | `sanford-orlando-market-context` | Key facts from `docs/01`–`03`: growth, industrial parks, SFB airport, employers, competitors | market-analyst, location-scout, marketing, sales-closer, outreach-strategist, executive, proposal-writer, project-manager |
| 5 | `source-verified-web-research` | Prefer primary sources, flag vendor and SEO content, date every figure, respect search caps | legal-compliance, market-analyst, location-scout, bid-watcher, operations, equipment-tech, risk-insurance, hr-staffing, marketing, financial-advisor, accountant, proposal-writer, outreach-strategist, team-architect |
| 6 | `site-qualification-scoring` | The 50+/day traffic, dwell-time and food-scarcity test; host-type ranking; a 1–10 lead score | location-scout, market-analyst, sales-closer, outreach-strategist, app-builder, account-manager |
| 7 | `lead-tracker-schema` | The shared lead and account data fields and pipeline stages (Prospect → Installed / Lost) | location-scout, outreach-strategist, account-manager, app-builder, project-manager, sales-closer |
| 8 | `florida-vending-compliance` | DOR DR-11 per county, Sanford → Seminole BTR order, F.S. 205.0537, DBPR fresh-food scope, ABT | legal-compliance, accountant, proposal-writer, risk-insurance, finance-tracker, operations |
| 9 | `florida-sales-tax-by-county` | Seminole vs. Orange surtax, filing frequency, vending receipt calculations | accountant, finance-tracker, financial-advisor |
| 10 | `unit-economics-model` | Per-machine P&L formula, 3 scenarios, payback, maximum-commission calculation | financial-advisor, finance-tracker, sales-closer, proposal-writer, account-manager, executive, operations |
| 11 | `sales-csv-ledger-analysis` | Read Nayax/Cantaloupe exports, ledger format, dedupe imports, product and site performance | finance-tracker, accountant, market-analyst, equipment-tech, app-builder |
| 12 | `placement-agreement-terms` | Clause checklist: term, commission base (gross vs. net), service level, insurance, removal, renewal | legal-compliance, sales-closer, account-manager, risk-insurance, proposal-writer, financial-advisor |
| 13 | `brand-voice-and-copywriting` | Positioning line, proof points, tone, approved claims vs. claims needing verification | marketing, brand-designer, outreach-strategist, sales-closer, account-manager, proposal-writer |
| 14 | `can-spam-and-outreach-compliance` | Honest subject line, physical address, opt-out, business-contacts-only, no data brokers | outreach-strategist, account-manager, marketing, legal-compliance |
| 15 | `owner-approval-gate` | Never send, book, submit, buy or sign. Save drafts and ask "Approve, edit, or skip?" | outreach-strategist, account-manager, proposal-writer, project-manager, brand-designer, team-architect |
| 16 | `document-and-print-design` | HTML/SVG layouts and PDF rendering with Playwright; Letter and tri-fold templates | brand-designer, proposal-writer, marketing |
| 17 | `rfp-compliance-matrix` | Turn "shall/must" statements and required forms into a checklist; bid/no-bid criteria; set-asides | proposal-writer, bid-watcher, legal-compliance, executive |
| 18 | `cashless-and-telemetry` | Nayax/Cantaloupe setup, fees, alerts, exports; 78% cashless trend; skimmer checks | equipment-tech, operations, finance-tracker, app-builder, market-analyst |
| 19 | `product-mix-and-planogram` | Mix by site type (warehouse, office, hospital), healthy row, price endings, rotating stock first-in first-out | operations, market-analyst, account-manager, marketing |
| 20 | `route-and-visit-scheduling` | Telemetry-driven restock routes, best visit windows by site type, drive-time clustering | operations, outreach-strategist, hr-staffing, project-manager |
| 21 | `risk-register-and-hurricane-playbook` | Likelihood × impact scoring, mitigations, before / during / after storm steps | risk-insurance, executive, project-manager, operations, legal-compliance, financial-advisor |
| 22 | `florida-employment-basics` | $15 minimum wage, contractor test (F.S. 440.02), workers' comp at 4+ employees, payroll taxes | hr-staffing, legal-compliance, accountant, risk-insurance |
| 23 | `agent-and-skill-authoring` | Official subagent and skill format, model guide, mandatory guardrails, change workflow, `validate_team.py` | team-architect |

### Skills per agent (quick lookup)
| Agent | Skills |
|---|---|
| project-manager | 1, 2, 3, 4, 7, 15, 20, 21 |
| executive | 1, 2, 3, 4, 10, 17, 21 |
| market-analyst | 1, 4, 5, 6, 11, 18, 19 |
| location-scout | 1, 4, 5, 6, 7 |
| marketing | 1, 4, 5, 13, 14, 16, 19 |
| brand-designer | 1, 13, 15, 16 |
| outreach-strategist | 1, 4, 5, 6, 7, 13, 14, 15, 20 |
| sales-closer | 1, 4, 6, 7, 10, 12, 13 |
| account-manager | 1, 6, 7, 10, 12, 13, 14, 15, 19 |
| operations | 1, 5, 8, 10, 18, 19, 20, 21 |
| equipment-tech | 1, 5, 11, 18 |
| app-builder | 1, 6, 7, 11, 18 |
| financial-advisor | 1, 3, 5, 9, 10, 12, 21 |
| accountant | 1, 5, 8, 9, 11, 22 |
| finance-tracker | 1, 8, 9, 10, 11, 18 |
| legal-compliance | 1, 5, 8, 12, 14, 17, 21, 22 |
| risk-insurance | 1, 5, 8, 12, 21, 22 |
| hr-staffing | 1, 5, 20, 22 |
| bid-watcher | 1, 5, 17 |
| proposal-writer | 1, 4, 5, 8, 10, 12, 13, 15, 16, 17 |
| team-architect | 1, 5, 15, 23 |

**Most shared skills:** `handoff-protocol` (21 agents), `source-verified-web-research` (14), `sanford-orlando-market-context` (8), and `unit-economics-model` (7).

---

## 3. How a request flows

```
You ──► Project Manager ──► plans tasks
                           ├─► specialists (≤4 at once, ≤6 calls per request)
                           │     └─ each report lists "Handoffs"
                           ├─► routes handoff questions (1 round max)
                           ├─► Executive (only for money > $500, contracts, legal/tax risk, conflicts)
                           └─► short report back to you + status.md / decision-log.md
```

**Safety rails (all agents):** turn limits, search caps, word limits, only the orchestrator can spawn agents (nesting depth 2: you → orchestrator → specialists), nothing outbound without your approval (hard-blocked for outreach and account manager), and private finance data stays out of git.

# How to Talk to Your Experts

You have **21 agents**, but you only need to remember one thing: **just ask your question**. In this project, every Claude Code session acts as the **Project Manager & Orchestrator** (set by `CLAUDE.md`). It picks the experts, has them work together, and gives you **one combined answer**.

This guide shows three ways to talk to the team:
1. **Team prompts:** several experts coordinate through the orchestrator (most common)
2. **One specific expert:** go straight to a single agent
3. **The whole team:** a broad review across every area

---

## 1. Team prompts (orchestrator coordinates several experts)

Copy, paste, and change the details in **[brackets]**. Each prompt names the outcome you want; the orchestrator decides who does what. The "Experts likely involved" line shows what to expect, so you don't need to name them.

### Example A: Should I take this location?
```
I have a lead: [a newly leased 116,000 sq ft warehouse on West Airport Blvd in Sanford], about [150 employees on 2 shifts including nights], [no food within a mile], and [no current vending vendor]. I have [$8,000] to start. Canteen and Uncrowned Vending will probably pitch them too.

Should I go after it, and if so, what offer wins it without losing money? I want one answer with a GO / NO-GO / GO-IF decision, the machine setup, the maximum commission I can offer, the licenses I need first, and a pitch plan. Save the decision to docs/decisions/.
```
**Experts likely involved:** location scout → operations + legal (in parallel) → financial advisor → sales closer → executive (final call).
**Why it works:** it has a real decision, real numbers, a competitor angle, and a clear list of what the answer must contain.

### Example B: My 30-day launch plan
```
I want to place my first 2 machines in Sanford within 30 days. My budget is [$6,000] and I can work [15] hours a week on this. Give me one combined 30-day launch plan: the paperwork in the right order with costs, which machines and card readers to buy, the first 10 locations to approach, my brand and leave-behind, and the biggest risks to watch. Put each task on the status board with an owner and date.
```
**Experts likely involved:** legal compliance, operations, location scout, marketing, risk & insurance, financial advisor → executive.
**What you get:** a dated plan in `docs/project/status.md`, not six separate reports.

### Example C: Prepare me to pitch this week
```
I'm walking into [3] businesses this week: [an auto dealership on Rinehart Rd, a gym in Lake Mary, and a distribution center near the Sanford airport]. Get me ready: find the right contact for each, draft an email or walk-in approach for each, give me a short pitch and answers to likely objections, and make sure I have a flyer to leave behind. Suggest the best day and time to visit each one. Don't send anything. I'll approve first.
```
**Experts likely involved:** location scout, outreach strategist, sales closer, marketing / brand designer.
**Guardrail in action:** drafts are saved to `docs/outreach/`. Nothing is sent until you say "approve."

### Example D: A public bid just came out
```
Check whether any vending bids are open right now in Seminole County, Orange County, Sanford, or at the Sanford or Orlando airports. If there's one worth chasing, tell me whether I should bid, what I'd have to offer, what insurance and paperwork it requires, and draft the proposal for me to review. If nothing is open, tell me when the next one is likely.
```
**Experts likely involved:** bid watcher (fast and cheap) → proposal writer + legal + financial advisor + risk & insurance (only if a bid is found) → executive (bid / no-bid).
**Why it's efficient:** the cheap scanner runs first, and the expensive experts only join if there's something real.

### Tips for good team prompts
- **Give real numbers:** budget, headcount, hours, commission. The experts make fewer assumptions.
- **Say what the final answer must include:** decision, plan, drafts or files.
- **Say "don't send anything"** if you want to be extra clear. It's already the default.
- **Ask for files** ("save it to docs/…") when you want something to keep.

---

## 2. Ask one specific expert

Use this when you know exactly who you need and want a fast, focused answer.

### Option 1: Name the agent in your message (easiest)
```
Use the vending-legal-compliance agent: do I need a separate Seminole County business tax receipt for each location where I place a machine?
```
```
Ask vending-financial-advisor: if a machine sells $650 a month and costs me $2,800 installed, what's the highest commission I can offer and still pay it off in 12 months?
```
```
Have vending-brand-designer make a logo and a one-page flyer for a business called [Sunrail Snacks]. Use placeholders for my phone and email.
```

### Option 1b: Use the expert's first name
```
Ask Priya: what's the most commission I can offer at a site doing $700 a month?
```
Names are listed in [agent-brains.md](agent-brains.md). Morgan (the orchestrator) routes it.

### Option 2: @-mention the agent
In Claude Code, type `@` and choose the agent from the list, then your question:
```
@vending-equipment-tech My Dixie-Narco drink machine shows a "SOLD OUT" light on every button but it's full. What do I check first?
```

### Option 3: Run a single expert as the whole session (terminal)
```bash
claude --agent vending-operations
```
Everything in that session goes straight to the operations expert. Type `/exit` to leave.

### Option 4: Run a skill directly (quick calculators and checklists)
```
/unit-economics-model 800 3000 0.10
```
```
/site-qualification-scoring Acme Logistics, 120 workers, 24/7 shifts, no food nearby, no vending today
```

### Who to ask for what
| Question about… | Ask |
|---|---|
| Licenses, contracts, legal risk | `vending-legal-compliance` |
| Money, financing, ROI, max commission | `vending-financial-advisor` |
| Bookkeeping, sales tax setup | `vending-accountant` |
| Weekly profit, cash, alerts | `vending-finance-tracker` |
| Brand, copy, promotions | `vending-marketing` |
| Logo, flyer, pamphlet files | `vending-brand-designer` |
| Where to place machines | `vending-location-scout` |
| Competitors, market trends, what's selling | `vending-market-analyst` |
| Pitch scripts, negotiating | `vending-sales-closer` |
| Contacts, outreach emails, visit times | `vending-outreach-strategist` |
| Keeping current locations happy | `vending-account-manager` |
| Machines, suppliers, stocking, routes | `vending-operations` |
| Repairs, card readers | `vending-equipment-tech` |
| Insurance, hurricanes, risks | `vending-risk-insurance` |
| Hiring and pay | `vending-hr-staffing` |
| Open public bids | `vending-bid-watcher` |
| Writing a bid or proposal | `vending-proposal-writer` |
| The lead-tracking app | `vending-app-builder` |
| A final go / no-go call | `vending-executive` |
| Adding or improving an agent or skill | `vending-team-architect` |

Full job descriptions: [`expert-roster.md`](expert-roster.md).

---

## 3. Ask the whole team

To keep things fast and affordable, the orchestrator normally uses **the fewest experts that can answer well** (6 agent calls per request, 8 for a full decision). For a broad, everyone-weighs-in review, say so explicitly. It will then cover **every area** by running the most relevant expert from each, and finish with the executive.

### Whole-team review prompt
```
Full team review: I'm planning to [launch with 2 used combo machines in Sanford industrial parks in January with a $6,000 budget]. I want every area of the team to weigh in: market, locations, sales and marketing, operations and equipment, finance and accounting, legal, insurance and risk, and staffing. Have each area flag its top concern and top recommendation, resolve any disagreements, and have the executive give a final GO / NO-GO / GO-IF with a 30-day plan. Give me one combined answer.
```

### Whole-team brainstorm prompt (lighter)
```
Ask the whole team: what are the 5 biggest things I'm probably not thinking about before launching? One combined list, ranked, with which expert raised each one.
```

### What happens behind the scenes
```
You ─► Orchestrator ─► picks 1 expert per area (≤4 at a time)
                        ├─ market / sites      ├─ finance
                        ├─ sales / marketing   ├─ legal / risk
                        ├─ operations / tech   └─ people
                        ├─► routes their "Handoffs" questions (1 round)
                        └─► Executive decides ─► ONE combined answer to you
```
A whole-team review takes longer and costs more than a normal question. Use it for big decisions, not everyday questions.

---

## Good to know
- **Nothing leaves without you.** Emails, calendar invites, bids, purchases and agreements are always drafts until you say "approve."
- **You'll see who said what.** Combined answers credit each finding to the expert role and show where experts disagreed.
- **Progress is tracked** in [`project/status.md`](project/status.md), and decisions in [`project/decision-log.md`](project/decision-log.md).
- **Want a new expert?** Ask: "Add an agent that handles [vending machine financing applications]." The team architect builds it and updates the roster.

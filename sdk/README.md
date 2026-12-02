# Ask Jade from the command line (Claude Agent SDK)

`ask-jade.mjs` loads **Jade**, Royal Replenish's marketing & promotions lead, from `.claude/agents/vending-marketing.md`, together with:
- her **7 preloaded skills** from `.claude/skills/`
- her **knowledge folder** `knowledge/vending-marketing/`. Text files (README, brochure review) go into her prompt. The PDF business card and brochure image are listed so she opens them with the Read tool when relevant.

It asks her the question you type and prints her answer. It uses the [Claude Agent SDK](https://code.claude.com/docs/en/agent-sdk/overview) (`@anthropic-ai/claude-agent-sdk`), which bundles the Claude Code engine, so nothing else needs installing.

## 1. Install (once)
Requires **Node.js 18 or newer** (`node -v` to check). From the repo root:
```bash
cd sdk
```
```bash
npm install
```

## 2. Set your API key
Create a key at https://platform.claude.com/settings/keys, then set it in the terminal you'll run the script from.

**macOS / Linux:**
```bash
export ANTHROPIC_API_KEY="sk-ant-...your key..."
```
**Windows PowerShell:**
```powershell
$env:ANTHROPIC_API_KEY = "sk-ant-...your key..."
```
Don't paste the key into any file in this repo.

## 3. Ask Jade a question
```bash
node ask-jade.mjs "What 3 changes to my brochure would help most with warehouse managers?"
```
Her answer prints to the screen. A last line shows the turns used and cost, e.g. `[Jade · 3 turns · $0.0420]`.

### Other options
Check that Jade loads correctly, with no API key needed and no cost:
```bash
node ask-jade.mjs --check
```
Ask a different agent from `.claude/agents/` (Priya, Marcus, Benny…):
```bash
node ask-jade.mjs --agent vending-sales-closer "Write my walk-in opener for a distribution center."
```
Change the per-question spending cap (default $1.00):
```bash
JADE_MAX_BUDGET_USD=0.50 node ask-jade.mjs "Draft a LinkedIn message to a facilities manager."
```

## How it works (and its guardrails)
| Setting | Value | Why |
|---|---|---|
| Agent | `agents: { "vending-marketing": … }` + `agent: "vending-marketing"` | Runs Jade as the **main** agent, the same as `claude --agent vending-marketing` |
| Model | from her file (`sonnet`) | Per `docs/agent-brains.md` |
| Tools | only hers (Read, Grep, Glob, WebSearch, WebFetch), pre-approved | Can't write files, run commands or spawn agents |
| Permission mode | `dontAsk` | Anything not pre-approved is denied, never prompted |
| Max turns | from her file (15) | Stops runaway loops |
| Spend cap | `maxBudgetUsd` $1.00 (`JADE_MAX_BUDGET_USD`) | Stops runaway cost |
| Project settings | `settingSources: []` | The repo's `CLAUDE.md` makes sessions act as Morgan (orchestrator). That's turned off so Jade stays Jade. Her skills and knowledge are added directly instead. |

When you add files to `knowledge/vending-marketing/` or edit her agent file or skills, the script picks them up automatically on the next run.

## What `--check` verifies (no API key, no cost)
It points the SDK at a tiny **local fake API server** with a dummy key, so nothing reaches Anthropic, then confirms:
- Jade is registered and runs on Sonnet with only her tools, in `dontAsk` mode
- the request the SDK *would* send contains her persona, all 7 skills and her knowledge files
- the orchestrator instructions from `CLAUDE.md` are **not** included

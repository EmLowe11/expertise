---
name: unit-economics-model
description: Per-machine profit model for the vending business — monthly net, margin, payback, and maximum affordable location commission across conservative/expected/optimistic scenarios. Includes a calculator script. Use for pricing, commission offers, site go/no-go, proposals and renewals.
argument-hint: "[monthly-sales] [machine-cost] [commission-pct]"
---

# Unit economics model

## Formula (per machine, per month)
```
net = sales
    − COGS            (cogs_pct × sales; default 50%)
    − commission      (commission_pct × sales; gross basis unless stated)
    − card fees       (card_fee_pct × cashless_share × sales; default 6% × 78%)
    − reader fee      (default $12)
    − fixed route cost(fuel + insurance share + repairs; default $70)
payback_months = installed_cost ÷ net
```

**Max commission** = the highest commission % where payback is still within the target months (default 12).

## Defaults (from docs/04-costs.md; replace with real numbers)
COGS 50% · card fees 6% on 78% cashless · reader $12 · route/fixed $70 · installed cost: used machine $3,000, new $6,000.

## Run the calculator
```bash
python3 ${CLAUDE_SKILL_DIR}/scripts/unit_economics.py --sales 800 --cost 3000 --commission 0.10
python3 ${CLAUDE_SKILL_DIR}/scripts/unit_economics.py --sales 800 --cost 3000 --max-commission --target-months 12
```
Without `--sales`, it prints conservative / expected / optimistic scenarios ($400 / $800 / $1,400).

## Reporting rules
- Always show the assumptions table plus all three scenarios.
- Flag **NO-GO** if the conservative net is under $0 or the expected payback is over 24 months.

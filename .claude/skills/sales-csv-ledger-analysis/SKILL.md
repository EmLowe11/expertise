---
name: sales-csv-ledger-analysis
description: Read Nayax/Cantaloupe/telemetry sales CSV exports, normalize them into the vending ledger format, avoid double imports, and summarize sales by machine, product, site and county. Includes a summary script. Use for weekly finance runs and product/site performance analysis.
---

# Sales CSV & ledger analysis

## Ledger format (`finance/ledger.csv`, git-ignored)
`date, machine_id, location, county, type, amount, note, source_file`
- `type` is one of `sale | cogs | commission | fee | fuel | repair | other`. Sales are positive; costs are negative.
- `machines.csv`: `machine_id, location, county, commission_pct, commission_base, machine_cost, install_date`

## Normalizing exports
Telemetry exports vary. Map their columns to the ledger:
| Ledger | Common export names |
|---|---|
| date | `Date`, `Transaction Date`, `Time` |
| machine_id | `Machine`, `Device`, `Terminal ID`, `Serial` |
| amount | `Amount`, `Total`, `Price`, `Sale Amount` |
| product | `Product`, `Item`, `Selection` (keep in `note`) |

## Rules
- **Never import the same file twice.** Record processed filenames (finance tracker memory) and check the `source_file` column.
- **Never delete rows.** Correct mistakes with adjusting entries.
- Flag rows with an unknown `machine_id`, negative sales, or future dates. Don't guess.

## Summary script
```bash
python3 ${CLAUDE_SKILL_DIR}/scripts/ledger_summary.py finance/ledger.csv
```
It prints net by machine, sales by county (for tax set-aside) and totals by type.

## Analysis ideas
Top and bottom 5 products by revenue and units · sales by hour and day (shift patterns) · revenue per machine per week vs. the payback target · week-over-week drop over 30% (alert).

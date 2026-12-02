#!/usr/bin/env python3
"""Summarize the vending ledger CSV. Standard library only."""
import csv, sys
from collections import defaultdict

def main(path):
    by_machine = defaultdict(float); sales_county = defaultdict(float); by_type = defaultdict(float)
    with open(path, newline="") as f:
        for r in csv.DictReader(f):
            try:
                amt = float(r["amount"])
            except (KeyError, ValueError):
                print(f"skip bad row: {r}", file=sys.stderr); continue
            by_machine[r.get("machine_id", "?")] += amt
            by_type[r.get("type", "?")] += amt
            if r.get("type") == "sale":
                sales_county[r.get("county", "?")] += amt
    print("Net by machine:")
    for m, v in sorted(by_machine.items()): print(f"  {m:<20}{v:>12,.2f}")
    print("Gross sales by county (tax set-aside basis):")
    for c, v in sorted(sales_county.items()): print(f"  {c:<20}{v:>12,.2f}")
    print("Totals by type:")
    for t, v in sorted(by_type.items()): print(f"  {t:<20}{v:>12,.2f}")

if __name__ == "__main__":
    if len(sys.argv) != 2: sys.exit("usage: ledger_summary.py <ledger.csv>")
    main(sys.argv[1])

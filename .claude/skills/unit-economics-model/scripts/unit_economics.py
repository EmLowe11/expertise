#!/usr/bin/env python3
"""Vending per-machine unit economics. Standard library only."""
import argparse

def net(sales, cogs, comm, card, cashless, reader, fixed):
    return sales - cogs*sales - comm*sales - card*cashless*sales - reader - fixed

def main():
    p = argparse.ArgumentParser()
    p.add_argument("--sales", type=float)
    p.add_argument("--cost", type=float, default=3000)
    p.add_argument("--commission", type=float, default=0.10)
    p.add_argument("--cogs", type=float, default=0.50)
    p.add_argument("--card-fee", type=float, default=0.06)
    p.add_argument("--cashless", type=float, default=0.78)
    p.add_argument("--reader", type=float, default=12)
    p.add_argument("--fixed", type=float, default=70)
    p.add_argument("--max-commission", action="store_true")
    p.add_argument("--target-months", type=float, default=12)
    a = p.parse_args()
    scen = {"input": a.sales} if a.sales else {"conservative": 400, "expected": 800, "optimistic": 1400}
    print(f"Assumptions: cost ${a.cost:,.0f} | COGS {a.cogs:.0%} | commission {a.commission:.0%} | "
          f"card {a.card_fee:.0%} x {a.cashless:.0%} cashless | reader ${a.reader:.0f} | fixed ${a.fixed:.0f}")
    print(f"{'scenario':<13}{'sales':>9}{'net/mo':>10}{'margin':>9}{'payback':>12}")
    for k, s in scen.items():
        n = net(s, a.cogs, a.commission, a.card_fee, a.cashless, a.reader, a.fixed)
        pb = f"{a.cost/n:.1f} mo" if n > 0 else "never"
        print(f"{k:<13}{s:>9,.0f}{n:>10,.0f}{n/s:>9.0%}{pb:>12}")
        if a.max_commission:
            need = a.cost / a.target_months  # net required per month
            room = s - a.cogs*s - a.card_fee*a.cashless*s - a.reader - a.fixed - need
            mc = max(0.0, room / s)
            print(f"{'':<13}max commission for {a.target_months:.0f}-mo payback: {mc:.1%}")

if __name__ == "__main__":
    main()

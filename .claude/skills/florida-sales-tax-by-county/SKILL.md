---
name: florida-sales-tax-by-county
description: How Florida sales tax applies to vending receipts by county — Seminole 7%, Orange 6.5% combined, the DOR divisor method on gross receipts, separate county reporting, filing frequency and set-aside math. Use for tax calculations, ledger set-asides and bookkeeping.
---

# Florida sales tax for vending, by county

## Rates (verify each January against DOR form DR-15DSS)
| County | State | Surtax | **Combined** |
|---|---|---|---|
| Seminole (Sanford, Lake Mary) | 6% | 1.0% | **7.0%** |
| Orange (Orlando) | 6% | 0.5% | **6.5%** |

## Vending method
- Vending prices **include** tax, so tax is backed out of gross receipts with the **DOR divisor** for the county's combined rate:
  `taxable sales = gross receipts ÷ divisor` and `tax due = gross receipts − taxable sales`.
- Take the divisor from the **current DOR brochure GT-800041** table (food and beverage vs. other items differ). The 2023 example for a 6.5% county used **1.0686** for food and beverage. **Don't hard-code it; look it up.**
- If you can't separate item types in a machine, Rule 12A-15.011 requires the **highest divisor** for everything in that machine.
- Report **each county separately** on the return (DR-15), with surtax by county.

## Set-aside rule of thumb (ledger)
Until the divisor is confirmed, reserve **7.0% of Seminole gross** and **6.5% of Orange gross** each week. That slightly overstates the tax, which is the safe side.

## Filing
DOR assigns the filing frequency (monthly, quarterly or annual) by tax volume. Returns are due on the 1st and late after the 20th of the following month. Zero-sales periods still need a return.

## Sources
DOR GT-800041 (floridarevenue.com/Forms_library/current/gt800041.pdf), Rule 12A-15.011, F.S. 212.0515, and DR-15DSS surtax table.

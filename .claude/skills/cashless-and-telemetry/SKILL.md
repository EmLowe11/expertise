---
name: cashless-and-telemetry
description: Cashless payment readers and telemetry for vending — Nayax and Cantaloupe setup, fees, MDB compatibility, low-stock alerts, sales exports, skimmer checks and cashless market data. Use for equipment, operations, finance-data and app-integration questions.
---

# Cashless & telemetry

## Why it matters
- **78% of vending sales are cashless** (Cantaloupe 2026). Cashless tickets average **$2.45 vs. $1.57** cash.
- Telemetry shows sales and stock remotely, so you restock only what's needed. That saves fuel and time, and empty machines lose hosts.

## Main options
| | Nayax (VPOS Touch / Onyx) | Cantaloupe (ePort Engage / G11) |
|---|---|---|
| Hardware | ~$250–$400 | ~$250–$400 |
| Monthly service | ~$8–$15 per reader | ~$8–$15 per reader |
| Processing | ~5–7% effective on small tickets | Similar |
| Dashboard | Nayax Core / VendSys | Seed / Cantaloupe Engage |
_Vendor and reseller pricing, unverified. Get quotes._

## Setup checklist
1. Confirm the machine supports **MDB** (most post-2000 machines do). Older machines may need an MDB adapter.
2. Mount the reader, connect it to the MDB harness, and set the reader as the **cashless device 1**.
3. Activate cellular, set prices in the machine and match them in the dashboard.
4. Configure **low-stock alerts** and a daily sales email.
5. Run a test transaction and refund.

## Exports
Weekly CSV with transaction date, machine/device ID, product/selection and amount. Map the columns per `sales-csv-ledger-analysis`.

## Skimmer and security check (each visit)
Reader is flush with no added overlay · seals intact · no loose wiring · the tamper alert in the dashboard is clear.

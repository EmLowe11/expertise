---
name: lead-tracker-schema
description: Shared data fields, IDs and pipeline stages for vending leads and host accounts, used by the scout, outreach, sales, account manager, app builder and project manager so lists move between agents and the app without reformatting.
---

# Lead tracker schema

## Lead (prospect)
| Field | Type | Example |
|---|---|---|
| `id` | slug | `w-airport-blvd-dc-1` |
| `name` | text | Acme Logistics DC |
| `address` / `area` | text | 2900 W Airport Blvd · Sanford-Airport |
| `type` | enum | warehouse, manufacturing, hospital, clinic, office, call-center, dealership, apartments, gym, laundromat, hotel, school, government, other |
| `headcount` | int | 150 |
| `shifts` | enum | day, two, 24-7 |
| `food_nearby` | enum | none, some, many |
| `incumbent` | text or `none` | Canteen |
| `contract_end` | date or blank | 2027-06-30 |
| `decision_maker_role` | text | Site Operations Manager |
| `contact_channel` | text | facilities@… (public) / main line |
| `score` | 0–10 | 8 (see `site-qualification-scoring`) |
| `stage` | enum | see below |
| `next_action` / `next_action_date` | text / date | Drop-in with flyer · 2026-12-09 |
| `source` | URL | |
| `notes` | text | |

## Stages
`Prospect → Contacted → Pitched → Follow-up → Trial → Signed → Installed` (or `Lost`, with a reason)

## Account (after install)
Adds `install_date`, `machine_ids`, `commission_pct`, `commission_base` (gross or net), `term_end`, `satisfaction` (1–5), `risk` (low/med/high), `last_checkin`.

## Formats
Markdown tables in `docs/`; CSV with the same column names for the app (`app/`).

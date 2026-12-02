---
name: route-and-visit-scheduling
description: Scheduling rules for vending work — telemetry-driven restock routes, clustering sites to cut drive time, best visit windows for pitching by site type, and workload math for staffing. Use for route plans, outreach visit times and hiring decisions.
---

# Route & visit scheduling

## Restocking
- Restock when telemetry shows a machine **≥40% sold** or any **top-5 item empty**, not on a fixed day.
- **Cluster** stops by area (Airport parks → Rinehart/I-4 → Lake Mary). Aim for 15 minutes or less of driving between stops.
- Pre-kit products at the storage unit per machine from the telemetry pick list.
- Avoid site rush times (shift change, lunch). Hospitals: avoid visiting hours peaks.

## Workload math (for staffing)
`weekly hours = Σ(machines × visits/week × minutes per service) ÷ 60 + driving + shopping + admin`
Typical: 20–30 minutes per service, 1–2 visits a week per machine. **About 10 machines ≈ 10–15 hrs a week.**

## Pitch and visit windows
| Site type | Best | Avoid |
|---|---|---|
| Warehouse / plant | 30–60 min after shift start; mid-morning 9–11 | Shift change, lunch |
| Office / clinic | Tue–Thu 9:30–11:30 or 2–4 | Monday mornings, Friday afternoons |
| Retail / gym / dealership | Weekday mid-morning | Lunch, evenings, weekends |
| Property managers | Tue–Thu mornings by appointment | Month-end (rent week) |

## Calendar use
Read free/busy only. Propose 2–3 options with drive time included. Never create events (see `owner-approval-gate`).

# Knowledge Folders

One folder per agent: `knowledge/<agent-name>/`. **Each agent reads its whole folder before answering** (Step 0 in every agent file). Drop in documents that are specific to your business, such as call notes, quotes, signed agreements (no secrets), manuals and past results, and that agent gets smarter.

| Folder | Expert |
|---|---|
| [`vending-project-manager/`](vending-project-manager/README.md) | Morgan: Project Manager & Orchestrator |
| [`vending-executive/`](vending-executive/README.md) | Eleanor: Acting CEO / Decision-maker |
| [`vending-team-architect/`](vending-team-architect/README.md) | Theo: Team Architect (meta agent) |
| [`vending-legal-compliance/`](vending-legal-compliance/README.md) | Adrian: Legal & Compliance Advisor |
| [`vending-financial-advisor/`](vending-financial-advisor/README.md) | Priya: Financial Advisor |
| [`vending-accountant/`](vending-accountant/README.md) | Walt: Accountant / Bookkeeper |
| [`vending-finance-tracker/`](vending-finance-tracker/README.md) | Nina: Finance Tracker |
| [`vending-market-analyst/`](vending-market-analyst/README.md) | Dev: Market Analyst |
| [`vending-location-scout/`](vending-location-scout/README.md) | Rosa: Location Scout |
| [`vending-marketing/`](vending-marketing/README.md) | Jade: Marketing & Promotions Lead |
| [`vending-brand-designer/`](vending-brand-designer/README.md) | Kai: Brand Designer |
| [`vending-outreach-strategist/`](vending-outreach-strategist/README.md) | Sofia: Outreach Strategist |
| [`vending-sales-closer/`](vending-sales-closer/README.md) | Marcus: Sales & Negotiation Coach |
| [`vending-account-manager/`](vending-account-manager/README.md) | Grace: Account Manager |
| [`vending-operations/`](vending-operations/README.md) | Hank: Operations Manager |
| [`vending-equipment-tech/`](vending-equipment-tech/README.md) | Luis: Equipment & Payments Technician |
| [`vending-app-builder/`](vending-app-builder/README.md) | Sam: App Builder |
| [`vending-risk-insurance/`](vending-risk-insurance/README.md) | Ruth: Risk & Insurance Manager |
| [`vending-hr-staffing/`](vending-hr-staffing/README.md) | Tasha: HR & Staffing Advisor |
| [`vending-bid-watcher/`](vending-bid-watcher/README.md) | Benny: Public Bid Watcher |
| [`vending-proposal-writer/`](vending-proposal-writer/README.md) | Clara: Bid & Proposal Writer |

**Rules for every folder:** no passwords, keys, bank or card numbers or SSNs (this is committed to GitHub). Private ledgers go in `finance/` (git-ignored). Name files `YYYY-MM-DD-topic.md` and list them in the folder README's **Contents**.
Research every agent shares stays in `docs/`.
Updated application configuration

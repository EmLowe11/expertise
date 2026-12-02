# Exports

Standalone packages of team agents that you can upload outside this repo.

| File | What | How to use |
|---|---|---|
| `jade-vending-marketing.zip` | **Jade (Marketing & Promotions Lead)** as a Claude skill: persona, instructions, 7 playbooks, knowledge files (brand card, brochure, review) and 4 research docs | claude.ai → **Customize → Skills** → upload the zip. Then ask, e.g., "Jade, rewrite my brochure's 'Why choose us' panel." |

## Rebuild after changes
When Jade's knowledge folder, skills or the research docs change, run:
```bash
python3 exports/build_jade_skill.py
```
The source SKILL.md is in `exports/src/jade-vending-marketing/`. The script copies the current knowledge, playbooks and research, checks claude.ai's format rules (name, description of 1,024 characters or fewer, allowed frontmatter keys), and writes the zip.

**Note:** the zip includes the business card, which shows your phone number and email. Share the zip only with people you'd hand your card to.

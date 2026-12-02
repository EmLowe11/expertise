#!/usr/bin/env python3
"""Build exports/jade-vending-marketing.zip, a standalone Claude skill for claude.ai (Customize > Skills).
Run from the repo root:  python3 exports/build_jade_skill.py
Re-run whenever knowledge/vending-marketing/, Jade's skills or the research docs change."""
import os, re, shutil, sys, zipfile

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
NAME = "jade-vending-marketing"
SRC = os.path.join(ROOT, "exports", "src", NAME, "SKILL.md")
OUT = os.path.join(ROOT, "exports", f"{NAME}.zip")
PLAYBOOKS = ["brand-voice-and-copywriting", "can-spam-and-outreach-compliance", "document-and-print-design",
             "product-mix-and-planogram", "sanford-orlando-market-context", "source-verified-web-research",
             "handoff-protocol"]
RESEARCH = ["07-marketing.md", "03-competitors.md", "02-target-customers.md", "01-market.md"]
AGENT_NAMES = {"vending-financial-advisor": "Priya (Financial Advisor)", "vending-legal-compliance": "Adrian (Legal)",
               "vending-sales-closer": "Marcus (Sales Closer)", "vending-outreach-strategist": "Sofia (Outreach)",
               "vending-brand-designer": "Kai (Brand Designer)", "vending-location-scout": "Rosa (Location Scout)",
               "vending-operations": "Hank (Operations)", "vending-executive": "Eleanor (Executive)",
               "vending-project-manager": "Morgan (Project Manager)"}

def strip_frontmatter(t):
    return re.sub(r"^---\n.*?\n---\n", "", t, count=1, flags=re.S)

def portable(t):
    # Make repo-specific references meaningful outside the repo.
    for a, n in AGENT_NAMES.items():
        t = t.replace(f"`{a}`", n)
    t = re.sub(r"```bash\n[^`]*CLAUDE_SKILL_DIR[^`]*```\n", "_(In the repo, a render script turns HTML into PDF/PNG. Here, deliver HTML/SVG and the owner can print to PDF from a browser.)_\n", t)
    t = t.replace("docs/0", "references/research/0")
    return t

build = os.path.join(ROOT, "exports", "_build", NAME)
shutil.rmtree(os.path.dirname(build), ignore_errors=True)
os.makedirs(os.path.join(build, "references", "playbooks"))
os.makedirs(os.path.join(build, "references", "research"))
shutil.copy(SRC, os.path.join(build, "SKILL.md"))
shutil.copytree(os.path.join(ROOT, "knowledge", "vending-marketing"), os.path.join(build, "references", "knowledge"))
for p in PLAYBOOKS:
    body = strip_frontmatter(open(os.path.join(ROOT, ".claude", "skills", p, "SKILL.md"), encoding="utf-8").read())
    open(os.path.join(build, "references", "playbooks", f"{p}.md"), "w", encoding="utf-8").write(portable(body))
for r in RESEARCH:
    body = open(os.path.join(ROOT, "docs", r), encoding="utf-8").read()
    open(os.path.join(build, "references", "research", r), "w", encoding="utf-8").write(portable(body))

# Validate for claude.ai: allowed frontmatter keys, name and description rules, size.
fm = re.match(r"^---\n(.*?)\n---\n", open(os.path.join(build, "SKILL.md"), encoding="utf-8").read(), re.S).group(1)
keys = {l.split(":", 1)[0].strip() for l in fm.splitlines() if re.match(r"^\w[\w-]*:", l)}
assert keys <= {"name", "description", "license", "compatibility", "metadata", "allowed-tools"}, keys
name = re.search(r"^name:\s*(.+)$", fm, re.M).group(1).strip()
desc = re.search(r"^description:\s*(.+)$", fm, re.M).group(1).strip()
assert name == NAME and re.fullmatch(r"[a-z0-9-]{1,64}", name), name
assert len(desc) <= 1024, f"description {len(desc)} chars > 1024"
assert "<" not in desc and ">" not in desc
lines = open(os.path.join(build, "SKILL.md"), encoding="utf-8").read().count("\n")
assert lines < 500, lines

os.makedirs(os.path.dirname(OUT), exist_ok=True)
with zipfile.ZipFile(OUT, "w", zipfile.ZIP_DEFLATED) as z:
    for dp, _, fns in os.walk(build):
        for fn in sorted(fns):
            full = os.path.join(dp, fn)
            z.write(full, os.path.relpath(full, os.path.dirname(build)))
shutil.rmtree(os.path.dirname(build))
print(f"OK: {OUT} ({os.path.getsize(OUT)//1024} KB) | name={name} | description={len(desc)} chars | SKILL.md {lines} lines")

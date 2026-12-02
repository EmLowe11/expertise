#!/usr/bin/env python3
"""Validate the vending agent team: agent frontmatter, skill wiring, guardrails, roster sync.
Run from the project root:  python3 .claude/skills/agent-and-skill-authoring/scripts/validate_team.py
Exit code 1 if any ERROR."""
import os, re, sys, glob

ROOT = os.environ.get("CLAUDE_PROJECT_DIR") or os.getcwd()
AGENTS = os.path.join(ROOT, ".claude", "agents")
SKILLS = os.path.join(ROOT, ".claude", "skills")
ROSTER = os.path.join(ROOT, "docs", "expert-roster.md")
MODELS = {"sonnet", "opus", "haiku", "fable", "inherit"}
EFFORTS = {"low", "medium", "high", "xhigh", "max"}
COLORS = {"red", "blue", "green", "yellow", "purple", "orange", "pink", "cyan"}
MAY_SPAWN = {"vending-project-manager"}  # orchestrator only

try:
    import yaml
except ImportError:
    sys.exit("PyYAML required (python3 -m pip install pyyaml)")

errors, warns = [], []
def err(m): errors.append(m)
def warn(m): warns.append(m)

def frontmatter(path):
    txt = open(path, encoding="utf-8").read()
    m = re.match(r"^---\n(.*?)\n---\n(.*)$", txt, re.S)
    if not m:
        return None, txt
    try:
        return yaml.safe_load(m.group(1)) or {}, m.group(2)
    except yaml.YAMLError as e:
        err(f"{path}: YAML error {e}")
        return None, txt

def tool_list(v):
    if v is None: return []
    if isinstance(v, list): return [str(x).strip() for x in v]
    return [t.strip() for t in re.split(r",(?![^(]*\))", str(v)) if t.strip()]

# Skills
skills = {}
for d in sorted(glob.glob(os.path.join(SKILLS, "*", ""))):
    name = os.path.basename(os.path.dirname(d))
    p = os.path.join(d, "SKILL.md")
    if not os.path.exists(p):
        err(f"skill {name}: missing SKILL.md"); continue
    fm, body = frontmatter(p)
    if fm is None:
        err(f"skill {name}: missing/invalid frontmatter"); continue
    if fm.get("name") and fm["name"] != name:
        err(f"skill {name}: name '{fm['name']}' != folder")
    desc = str(fm.get("description", "")) + str(fm.get("when_to_use", ""))
    if not desc: err(f"skill {name}: no description")
    if len(desc) > 1536: warn(f"skill {name}: description {len(desc)} chars > 1536 (truncated)")
    lines = body.count("\n")
    if lines > 500: err(f"skill {name}: {lines} lines > 500")
    elif lines > 150: warn(f"skill {name}: {lines} lines (team guideline ≤150)")
    for ref in re.findall(r"\$\{CLAUDE_SKILL_DIR\}/([\w./-]+)", body):
        if not os.path.exists(os.path.join(d, ref)):
            err(f"skill {name}: referenced file missing: {ref}")
    skills[name] = fm

# Agents
agents, used_skills, desc_chars, personas = {}, set(), 0, {}
for p in sorted(glob.glob(os.path.join(AGENTS, "**", "*.md"), recursive=True)):
    fn = os.path.relpath(p, ROOT)
    fm, body = frontmatter(p)
    if fm is None:
        err(f"{fn}: missing/invalid frontmatter"); continue
    n = fm.get("name")
    if not n: err(f"{fn}: no name"); continue
    if ":" in n or n.startswith("-"): err(f"{fn}: invalid name {n}")
    if n in agents: err(f"{fn}: duplicate name {n}")
    if not fm.get("description"): err(f"{n}: no description")
    desc_chars += len(str(fm.get("description", "")))
    m = fm.get("model")
    if m and m not in MODELS and not str(m).startswith("claude-"): err(f"{n}: bad model {m}")
    if not m: warn(f"{n}: no model (inherits parent)")
    e = fm.get("effort")
    if e and e not in EFFORTS: err(f"{n}: bad effort {e}")
    if not isinstance(fm.get("maxTurns"), int): err(f"{n}: maxTurns missing (team policy)")
    c = fm.get("color")
    if c and c not in COLORS: err(f"{n}: bad color {c}")
    tools = tool_list(fm.get("tools")); denied = tool_list(fm.get("disallowedTools"))
    has_agent = any(t == "Agent" or t.startswith("Agent(") for t in tools) if tools else ("Agent" not in denied)
    if has_agent and n not in MAY_SPAWN:
        err(f"{n}: can spawn agents (add Agent to disallowedTools)")
    sk = fm.get("skills") or []
    if not isinstance(sk, list): err(f"{n}: skills must be a YAML list"); sk = []
    if len(sk) > 32: err(f"{n}: more than 32 skills")
    if "handoff-protocol" not in sk: warn(f"{n}: does not preload handoff-protocol")
    for s in sk:
        if s not in skills: err(f"{n}: skill '{s}' not found in .claude/skills")
        elif str(skills[s].get("disable-model-invocation", "")).lower() in ("true", "yes", "on", "1"):
            err(f"{n}: skill '{s}' has disable-model-invocation and cannot be preloaded")
        used_skills.add(s)
    if not os.path.exists(os.path.join(ROOT, "knowledge", n, "README.md")):
        err(f"{n}: missing knowledge/{n}/README.md")
    if f"knowledge/{n}/" not in body or "Step 0" not in body:
        err(f"{n}: prompt lacks 'Step 0' instruction to read knowledge/{n}/")
    if not re.search(r"^## Persona[ \t]*$", body, re.M):
        err(f"{n}: no '## Persona' section (name, voice, working style)")
    else:
        pm = re.search(r"You are \*\*(\w+)\*\*", body)
        if pm:
            if pm.group(1) in personas: err(f"{n}: persona name {pm.group(1)} also used by {personas[pm.group(1)]}")
            personas[pm.group(1)] = n
    if tools and not ({"Read", "Glob"} <= set(tools)):
        err(f"{n}: needs Read and Glob to read its knowledge folder")
    if {"Read", "Glob"} & set(denied):
        err(f"{n}: Read/Glob disallowed; cannot read knowledge folder")
    agents[n] = fm

for s in skills:
    if s not in used_skills: warn(f"skill {s}: not preloaded by any agent")
if desc_chars / 4 > 15000: err(f"agent descriptions ~{desc_chars//4} tokens > 15k budget")

# Roster sync
if os.path.exists(ROSTER):
    roster = set(re.findall(r"`(vending-[a-z-]+)`", open(ROSTER, encoding="utf-8").read()))
    for a in sorted(roster - set(agents)): err(f"roster lists `{a}` but no agent file defines it")
    for a in sorted(set(agents) - roster): warn(f"agent {a} not listed in docs/expert-roster.md")
else:
    warn("docs/expert-roster.md not found")
BRAINS = os.path.join(ROOT, "docs", "agent-brains.md")
if os.path.exists(BRAINS):
    btxt = open(BRAINS, encoding="utf-8").read()
    for a in agents:
        if f"`{a}`" not in btxt: err(f"{a}: no row in docs/agent-brains.md")
    for a, fm in agents.items():
        row = next((l for l in btxt.splitlines() if f"`{a}`" in l and l.startswith("|")), "")
        if row and fm.get("model") and fm["model"].lower() not in row.lower():
            err(f"{a}: model '{fm['model']}' doesn't match docs/agent-brains.md row")
else:
    err("docs/agent-brains.md missing")

print(f"Agents: {len(agents)} | Skills: {len(skills)} | Description budget: ~{desc_chars//4} tokens")
for w in warns: print("WARN ", w)
for e in errors: print("ERROR", e)
print("OK" if not errors else f"{len(errors)} error(s)")
sys.exit(1 if errors else 0)

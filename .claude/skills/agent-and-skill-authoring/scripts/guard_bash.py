#!/usr/bin/env python3
"""PreToolUse guard for the team architect: block destructive or outbound shell commands."""
import json, re, sys
try:
    cmd = json.load(sys.stdin).get("tool_input", {}).get("command", "")
except Exception:
    sys.exit(0)
bad = re.search(r"(^|[\s;&|(])(rm|rmdir|mv|git\s+(push|reset|clean|checkout)|curl|wget|pip3?\s+install|npm\s+(install|i)\b|sudo|chmod\s+-R)\b", cmd)
if bad:
    print(f"BLOCKED by team-architect guard: '{bad.group(0).strip()}' is not allowed. Propose the change to the owner instead.", file=sys.stderr)
    sys.exit(2)
sys.exit(0)

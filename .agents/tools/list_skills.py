"""Prints each downloaded skill's name and what it says it's for.

    python -I list_skills.py <repos-dir> <repo-folder> [chars]
"""
import pathlib
import re
import sys

repo = pathlib.Path(sys.argv[1]) / sys.argv[2]
width = int(sys.argv[3]) if len(sys.argv) > 3 else 150
rows = {}
for f in sorted(repo.rglob("SKILL.md")):
    if ".git" in f.parts:
        continue
    text = f.read_text(encoding="utf-8", errors="replace")
    head = re.match(r"---\s*\n(.*?)\n---", text, re.S)
    head = head.group(1) if head else ""
    desc = re.search(r"^description:\s*(.+?)(?=^\w[\w-]*:|\Z)", head, re.M | re.S)
    desc = " ".join(desc.group(1).split()).strip("\"'>| ") if desc else ""
    rel = f.relative_to(repo).parent.as_posix()
    group = rel.split("/")[1] if rel.startswith("skills/") and rel.count("/") > 1 else ""
    rows.setdefault(group, []).append((f.parent.name, desc))
for group, items in rows.items():
    if group:
        print(f"[{group}] ({len(items)})")
    for name, desc in items:
        print(f"  {name}: {desc[:width]}" if width else f"  {name}")

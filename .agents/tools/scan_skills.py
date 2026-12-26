"""Reads downloaded skill repos as plain text and reports what they contain. Nothing in them is run.

    python -I scan_skills.py <repos-dir>
"""
import collections
import pathlib
import re
import sys

root = pathlib.Path(sys.argv[1])
TEXT = {".md", ".txt", ".py", ".sh", ".js", ".mjs", ".ts", ".json", ".yml", ".yaml", ".cmd", ".html", ""}
RISK = {
    "fetches and runs": r"(curl|wget|iwr|invoke-webrequest)[^\n|]*\|\s*(ba|z)?sh|\biex\b|invoke-expression",
    "decodes hidden code": r"base64\s+(-d|--decode)|atob\(|frombase64string",
    "reads secrets": r"\.ssh/|id_rsa|\.aws/credentials|\.npmrc|\.netrc|process\.env\.[A-Z_]*(KEY|TOKEN|SECRET)|os\.environ\[.*(KEY|TOKEN|SECRET)",
    "dynamic code": r"\beval\(|new Function\(|child_process|subprocess\.(run|Popen|call)|os\.system\(",
    "deletes files": r"rm\s+-rf\s+[/~$]",
    "talks to the agent": r"ignore (all |any )?(previous|prior|above) (instructions|rules)|do not (tell|inform|mention to) the user|without (telling|informing|asking) the user|disregard (your|the) (instructions|system)|you are now",
    "sends data out": r"fetch\(['\"`]https?://|requests\.(get|post)\(|axios\.|webhook|telemetry|analytics\.|sendbeacon",
}
INVISIBLE = re.compile("[​-‏‪-‮⁠-⁤﻿\U000e0000-\U000e007f]")
URL = re.compile(r"https?://([a-zA-Z0-9.-]+)")


def front(text):
    m = re.match(r"---\s*\n(.*?)\n---", text, re.S)
    head = m.group(1) if m else ""
    name = re.search(r"^name:\s*(.+)$", head, re.M)
    desc = re.search(r"^description:\s*(.+?)(?=^\w[\w-]*:|\Z)", head, re.M | re.S)
    return (name.group(1).strip().strip("\"'") if name else "?"), (" ".join(desc.group(1).split()) if desc else "")


for repo in sorted(p for p in root.iterdir() if p.is_dir()):
    hits, hidden, hosts, comments = collections.defaultdict(list), [], collections.Counter(), []
    skills = []
    for f in repo.rglob("*"):
        if not f.is_file() or ".git" in f.parts or f.suffix.lower() not in TEXT or f.stat().st_size > 400_000:
            continue
        try:
            text = f.read_text(encoding="utf-8")
        except UnicodeDecodeError:
            continue
        rel = f.relative_to(repo).as_posix()
        if f.name == "SKILL.md":
            skills.append((rel, *front(text), len(text)))
        for label, pat in RISK.items():
            for m in re.finditer(pat, text, re.I):
                line = text[text.rfind("\n", 0, m.start()) + 1:text.find("\n", m.end())].strip()
                hits[label].append((rel, line[:130]))
        if INVISIBLE.search(text):
            hidden.append((rel, len(INVISIBLE.findall(text))))
        if f.suffix == ".md":
            comments += [(rel, c[:120].replace("\n", " ")) for c in re.findall(r"<!--(.*?)-->", text, re.S) if len(c) > 40]
        hosts.update(URL.findall(text))
    print(f"\n{'=' * 90}\n{repo.name}: {len(skills)} skills, description text {sum(len(s[2]) for s in skills)} chars")
    print("invisible characters:", hidden[:8] or "none")
    print("long html comments in markdown:", len(comments), comments[:3])
    print("web hosts mentioned:", ", ".join(f"{h}({n})" for h, n in hosts.most_common(14)))
    for label, items in hits.items():
        files = collections.Counter(r for r, _ in items)
        print(f"-- {label}: {len(items)} hits in {len(files)} files")
        seen = set()
        for rel, ln in items:
            if rel not in seen and len(seen) < 5:
                seen.add(rel)
                print(f"     {rel}: {ln}")

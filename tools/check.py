"""Pre-publish checks: JSON is valid, every site file is in the offline list,
and no code uses features that iOS 12 Safari (iPad mini 3) lacks.

    python3 tools/check.py
"""
import json
import re
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SITE_DIRS = ["css", "js", "data", "games", "grownups", "img"]
SITE_FILES = ["index.html", "manifest.json"]

# (pattern, why) - things iOS 12 Safari does not support.
JS_BANNED = [
    (r"\?\.", "optional chaining ?."),
    (r"\?\?", "nullish ??"),
    (r"\bPointerEvent\b|pointerdown|pointermove|pointerup", "Pointer Events (iOS 13+)"),
    (r"\.replaceAll\(", "String.replaceAll"),
    (r"\.at\(", "Array.at"),
    (r"\bglobalThis\b", "globalThis"),
    (r"\bstructuredClone\b", "structuredClone"),
    (r"Promise\.allSettled|Promise\.any", "Promise.allSettled/any"),
    (r"\.matchAll\(", "matchAll"),
    (r"^\s*(let|const)\s", "let/const (kept ES5 for safety)"),
    (r"=>", "arrow functions (kept ES5 for safety)"),
    (r"`", "template literals (kept ES5 for safety)"),
]
CSS_BANNED = [
    (r"(?<![-\w])gap\s*:", "flex 'gap' (use grid-gap / margins)"),
    (r"aspect-ratio", "aspect-ratio"),
    (r"(?<![-\w])inset\s*:", "inset"),
    (r"clamp\(", "clamp()"),
    (r":is\(|:where\(|:has\(", ":is/:where/:has"),
]


def main():
    problems = []

    for p in sorted((ROOT / "data").glob("*.json")) + [ROOT / "manifest.json"]:
        try:
            json.loads(p.read_text(encoding="utf-8"))
        except ValueError as e:
            problems.append(f"bad JSON {p.relative_to(ROOT)}: {e}")

    sw = (ROOT / "sw.js").read_text(encoding="utf-8")
    listed = set(re.findall(r"'([^']+)'", sw.split("var FILES")[1].split("];")[0]))
    files = [ROOT / f for f in SITE_FILES]
    for d in SITE_DIRS:
        files += [p for p in (ROOT / d).rglob("*") if p.is_file() and p.name != ".DS_Store"]
    for p in files:
        rel = p.relative_to(ROOT).as_posix()
        if rel not in listed:
            problems.append(f"not in sw.js FILES (won't work offline): {rel}")
    for rel in listed:
        if rel != "./" and not rel.endswith("/") and not (ROOT / rel).exists():
            problems.append(f"sw.js lists a missing file: {rel}")

    for p in [ROOT / "sw.js"] + [f for f in files if f.suffix == ".js"]:
        text = p.read_text(encoding="utf-8")
        for n, line in enumerate(text.splitlines(), 1):
            code = re.sub(r"'(?:[^'\\]|\\.)*'", "''", line.split("//")[0])
            for pat, why in JS_BANNED:
                if re.search(pat, code):
                    problems.append(f"{p.relative_to(ROOT)}:{n} uses {why}")
        r = subprocess.run(["node", "--check", str(p)], capture_output=True, text=True)
        if r.returncode:
            problems.append(f"syntax error in {p.relative_to(ROOT)}: {r.stderr.strip()}")

    for p in (ROOT / "css").glob("*.css"):
        css = re.sub(r"/\*.*?\*/", lambda m: "\n" * m.group().count("\n"), p.read_text(encoding="utf-8"), flags=re.S)
        for n, line in enumerate(css.splitlines(), 1):
            for pat, why in CSS_BANNED:
                if re.search(pat, line):
                    problems.append(f"{p.relative_to(ROOT)}:{n} uses {why}")

    if problems:
        print("\n".join(problems))
        print(f"\n{len(problems)} problem(s)")
        sys.exit(1)
    print(f"All good: {len(files)} files checked.")


if __name__ == "__main__":
    main()

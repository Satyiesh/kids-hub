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


# Emoji added after Emoji 11 (iOS 12.1) that are easy to reach for but will not show on the iPad.
TOO_NEW_EMOJI = set("🟠🟡🟢🟣🟤🟥🟧🟨🟩🟦🟪🟫🛺🧃🧄🧅🫐🪁🪀🦣🦤🪶🦬🫏🪼🪺🦩🦥🦦🦨🧇🧆🧈🦪🧉🧊🛕🛻🪂🦮🪐🦭🫑🫒🫓🫔🫕🫖")


def check_quiz():
    out = []
    for p in sorted((ROOT / "data" / "quiz").glob("*.json")):
        name = p.relative_to(ROOT)
        d = json.loads(p.read_text(encoding="utf-8"))
        items = d.get("items", [])
        ids = [i.get("id") for i in items]
        if len(set(ids)) != len(ids):
            out.append(f"{name}: duplicate item ids")
        if sum(1 for i in items if i.get("level") == 1) < 2:
            out.append(f"{name}: needs at least 2 items with \"level\": 1")
        for i in items:
            tag = f"{name} {i.get('id')}"
            for key in ("id", "name", "mr"):
                if not i.get(key):
                    out.append(f"{tag}: missing {key}")
            if sum(1 for k in ("emoji", "color", "shape") if i.get(k)) != 1:
                out.append(f"{tag}: needs exactly one of emoji / color / shape")
            for other in i.get("never", []):
                if other not in ids:
                    out.append(f"{tag}: never lists an unknown id {other}")
            for ch in (i.get("emoji", "") + i.get("like", "") + "".join(
                    c.get("show", "") for c in i.get("clues", []) if isinstance(c, dict))):
                if ch in TOO_NEW_EMOJI:
                    out.append(f"{tag}: emoji {ch} is too new for iOS 12")
            for c in i.get("clues", []):
                if not (isinstance(c, str) or (isinstance(c, dict) and c.get("q"))):
                    out.append(f"{tag}: clue must be text or {{\"q\": ...}}")
            if i.get("clues") and i.get("kind"):
                others = [o for o in items if o.get("kind") != i["kind"]]
                if len(others) < 3:
                    out.append(f"{tag}: fewer than 3 items of other kinds for clue questions")
    return out


def check_sketch():
    out = []
    name = "data/sketch.json"
    d = json.loads((ROOT / name).read_text(encoding="utf-8"))
    colours = {c["id"] for c in json.loads((ROOT / "data/quiz/colours.json").read_text(encoding="utf-8"))["items"]}
    palette = d.get("palette", [])
    out += [f"{name}: palette colour {c} is not in colours.json" for c in palette if c not in colours]
    paints = d.get("paints", [])
    if not paints or len({c.get("id") for c in paints}) != len(paints):
        out.append(f"{name}: paints are missing or have duplicate ids (the gallery keeps them by id)")
    for c in paints:
        if not c.get("name") or not re.match(r"^(#[0-9a-f]{6}|rainbow)$", str(c.get("color"))):
            out.append(f"{name} paint {c.get('id')}: needs a name and a color (#rrggbb or rainbow)")
    ids = [p.get("id") for p in d.get("pictures", [])]
    if len(set(ids)) != len(ids):
        out.append(f"{name}: duplicate picture ids")
    for p in d.get("pictures", []):
        tag = f"{name} {p.get('id')}"
        out += [f"{tag}: missing {k}" for k in ("id", "name", "say", "mr", "emoji", "parts") if not p.get(k)]
        if not isinstance(p.get("lines"), list):
            out.append(f"{tag}: lines must be a list (it can be empty)")
        if any(ch in TOO_NEW_EMOJI for ch in p.get("emoji", "")):
            out.append(f"{tag}: emoji is too new for iOS 12")
        if all(q.get("trace") is False for q in p.get("parts", [])):
            out.append(f"{tag}: nothing to trace at level 2")
        for q in p.get("parts", []):
            if not q.get("name") or not str(q.get("d", "")).startswith("M"):
                out.append(f"{tag}: every part needs a name and a path d")
            if q.get("colour") not in palette:
                out.append(f"{tag} {q.get('name')}: colour {q.get('colour')} is not in the palette")
    return out


def check_learn():
    out = []
    name = "data/learn.json"
    d = json.loads((ROOT / name).read_text(encoding="utf-8"))
    sketch = {p["id"]: p for p in json.loads((ROOT / "data/sketch.json").read_text(encoding="utf-8"))["pictures"]}
    items = d.get("shapes", []) + d.get("pictures", [])
    ids = [i.get("id") for i in items]
    if len(set(ids)) != len(ids):
        out.append(f"{name}: duplicate ids (stars are kept by id)")
    for i in items:
        tag = f"{name} {i.get('id')}"
        shape = i in d["shapes"]
        need = ("id", "name", "say", "mr", "emoji") + (("like", "lines") if shape else ("steps",))
        out += [f"{tag}: missing {k}" for k in need if not i.get(k)]
        if any(ch in TOO_NEW_EMOJI for ch in i.get("emoji", "")):
            out.append(f"{tag}: emoji is too new for iOS 12")
        for s in [i] if shape else i.get("steps", []):
            if not s.get("say") or not s.get("lines"):
                out.append(f"{tag}: every step needs say and lines")
            for line in s.get("lines", []):
                if not line.startswith("M") or line.count("M") != 1:
                    out.append(f"{tag}: each line must be one stroke (one M): {line}")
        twin = sketch.get(i.get("id"))
        if twin and any(twin[k] != i.get(k) for k in ("name", "mr")):
            out.append(f"{tag}: name or mr differs from data/sketch.json")
    return out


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
        files += [p for p in (ROOT / d).rglob("*") if p.is_file() and p.name != ".DS_Store" and p.suffix != ".md"]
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

    problems += check_quiz()
    problems += check_sketch()
    problems += check_learn()

    if problems:
        print("\n".join(problems))
        print(f"\n{len(problems)} problem(s)")
        sys.exit(1)
    print(f"All good: {len(files)} files checked.")


if __name__ == "__main__":
    main()

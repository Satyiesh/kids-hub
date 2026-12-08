# Agent rules — Kids Hub

- Target device is an **iPad mini 3, iOS 12 Safari**. Write ES5 JavaScript (no arrow functions, let/const, template literals, optional chaining, Pointer Events) and CSS without flex `gap`, `aspect-ratio`, `inset`, `clamp()`. `python3 tools/check.py` enforces this — it must pass before any commit.
- Audience is a 3–5 year old who cannot read: every control is a picture, everything speaks, no timers, no "wrong" buzzers.
- Content lives in `data/*.json`; prefer data changes over code changes.
- Every new or renamed site file goes in `FILES` in `sw.js`; bump `CACHE` on any code change.
- **Privacy:** the site is public. Never commit the child's real name, photos, or personal details. The nickname is stored only on the device.
- Videos are added only from links a parent has approved, or under the parent's standing approval (2026-12-09): kids' songs and stories in English or Marathi from official kids channels (CoComelon, Super Simple Songs, ChuChu TV, Jingle Toons Marathi and similar). Check each id with YouTube oEmbed (embeddable, landscape, not a Short) and tell the parent every video added.
- Push is always the user's call: ask "Push now?" before any `git push`.
- Antigravity (Gemini): collection only — it does not edit code here.
- Session start: read `docs/HANDOFF.md` and `docs/AGENT_TASKS.md`. Session end: update `docs/HANDOFF.md`.

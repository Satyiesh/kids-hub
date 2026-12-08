# Handoff — Kids Hub

_Last updated: 2026-12-08 (Claude)_

## State
v1 built and tested locally; committed on `main`; **not yet on GitHub**.

- Six games: My Videos, Draw, ABC, Count, Memory, Piano. Three levelled games (ABC, Count, Memory) with auto level up/down.
- Grown-ups page (hold ⚙️ 3 s), offline service worker, Home Screen icon.
- `tools/check.py` passes (JSON valid, all files cached offline, no iOS-12-unsafe JS/CSS).

## Tested (desktop browser at 1024×768 and 768×1024)
Hub, ABC look + play, Count level 3 answer flow, a full Memory round, Piano play-along to the end, Draw (brush, stamp, eraser, undo), grown-ups page, nickname + hidden tile, offline reload with server stopped, level-up/down rule.

## Not yet tested
- On the real iPad mini 3 (iOS 12): speech voice, Web Audio, touch, Home Screen install, offline.
- My Videos with real entries (list is empty until the parent sends links); YouTube embed under Screen Time "Allowed Websites Only".

## Next steps
1. User approves → create GitHub repo `kids-hub`, push, enable Pages (main, root).
   ```bash
   gh repo create kids-hub --public --source . --push
   gh api -X POST repos/{owner}/kids-hub/pages -f "source[branch]=main" -f "source[path]=/"
   ```
2. Add approved videos: `python3 tools/add_video.py <link> "Title"`, commit, push.
3. Set up the iPad per README "Setting up her iPad" and test there.
4. v2 ideas: Shapes & colours, drag puzzles, animal sounds, read-aloud stories, sticker chart, Draw colour-in pages, ABC tracing.

## Open questions
- Child's nickname for the welcome screen (set on the device, not in the repo).
- Approved YouTube links.

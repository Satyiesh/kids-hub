# Handoff — Kids Hub

_Last updated: 2026-12-08 (Claude)_

## State
v1 live at **https://satyiesh.github.io/kids-hub/** (repo: https://github.com/Satyiesh/kids-hub, Pages from `main` /root).

- Six games: My Videos, Draw, ABC, Count, Memory, Piano. Three levelled games (ABC, Count, Memory) with auto level up/down.
- Grown-ups page (hold ⚙️ 3 s), offline service worker, Home Screen icon.
- `tools/check.py` passes (JSON valid, all files cached offline, no iOS-12-unsafe JS/CSS).

## v2 (branch v2-picture-quiz, merged to main locally, not pushed yet)
- Picture Quiz engine (`games/quiz/?c=<id>`, data in `data/quiz/*.json`, format in `data/quiz/_FORMAT.md`): Colours, Shapes, Animals, Fruits & Veggies, Vehicles. L1 2 choices, L2 3 look-alikes, L3 clues with 4 choices.
- Two-page home (Learn / Play), arrows + swipe + dots.
- Marathi (Hindi voice reads Devanagari) in quiz, Memory, Count; OFF by default; review page `grownups/marathi.html`.
- Tested: every category x level (choice counts, single right answer, pictures render, clues), Marathi speech parts, pager. Not tested on the real iPad.
- Next: family reviews Marathi words on the iPad review page; send corrections.

## Tested v1 (desktop browser at 1024×768 and 768×1024)
Hub, ABC look + play, Count level 3 answer flow, a full Memory round, Piano play-along to the end, Draw (brush, stamp, eraser, undo), grown-ups page, nickname + hidden tile, offline reload with server stopped, level-up/down rule.

## Not yet tested
- On the real iPad mini 3 (iOS 12): speech voice, Web Audio, touch, Home Screen install, offline.
- My Videos with real entries (list is empty until the parent sends links); YouTube embed under Screen Time "Allowed Websites Only".

## Next steps
1. Add approved videos: `python3 tools/add_video.py <link> "Title"`, commit, push.
2. Set up the iPad per README "Setting up her iPad" and test there.
3. v2 ideas: Shapes & colours, drag puzzles, animal sounds, read-aloud stories, sticker chart, Draw colour-in pages, ABC tracing.

## Open questions
- Child's nickname for the welcome screen (set on the device, not in the repo).
- Approved YouTube links.

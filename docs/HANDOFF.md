# Handoff — Kids Hub

_Last updated: 2026-12-24 (Claude)_

## State
v1 live at **https://satyiesh.github.io/kids-hub/** (repo: https://github.com/Satyiesh/kids-hub, Pages from `main` /root).

- Six games: My Videos, Draw, ABC, Count, Memory, Piano. Three levelled games (ABC, Count, Memory) with auto level up/down.
- Grown-ups page (hold ⚙️ 3 s), offline service worker, Home Screen icon.
- `tools/check.py` passes (JSON valid, all files cached offline, no iOS-12-unsafe JS/CSS).

## v2 (branch v2-picture-quiz, merged and pushed; live)
- Picture Quiz engine (`games/quiz/?c=<id>`, data in `data/quiz/*.json`, format in `data/quiz/_FORMAT.md`): Colours, Shapes, Animals, Fruits & Veggies, Vehicles. L1 2 choices, L2 3 look-alikes, L3 clues with 4 choices.
- Two-page home (Learn / Play), arrows + swipe + dots.
- Marathi (Hindi voice reads Devanagari) in quiz, Memory, Count; OFF by default; review page `grownups/marathi.html`.
- Tested: every category x level (choice counts, single right answer, pictures render, clues), Marathi speech parts, pager. Not tested on the real iPad.
- Next: family reviews Marathi words on the iPad review page; send corrections.

## Tested v1 (desktop browser at 1024×768 and 768×1024)
Hub, ABC look + play, Count level 3 answer flow, a full Memory round, Piano play-along to the end, Draw (brush, stamp, eraser, undo), grown-ups page, nickname + hidden tile, offline reload with server stopped, level-up/down rule.

## Not yet tested
- On the real iPad mini 3 (iOS 12): speech voice, Web Audio, touch, Home Screen install, offline.
- My Videos: 14 videos added 2026-12-09 (7 English, 6 Marathi + Jingle Bells). Not yet confirmed that YouTube's embed plays on iOS 12.5.8 Safari; the YouTube app cannot be installed on iOS 12. Also check the embed under Screen Time "Allowed Websites Only".

## Next steps
1. Add approved videos: `python3 tools/add_video.py <link> "Title"`, commit, push.
2. Set up the iPad per README "Setting up her iPad" and test there.
3. v2 ideas: Shapes & colours, drag puzzles, animal sounds, read-aloud stories, sticker chart, Draw colour-in pages, ABC tracing.

## Open questions
- Child's nickname for the welcome screen (set on the device, not in the repo).
- Approved YouTube links.

## 2026-12-09 UI/UX pass (in progress)
- Fixed: page arrows were ovals on iOS 12 (native button padding). Pushed as 930c62d, cache kids-hub-v2.1.
- My Videos filled from official kids channels under the parent's standing approval (see AGENTS.md).
- UI/UX grilling session ongoing: real-device review via QuickTime mirror (iPad camera source). The game screens still need capturing.
- Testing note: while QuickTime mirrors the iPad, ALL iPad sound plays on the Mac (QuickTime volume slider), not on the iPad. Unplug or quit QuickTime to get sound back on the iPad.

## 2026-12-24 Sketch (merged to `main` and pushed 2026-12-26, cache kids-hub-v2.2)
- New tile on page 2. L1 colour to match, L2 trace, L3 copy freehand; gallery of the latest 20 paintings (`kidshub.sketchGallery`, on the device only).
- Code `games/sketch/game.js`; pictures `data/sketch.json` (format in its `_help`; colours by id from `data/quiz/colours.json`). Add a picture = data only; `tools/check.py` validates it.
- Decisions and test results: `tasks/todo.md`, section "Sketch".
- User approved going live on 2026-12-26 ("Yes, push it live"). Next, on the iPad: check the sound and try tracing with a real finger. If it is too strict or too easy, change `REACH` / `NEAT` at the top of game.js.
- Family to check the new Marathi words on the Check words page (Sketch section).

## 2026-12-26 Ten more Sketch pictures (merged to `main` and pushed 2026-12-26, cache kids-hub-v2.3)
- User: "More pictures", then "Build these 10": moon and star, strawberry, ladybird, duck, rainbow, cat, umbrella, birthday cake, rocket, train.
- Picker shows 10 per page (`PER_PAGE` in game.js) with the home screen's arrows, dots and swipe in the top bar. It remembers the page. More pictures in `data/sketch.json` add pages by themselves.
- Swipe moved from hub.js to `K.swipe` in core.js, used by both. Version 2.3.0, cache kids-hub-v2.3.
- User approved going live on 2026-12-26 ("Yes, push it live").
- OPEN, not designed yet: user wrote "i also want her to train on sketching". Claude suggested "Learn to draw": (1) trace then draw lines and shapes, (2) draw a picture step by step, one piece at a time. Not agreed yet; settle it with the user, one question at a time, before building.

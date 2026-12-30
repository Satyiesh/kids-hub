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


## 2026-12-26 Learn to draw, inside Sketch (merged to `main` and pushed 2026-12-26, cache kids-hub-v2.4)
- User: "i also want her to train on sketching", design round, then "Yes, build it". Decisions and test results: `tasks/todo.md`, section "Learn to draw".
- Code `games/sketch/learn.js`, content `data/learn.json` (one stroke per line, in drawing order; checked by `tools/check.py`). game.js shares its helpers as `window.Sketch`.
- Stars in `kidshub.sketchStars` (on the device only); Grown-ups "Reset all progress" clears them. Version 2.4.0, cache kids-hub-v2.4.
- `FAR_OFF` in learn.js = how different her shape may be before she is shown it again (0.13; higher = more forgiving).
- User approved going live on 2026-12-26 ("Yes, push it live"). Next: try it on the iPad with a real finger, and check the sound. Family to check the Marathi words (Check words page, Learn to draw).

## 2026-12-30 Sketch is now tap-to-fill colouring (merged to `main` and pushed 2026-12-30, cache kids-hub-v2.5)
- User: "She is not liking to draw; instead upgrade it multi color choose to fill the color".
- `tapToFill` in games/sketch/game.js; 20 `paints` in data/sketch.json (one is a rainbow). Each wheel or wing fills by itself. Gallery items carry `c` = a paint id per area.
- User then said "show a picture which she will see and replicate": a finished example is on screen. A different colour still goes on, then a hint, and the right paint glows after 2 misses on a part. All the same = finished; the tick finishes it any time.
- "Level up with more colors to fill in image 4-5-6": 4 levels (`COLOURS` in game.js, progress id `sketchFill`): as drawn, then 4, 5, 6 different colours. Each level shows only the pictures that can have exactly that many; repeated colours are swapped for new ones (`goalFor`).
- Levels (match, trace, copy) and Learn to draw are kept behind Grown-ups > "Drawing in Sketch" (`sketchDrawing`, off by default).
- Tested in desktop Chromium at 1024x748 and 768x1004: all 20 pictures, undo, gallery, empty tick, setting on. Not tested: real iPad (iOS 12), Marathi speech, offline.
- Tested 2026-12-30 (desktop Chromium, both orientations): every picture at all 4 levels, and moving up by itself after 5 good pictures a level.
- User approved going live on 2026-12-30 ("Yes please"). Next: try touch and sound on the real iPad.

## 2026-12-30 Faces and My Body quizzes (merged to `main` and pushed 2026-12-30, cache kids-hub-v2.6)
- User: "add a Happy Smile Sad Angry Surprise face guess ... guess the body part choose option etc".
- Two new Picture Quiz categories, data only: `data/quiz/faces.json`, `data/quiz/body.json`. New optional item field `never` = ids not offered together (happy/smiling, hand/finger).
- Learn page now has 8 tiles (4 across in landscape, 2 across in portrait).
- Family to check the new Marathi words (Check words page).
- Tested in desktop Chromium, both orientations, 45 questions per level: right answer always offered, confusing pairs never together. Not tested on the real iPad.
- User approved going live on 2026-12-30 ("Yes").

# Kids Hub v1

- [x] Shared core: speech, Web Audio sounds, levels, grown-ups lock, offline
- [x] Hub page driven by data/tiles.json, New! badges
- [x] Games: Videos, Draw, ABC, Count, Memory, Piano
- [x] Grown-ups page: nickname, voice, auto-level, per-game level, show/hide tiles, update, reset
- [x] tools/add_video.py, tools/check.py, tools/make_icons.py
- [x] Test at iPad mini sizes (landscape + portrait), offline reload
- [x] Publish to GitHub Pages — https://satyiesh.github.io/kids-hub/
- [ ] Test on the real iPad (iOS 12)

## Review
Everything above runs in a desktop browser with no console errors; `tools/check.py` passes.
Not proven yet: behaviour on real iOS 12 Safari (voice, audio unlock, touch) and YouTube under Screen Time.

# Sketch (branch `sketch`) - decided with the user 2026-12-24

Decisions (user's words): "All three levels", "These 10 are good", "Paint it, then hint",
"Add the gallery", "Own tile on page 2", "Yes Build it".
- L1 colour to match: wrong colour still goes on, then a spoken hint; right colour glows after 2 misses on a part.
- L2 trace: most of the line covered = done, then it fills with colour. L3 copy freehand: she taps the tick, always praised.
- 10 pictures: balloon, sun, apple, fish, ice cream, flower, boat, car, house, butterfly.
- Gallery: latest 20, on the iPad only, cleared only from Grown-ups.

- [x] data/sketch.json (pictures as SVG paths) and checks in tools/check.py
- [x] games/sketch: picker, three levels, gallery
- [x] Tile, Grown-ups gallery row, Marathi word list, sw.js
- [x] Test 10 pictures x 3 levels, portrait + landscape, offline
- [x] User OK 2026-12-26 ("Yes, push it live"), merged to `main` and pushed
- [ ] Tracing with a real finger on the iPad

### Review (2026-12-24)
All 10 pictures finish at all 3 levels, portrait 768x1004 and landscape 1024x748, no errors, nothing off-screen or overlapping.
Tested: wrong-colour hint, glow after 2 misses, Marathi, level up, back button during the celebration, touch input with a second
finger, gallery limit of 20, storage cap, Grown-ups clear button, opening with the server stopped.
Neat tracing counts towards moving up; scribbling finishes the picture but does not. Not proven: a real finger on iOS 12.

# Ten more Sketch pictures (branch `sketch-more-pictures`) - decided with the user 2026-12-26

Decisions (user's words): "More pictures", "Build these 10". Two pages of 10, gallery button on both.
- [x] 10 pictures in data/sketch.json; Marathi names match the quizzes where the same thing appears
- [x] Two-page picker with arrows, dots and swipe
- [x] Test 20 pictures x 3 levels, portrait + landscape, offline
- [x] User OK 2026-12-26 ("Yes, push it live"), merged to `main` and pushed

### Review (2026-12-26)
All 20 finish at all 3 levels at 768x1004 and 1024x748, no errors, nothing off-screen, no scrolling needed. Scribbling at level 2
finishes but does not count. Swipe (Sketch and home), page memory, hints and glow, opening with the server stopped: passed.
Not proven: a real finger on iOS 12.

# Learn to draw, inside Sketch (branch `sketch-learn`) - decided with the user 2026-12-26

Decisions (user's words): "i also want her to train on sketching", "Both, in order", "Inside Sketch",
"Watch, trace, then draw", "All 10, any order", "These 8, just like that", "Yes, build it".
- A pencil button next to the gallery button on both picture pages. Page 1 = lines and shapes, page 2 = step-by-step pictures.
- Lines and shapes: line down, line across, circle, cross, wave, square, slanting line, zigzag, triangle, spiral.
  Any order, star when finished. Watch it drawn, trace it, then draw it alone with a small example.
  Far off = cheer, show it once more, move on. She cannot fail.
- Step by step: balloon, sun, ice cream, house, fish, boat, cat, snail. The iPad draws and says one piece, she draws it
  on her own page (no guide line), taps the tick, next piece. Never marked. Then she can colour it; it goes in the gallery.
- Claude's defaults, told to the user: shape practice is not saved in the gallery (only 20 places); Sketch's three levels do not change.
- [x] data/learn.json, games/sketch/learn.js, pencil button, stars, Marathi word list, checks
- [x] Test 10 shapes and 8 pictures, portrait + landscape, offline; the 20 Sketch pictures again at 3 levels
- [x] User OK 2026-12-26 ("Yes, push it live"), merged to `main` and pushed

### Review (2026-12-26)
Every shape (drawn well and drawn badly) and every picture finishes at 768x1004 and 1024x748, no errors, nothing overlapping.
Shape check against 200 made-up wobbly drawings per shape: 93-100% accepted; scribbles, dots and missing pieces are shown again.
Lookalikes pass (a squarish circle, a wavy zigzag), on purpose. Also passed: touch with a second finger, turning the iPad while
drawing, leaving in the middle, undo only within the current piece, Marathi, reset, opening with the server stopped.
Not proven: a real child's finger on iOS 12, and the sound there.

# Kids Hub

A no-reading learning site for a 3–5 year old, built for an **iPad mini 3 (iOS 12)**.
Plain HTML/CSS/ES5 JavaScript, no build step. Hosted on GitHub Pages; works offline after the first visit.

| Tile | What it does | Levels |
|---|---|---|
| 📺 My Videos | Only the YouTube videos in `data/videos.json`. No search, no feed. | – |
| 🎨 Draw | Finger paint, 3 brush sizes, stamps, eraser, undo | – |
| 🔤 ABC | Look: tap a letter, hear "A is for Apple". Play: find the letter | 1: 2 choices · 2: 3 choices · 3: picture → first letter |
| 🦆 Count | How many? Tap each one to count along | 1: 1–5 · 2: 3–10 · 3: adding two groups (≤10) |
| 😄 Faces · 👃 My Body | Picture quizzes: 11 feelings ("Who is happy?") and 11 body parts ("Find the nose!") | 2 choices → 3 look-alikes → clues with 4 choices |
| 🧠 Memory | Find the animal pairs | 1: 6 cards · 2: 8 · 3: 12 |
| 🖌️ Sketch | See a finished picture and copy its colours by tapping to fill: 20 pictures, 20 paints; hints, never a wrong buzzer; finished ones go in her gallery. "Drawing in Sketch" on the Grown-ups page brings back Learn to draw and the three levels | Colouring: easy → 4 → 5 → 6 colours. Drawing (off by default): match → trace → copy freehand |
| 🎹 Piano | 8 animal keys; songs play first, then the next key glows | – |

**Levels move by themselves:** 4 of the last 5 right → level up; 0–1 right → level down.
Grown-ups can switch this off or set levels by hand.

## Everyday changes

```bash
python3 tools/add_video.py "https://www.youtube.com/watch?v=XXXXXXXXXXX" "Wheels on the Bus"
python3 tools/add_video.py --list
python3 tools/add_video.py --remove XXXXXXXXXXX
python3 tools/check.py        # run before every publish
```

Then commit and push. Her iPad picks up the change the next time it is online.

- **Words, songs, tiles:** edit `data/abc.json`, `data/songs.json`, `data/tiles.json`.
- **New game:** add `games/<id>/index.html` + `game.js` (copy an existing one), add a line to `data/tiles.json` with today's date in `added` (shows a **New!** badge), add its files to `FILES` in `sw.js` and bump `CACHE` (e.g. `kids-hub-v2`).
- **Changed code (not just data):** bump `CACHE` in `sw.js` so the iPad drops the old copy.

## Grown-ups page

Press and hold ⚙️ on the home screen for 3 seconds. Nickname (stored only on the iPad), voice, levels, which tiles show, force update, reset progress.

## Setting up her iPad

1. Erase and set up fresh (Settings → General → Reset → Erase All Content and Settings).
2. Open the site in Safari → Share → **Add to Home Screen**. Open it once on Wi-Fi so it saves for offline.
3. Hold ⚙️ for 3 s → set her nickname → **Test** the voice.
4. Screen Time → Content & Privacy Restrictions → Content Restrictions → Web Content → **Allowed Websites Only**: add the site address. Then check that My Videos still plays; if not, also allow `youtube-nocookie.com` and `youtube.com`.
5. Guided Access (Settings → General → Accessibility) → open Kids Hub → triple-click Home.
6. Side switch not on mute (Web Audio is silent when muted).

## Local preview

```bash
python3 -m http.server 8765
```
Open http://localhost:8765. Grown-ups page: http://localhost:8765/grownups/

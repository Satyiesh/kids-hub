# Picture Quiz data format

One file per category: `data/quiz/<id>.json`. The tile in `data/tiles.json` points to `games/quiz/?c=<id>`.

```json
{
  "id": "animals",
  "ask": "Find the {name}!",          // Play question for levels 1-2
  "items": [
    {
      "id": "cow",
      "name": "Cow",                   // English, spoken and shown
      "mr": "गाय",                      // Marathi (Devanagari), spoken by the Hindi/Marathi voice
      "emoji": "🐄",                    // picture: emoji ... or "color": "#e03131" ... or "shape": "circle"
      "level": 1,                      // 1 = in the familiar starter set; omit for levels 2-3 only
      "kind": "farm",                  // broad category; clue questions take wrong answers from OTHER kinds
      "group": "milk",                 // look-alikes; level 2 takes wrong answers from the SAME group
      "never": ["goat"],               // optional: ids that must not be offered together with this one
      "say": "Moo!",                   // extra line in Look mode
      "like": "🍎",                     // colours only: an object of that colour, shown in Look mode
      "clues": [ "Who says moo?", { "q": "What colour is a banana?", "show": "🍌" } ]
    }
  ]
}
```

Rules: only emoji that exist on iOS 12 (Emoji 11 or older). Every clue must have exactly one right answer
among items of other kinds. Run `python3 tools/check.py` after editing.

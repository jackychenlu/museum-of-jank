# Adding an exhibit

中文投稿也歡迎。英文或中文其中一種先寫好，另一種可以在 PR 裡請人幫忙。

A good exhibit is a bug that looks fine in code review, that many people have written, and that you can feel within ten seconds of pressing a button.

## What goes in the folder

Make `src/exhibits/<your-id>/` with these files:

| File | What it is |
| :-- | :-- |
| `broken.ts` | The mistake, written the way people really write it. Keep it short. |
| `fixed.ts` | The fix. It has to stand alone, because visitors paste it into their own game. |
| `Fixed.cs` | The same fix in C# 9, using only `System`. |
| `fixed.gd` | The same fix in GDScript. Use syntax that Godot 3.5 and 4 share, so that the tests can run it. |
| `index.ts` | The scene, the texts in both languages, the buttons and the demo. |

Then add it to `src/exhibits/index.ts`, and add the same inputs to the three probes in `conformance/`.

## Rules that keep the labels honest

1. **The scene runs the snippets.** Import `broken.ts` and `fixed.ts` in `index.ts`. Do not keep a second copy of the logic.
2. **Everything else is identical.** Same speed, same level, same input on both sides. If you need another difference, the exhibit is really about two bugs.
3. **The number on the plaque is measured.** `facts()` returns what happened in the scene, and `verdict()` turns it into one line.
4. **The demo proves it.** It needs to end with a bad verdict on the broken side and a good one on the fixed side. The test suite checks this for you.
5. **Mistakes can be counted.** "Show the mistake" stops where `verdict()` turns bad. If one run can have several, add `wrongs()`, which returns how many there have been. The same presses must always give the same result, so do not use `Math.random()` in a scene.
6. **Say what the fix costs.** Every fix has a price or a case where you should leave it out.
7. **No borrowed art, sound or code** unless its licence allows it and the pull request names the source.

## Test it

```
npm test
npm run sheet          # draws every scene to out/sheet.png
SHEET=coyote-time,1.5 npm run sheet   # one exhibit, 1.5 seconds in
```

Then open `npm run dev` and play it on a phone held upright, with one thumb.

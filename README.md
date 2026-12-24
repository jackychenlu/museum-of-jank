# Museum of Jank

[繁體中文](README.zh-TW.md)

Ten classic game bugs you can play, each next to its fix.

![The same late jump on both sides: the crooked one falls, the straight one clears the gap](docs/coyote-time.gif)

Your buttons drive both pictures at once. The left one has the bug, the right one does not. When it goes wrong, press **Show the mistake** to stop on the exact frame, step through it one frame at a time, or go on playing from there. Then you copy the fix in TypeScript, C# or GDScript.

## The exhibits

| Exhibit | What players say | What is behind it |
| :-- | :-- | :-- |
| The ledge that eats jumps | “I pressed jump!” | no coyote time |
| The wall made of paper | “Bullets go through walls.” | tunnelling, no swept test |
| The lazy camera | “The camera can’t keep up on my laptop.” | `lerp(a, b, 0.1)` every frame |
| The punch that stopped time | “The game froze in a combo.” | overlapping hit-stops |
| The jump that came too early | “Jump only works half the time.” | no jump buffer |
| The gun that jams on slow PCs | “Bosses take forever on my old PC.” | cooldown reset throws time away |
| The gap that isn’t there | “The guard is stuck on a corner.” | diagonal steps between two walls |
| It can see you | “Something off screen hit me.” | line of sight that is not mutual |
| The stutter at a perfect 60 fps | “It says 60 but looks choppy.” | fixed physics without interpolation |
| The loaded deck | “The starting hand feels rigged.” | biased shuffle |

## Run it

You need Node 22 or later.

```
npm install
npm run dev
```

`npm run build` also writes `dist/museum-of-jank.html`, the whole museum in one file. Only the web fonts come from outside, and it works without them.

## How the claims are checked

`npm test` does four things.

- **Bugs and fixes.** Each exhibit has a demo, which is a list of button presses. The tests replay it and fail unless the broken side goes wrong and the fixed side does not. More tests cover the edges, such as mashing jump or every possible shuffle of six cards.
- **Looking back.** A run is recorded as button presses and played again to reach an old frame. The tests compare those frames with the first showing, pixel by pixel.
- **The page.** The real page code runs in jsdom with pointer and key events. This does not check layout.
- **The three languages.** The C# and GDScript snippets get the same inputs as the TypeScript one, and the results are compared number by number. This part is skipped if the tools are not installed.

| Snippet | What has been verified |
| :-- | :-- |
| TypeScript | Covered by the tests. It is the file that drives the fixed side. |
| C# | Compiled as C# 9 with .NET 10 and compared. Not run inside Unity or Godot .NET. |
| GDScript | Run in Godot 3.5.2 and Godot 4.8 and compared. |

**Not checked yet:** the automated tests pass, but nobody has tried the pictures, the layout or the feel of the controls by hand, on a phone or on a desktop. If something looks or feels wrong, please open an issue.

For the language part, install the .NET 10 SDK, `godot3-server`, `gdtoolkit` and Godot 4. Set `GODOT=/path/to/godot4` if yours is not called `godot`.

## Add an exhibit

Got a bug that everyone writes once? See [CONTRIBUTING.md](CONTRIBUTING.md).

## Good to know

- The scenes use small, readable versions of each problem. Engines often have a built-in answer, and the snippets say so where they do.
- Numbers such as 0.1 seconds of coyote time are starting points, not rules.
- All pictures are drawn by code. The site uses the [Archivo](https://fonts.google.com/specimen/Archivo) and [Noto Sans TC](https://fonts.google.com/noto/specimen/Noto+Sans+TC) fonts from Google Fonts, both under the SIL Open Font License.

MIT licence.

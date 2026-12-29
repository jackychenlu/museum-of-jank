<div align="center">

<h1>Museum of Jank 🖼️</h1>

<p align="center">
  <img src="https://img.shields.io/badge/exhibits-10-ffca3a?style=for-the-badge" alt="exhibits: 10">
  <img src="https://img.shields.io/badge/fixes%20in-TypeScript%20%C2%B7%20C%23%20%C2%B7%20GDScript-2b1533?style=for-the-badge" alt="fixes in: TypeScript · C# · GDScript">
  <img src="https://img.shields.io/badge/node-22%2B-339933?style=for-the-badge" alt="node: 22+">
  <img src="https://img.shields.io/badge/license-MIT-c62d1a?style=for-the-badge" alt="license: MIT">
</p>

<h3>English | <a href="README.zh-TW.md">繁體中文</a></h3>

Ten classic game bugs you can <b>play</b>, each next to its <b>fix</b>.<br>
Your buttons drive both pictures at once. The crooked one has the bug, the straight one does not.

<br>

<h4>The ledge that eats jumps: the same late press on both sides</h4>

![The same late jump on both sides: the crooked one falls, the straight one clears the gap](docs/coyote-time.gif)

</div>

## Features 🎯

- [x] **Ten playable bugs**, each beside the version that works, driven by the same button
- [x] **Show the mistake** stops on the exact frame where it goes wrong
- [x] **Step one frame at a time**, slow it down to ½× or ¼×, or go on playing from there
- [x] **Copy the fix** in TypeScript, C# or GDScript
- [x] **An honest price tag**: every exhibit says what the fix costs and when to leave it out
- [x] **Change the numbers** that matter, such as bullet speed or frame rate, and watch the bug come and go
- [x] English and Traditional Chinese, keyboard and touch
- [x] One HTML file after a build, with no server behind it

## The exhibits 🏛️

![Nine more pairs of pictures from the lobby, each with its title and what players say about it](docs/exhibits.png)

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

## What an exhibit looks like 📺

Every exhibit has its own page: the two pictures, the controls, what goes wrong, the fix, what the fix costs, and the code.

![The wall made of paper, stopped on the frame where the bullet has jumped over the wall](docs/exhibit-page.png)

Here the red dots are where the bullet was on each frame. At 2,400 pixels a second it moves 40 pixels at a time, and the wall is 10 pixels thick. The broken side asks "inside the wall?" only at the dots. The fixed side checks the whole line.

| Control | What it does |
| :-- | :-- |
| The red button, or its key | Plays both sides at once |
| Timeline | Goes back to any earlier frame. Red marks show the mistakes |
| **Pause**, **‹** and **›** | Stops, then steps one frame back or forward |
| **Show the mistake** | Jumps to the frame where the broken side went wrong |
| **Speed** | 1×, ½× or ¼× |
| **Start over** | Clears the run |

## How it works 🧭

```mermaid
flowchart LR
    K["Your button"] --> P["One virtual clock<br>and one input"]
    P --> B["broken.ts<br>the mistake"]
    P --> F["fixed.ts<br>the code you copy"]
    B --> V["What happened:<br>1 ignored, 1 falls"]
    F --> W["What happened:<br>0 ignored, 0 falls"]
    P -. "records presses,<br>not video" .-> T["Timeline:<br>replays to any frame"]
```

- The scene **imports the snippets**. The TypeScript that you copy is the file that drives the straight picture, not a cleaned-up copy.
- Both sides get the **same speed, level and input**. The snippet is the only difference.
- A run is kept as a list of presses. To show an old frame, it is played again from the start.

## Requirements 📦

| | Needed for |
| :-- | :-- |
| Node 22 or later | Running and building the site |
| A browser | Playing |
| .NET 10 SDK, `godot3-server`, `gdtoolkit` and Godot 4 | Only for the tests that compare the three languages. Skipped when missing |

## Quick start 🚀

```shell
git clone https://github.com/jackychenlu/museum-of-jank.git
cd museum-of-jank
npm install
npm run dev
```

Open the address that it prints. To get the whole museum as one file:

```shell
npm run build      # also writes dist/museum-of-jank.html
```

Only the web fonts come from outside, and it works without them.

## How the claims are checked ✅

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

The pictures of the page in this README were taken in Chromium 158 on Linux.

> [!NOTE]
> **Known problem:** on an exhibit's own page, the note "Why nobody notices" currently lands on top of the page header instead of among the other notes.

## Project layout 📁

```text
src/exhibits/<name>/   one folder per bug
  broken.ts            the mistake, the way people really write it
  fixed.ts             the fix, and the code behind the straight picture
  Fixed.cs, fixed.gd   the same fix in C# and GDScript
  index.ts             the scene, the texts, the buttons and the demo
src/core/              the clock, the recording and the drawing tools
src/ui/                the page
conformance/           compares the three languages number by number
```

## Add an exhibit 🧩

Got a bug that everyone writes once? Make one folder with the files above, then prove it with a demo that breaks one side and not the other. [CONTRIBUTING.md](CONTRIBUTING.md) has the steps and the rules.

`npm run sheet` draws every scene to `out/sheet.png`, so you can look at your work without a browser.

## Questions 🤔

### ❓ Can I paste the fix straight into my game?

Yes, each one stands alone. The C# versions use only `System`, and the GDScript versions use syntax that Godot 3.5 and 4 share. The scenes use small, readable versions of each problem, so check first whether your engine has a built-in answer. The snippets say so where it does.

### ❓ Are the numbers right for my game?

They are starting points, not rules. 0.1 seconds of coyote time suits this museum's jump, not every jump.

### ❓ The language tests are skipped

The tools are missing. Install the ones under [Requirements](#requirements-), and set `GODOT=/path/to/godot4` if yours is not called `godot`.

## License 📝

[MIT](LICENSE). All pictures are drawn by code. The site uses the [Archivo](https://fonts.google.com/specimen/Archivo) and [Noto Sans TC](https://fonts.google.com/noto/specimen/Noto+Sans+TC) fonts from Google Fonts, both under the SIL Open Font License.

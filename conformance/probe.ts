/**
 * The same short script exists in TypeScript, C# and GDScript. Each runs the ten
 * fixes through the same inputs and prints one line per fix. The test compares them.
 */
import { follow } from '../src/exhibits/lazy-camera/fixed';
import { CoyoteJump } from '../src/exhibits/coyote-time/fixed';
import { JumpBuffer } from '../src/exhibits/early-jump/fixed';
import { sweep } from '../src/exhibits/paper-wall/fixed';
import { FixedStep } from '../src/exhibits/stutter-step/fixed';
import { shuffle } from '../src/exhibits/loaded-deck/fixed';
import { canStep } from '../src/exhibits/corner-squeeze/fixed';
import { canSee } from '../src/exhibits/one-way-sight/fixed';
import { Trigger } from '../src/exhibits/slow-trigger/fixed';
import { HitStop } from '../src/exhibits/frozen-forever/fixed';

const MAP = ['.....#..', '..#.#...', '.#......', '....##..', '.#...#..'];

export function probe(): Record<string, number[]> {
  const walls = MAP.map((r) => [...r].map((c) => c === '#'));
  const out: Record<string, number[]> = {};

  let cam = 0;
  out['lazy-camera'] = [0.016, 0.033, 0.1, 0.007, 0.25].map((dt) => (cam = follow(cam, 100, 6.32, dt)));

  const coyote = new CoyoteJump(0.1);
  out['coyote-time'] = [];
  for (let i = 0; i < 60; i++) {
    const floor = i < 10 || (i >= 25 && i < 30) || i >= 45;
    out['coyote-time'].push(Number(coyote.update(floor, [13, 15, 36, 37, 50, 51].includes(i), 1 / 60)));
  }

  const buffer = new JumpBuffer(0.12);
  out['early-jump'] = [];
  for (let i = 0; i < 60; i++) {
    const floor = i < 5 || (i >= 20 && i < 24) || i >= 40;
    out['early-jump'].push(Number(buffer.update(floor, [2, 15, 30, 50].includes(i), 1 / 60)));
  }

  const wall = { left: 10, top: 0, right: 12, bottom: 20 };
  out['paper-wall'] = [[0, 5, 40, 5], [40, 5, 0, 5], [0, 5, 9, 5], [0, 30, 40, 30], [0, 0, 40, 40], [11, 5, 11, 9], [11, -10, 11, 30], [0, 25, 40, -15]]
    .map(([a, b, c, d]) => sweep(a, b, c, d, wall));

  const clock = new FixedStep(0.02, 0.25);
  out['stutter-step'] = [0.016, 0.017, 0.033, 0.005, 1, 0.011].flatMap((t) => [clock.advance(t), clock.alpha]);

  const deck = [0, 1, 2, 3, 4, 5, 6, 7];
  const picks = [3, 0, 5, 2, 1, 1, 0];
  let n = 0;
  shuffle(deck, () => (picks[n] + 0.5) / (8 - n++));
  out['loaded-deck'] = deck;

  out['corner-squeeze'] = [];
  out['one-way-sight'] = [];
  for (let y = 0; y < 5; y++) for (let x = 0; x < 8; x++) {
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) out['corner-squeeze'].push(Number(canStep(walls, x, y, dx, dy)));
    for (const [bx, by] of [[0, 0], [3, 2], [7, 4], [6, 1]]) out['one-way-sight'].push(Number(canSee(walls, x, y, bx, by)));
  }

  const trigger = new Trigger(0.075);
  out['slow-trigger'] = [];
  for (let i = 0; i < 60; i++) out['slow-trigger'].push(trigger.update(i < 25 || i > 40, i % 7 === 0 ? 0.21 : 0.031));

  const stop = new HitStop();
  out['frozen-forever'] = [];
  for (let i = 0; i < 60; i++) {
    if ([5, 9, 30].includes(i)) stop.hit(i === 9 ? 0.21 : 0.11);
    out['frozen-forever'].push(stop.update(0.016));
  }
  return out;
}

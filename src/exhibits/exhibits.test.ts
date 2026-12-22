/**
 * Every exhibit makes two promises: the broken side really is broken, and the
 * fixed side really is not. These tests replay what a visitor can do and check
 * the same numbers that the plaques show.
 */
import { describe, expect, it } from 'vitest';
import { exhibits } from '.';
import { rehearse } from '../core/play';
import type { Cue, Exhibit, Params } from '../core/types';

const get = (id: string): Exhibit => exhibits.find((e) => e.id === id)!;
const run = (id: string, opts: { params?: Params; cues?: Cue[]; seconds?: number } = {}) => {
  const pair = rehearse(get(id), opts);
  return { broken: pair.broken.facts(), fixed: pair.fixed.facts(), pair };
};

describe('every exhibit', () => {
  it.each(exhibits.map((e) => [e.id, e] as const))('%s: the demo shows the bug on the broken side only', (_, ex) => {
    const pair = rehearse(ex);
    const p = pair.params;
    expect(ex.verdict(pair.broken.facts(), p).bad).toBe(true);
    expect(ex.verdict(pair.fixed.facts(), p).bad).toBe(false);
  });

  it.each(exhibits.map((e) => [e.id, e] as const))('%s: has every text in both languages', (_, ex) => {
    const texts = [ex.title, ex.symptom, ex.tryIt, ex.why, ex.fix, ex.slips, ex.cost, ...ex.buttons.map((b) => b.label), ...ex.choices.map((c) => c.label)];
    for (const t of texts) {
      expect(t.en.trim()).not.toBe('');
      expect(t.zh.trim()).not.toBe('');
    }
  });

  it.each(exhibits.map((e) => [e.id, e] as const))('%s: runs the same twice', (_, ex) => {
    expect(rehearse(ex).broken.facts()).toEqual(rehearse(ex).broken.facts());
  });
});

describe('coyote-time', () => {
  const jumpLate = (ms: number) => run('coyote-time', { seconds: 2.4, cues: [{ at: 210 / 170 + ms / 1000, press: 'jump' }] });

  it('broken: a jump 60 ms past the ledge is ignored and the player falls', () => {
    expect(jumpLate(60).broken).toMatchObject({ jumps: 0, falls: 1, ignored: 1 });
  });
  it('fixed: the same press works', () => {
    expect(jumpLate(60).fixed).toMatchObject({ jumps: 1, falls: 0, ignored: 0 });
  });
  it('fixed: it is a short grace, not a free air jump', () => {
    expect(jumpLate(200).fixed).toMatchObject({ jumps: 0, falls: 1 });
  });
  it('both sides treat a jump from solid ground the same', () => {
    const r = jumpLate(-60);
    expect(r.broken).toEqual(r.fixed);
    expect(r.fixed).toMatchObject({ jumps: 1, falls: 0 });
  });
  it('fixed: mashing does not give a second jump in the air', () => {
    const cues = [0, 40, 80, 120].map((ms) => ({ at: 210 / 170 - 0.02 + ms / 1000, press: 'jump' }));
    expect(run('coyote-time', { seconds: 1.6, cues }).fixed.jumps).toBe(1);
  });
});

describe('early-jump', () => {
  it('broken: a press just before landing is lost and the hurdle gets hit', () => {
    expect(run('early-jump', { seconds: 2.6 }).broken).toMatchObject({ presses: 2, jumps: 1, crashes: 1 });
  });
  it('fixed: every press becomes a jump', () => {
    expect(run('early-jump', { seconds: 2.6 }).fixed).toMatchObject({ presses: 2, jumps: 2, crashes: 0 });
  });
  it('fixed: a press far too early is still ignored', () => {
    expect(run('early-jump', { seconds: 2, cues: [{ at: 1.17, press: 'jump' }, { at: 1.4, press: 'jump' }] }).fixed.jumps).toBe(1);
  });
});

describe('paper-wall', () => {
  const twenty = Array.from({ length: 20 }, (_, i) => ({ at: 0.1 + i, press: 'fire' }));
  it('broken: most fast bullets pass through the wall', () => {
    const f = run('paper-wall', { seconds: 21, cues: twenty, params: { speed: 2400 } }).broken;
    expect(f.shots).toBe(20);
    expect(f.through).toBeGreaterThanOrEqual(12);
  });
  it('broken: slow bullets do not, which is why it goes unnoticed', () => {
    expect(run('paper-wall', { seconds: 21, cues: twenty, params: { speed: 500 } }).broken.through).toBe(0);
  });
  it.each([500, 1200, 2400, 4200])('fixed: nothing gets through at %i px/s', (speed) => {
    expect(run('paper-wall', { seconds: 21, cues: twenty, params: { speed } }).fixed).toEqual({ shots: 20, through: 0 });
  });
});

describe('lazy-camera', () => {
  const lag = (side: 'broken' | 'fixed', fps: number) =>
    run('lazy-camera', { seconds: 4, params: { fps }, cues: [{ at: 0, hold: 'right', until: 9 }] })[side].now;
  it('broken: the camera trails more than eight times further at 15 fps than at 144', () => {
    expect(lag('broken', 15) / lag('broken', 144)).toBeGreaterThan(8);
  });
  it('fixed: the distance stays within a quarter', () => {
    const all = [15, 30, 60, 144].map((fps) => lag('fixed', fps));
    expect(Math.max(...all) / Math.min(...all)).toBeLessThan(1.25);
  });
  it('both sides feel the same at 60 fps, where the 0.1 was tuned', () => {
    expect(lag('broken', 60)).toBeCloseTo(lag('fixed', 60), 6);
  });
});

describe('frozen-forever', () => {
  const punches = (gap: number) => run('frozen-forever', { seconds: 5, cues: [{ at: 0.5, press: 'punch' }, { at: 0.5 + gap, press: 'punch' }] });
  it('broken: a second hit during the freeze stops time for good', () => {
    expect(punches(0.1).broken.frozenFor).toBeGreaterThan(4);
  });
  it('broken: hits that do not overlap are fine, which is why it goes unnoticed', () => {
    expect(punches(0.6).broken.frozenFor).toBe(0);
  });
  it('fixed: overlapping hits freeze for as long as the later one asks, then time runs', () => {
    const f = punches(0.1).fixed;
    expect(f.frozenFor).toBe(0);
    expect(f.longest).toBeGreaterThan(0.25);
    expect(f.longest).toBeLessThan(0.36);
  });
});

describe('slow-trigger', () => {
  const rate = (side: 'broken' | 'fixed', fps: number) =>
    run('slow-trigger', { seconds: 20, params: { fps }, cues: [{ at: 0, hold: 'fire', until: 99 }] })[side].perMinute;
  it('broken: 800 rounds a minute turns into about 450 at 15 fps', () => {
    expect(rate('broken', 15)).toBeGreaterThan(430);
    expect(rate('broken', 15)).toBeLessThan(470);
  });
  it('broken: it is already 10% slow at 60 fps', () => {
    expect(rate('broken', 60)).toBeGreaterThan(700);
    expect(rate('broken', 60)).toBeLessThan(730);
  });
  it.each([15, 30, 60, 144])('fixed: within 1%% of 800 at %i fps', (fps) => {
    expect(Math.abs(rate('fixed', fps) - 800)).toBeLessThan(8);
  });
  it('fixed: letting go does not save up shots', () => {
    const cues: Cue[] = [{ at: 0, hold: 'fire', until: 0.5 }, { at: 5, hold: 'fire', until: 5.05 }];
    const early = run('slow-trigger', { seconds: 4.9, params: { fps: 60 }, cues }).fixed.shots;
    const late = run('slow-trigger', { seconds: 5.05, params: { fps: 60 }, cues }).fixed.shots;
    expect(late - early).toBe(1);
  });
});

describe('corner-squeeze', () => {
  const trip = { seconds: 9, cues: [{ at: 0.1, tap: [210, 90] as [number, number] }] };
  it('broken: the guard walks into a gap between two crates and stays there', () => {
    const f = run('corner-squeeze', trip).broken;
    expect(f.arrivals).toBe(0);
    expect(f.stuckFor).toBeGreaterThan(5);
  });
  it('fixed: the guard arrives', () => {
    expect(run('corner-squeeze', trip).fixed).toEqual({ arrivals: 1, jams: 0, stuckFor: 0 });
  });
  it('fixed: every free tile can be reached without getting stuck', async () => {
    const { WALLS } = await import('./corner-squeeze');
    for (let y = 0; y < 11; y++) for (let x = 0; x < 20; x++) {
      if (WALLS[y][x] || (x === 1 && y === 1)) continue;
      const f = run('corner-squeeze', { seconds: 9, cues: [{ at: 0.02, tap: [x * 20 + 10, y * 20 + 10] }] }).fixed;
      expect(f, `tile ${x},${y}`).toEqual({ arrivals: 1, jams: 0, stuckFor: 0 });
    }
  });
});

describe('one-way-sight', () => {
  it('broken: somewhere on the map the monster sees you and you do not see it', () => {
    expect(run('one-way-sight', { seconds: 2 }).broken).toMatchObject({ ambushed: 1 });
  });
  it('fixed: sight is mutual for every pair of tiles, not only for this monster', async () => {
    const { WALLS } = await import('./one-way-sight');
    const { canSee } = await import('./one-way-sight/fixed');
    const free: [number, number][] = [];
    WALLS.forEach((row, y) => row.forEach((w, x) => { if (!w) free.push([x, y]); }));
    const unequal = free.flatMap((a) => free.filter((b) => canSee(WALLS, ...a, ...b) !== canSee(WALLS, ...b, ...a)));
    expect(unequal).toEqual([]);
  });
});

describe('stutter-step', () => {
  it('broken: the picture stands still, then jumps', () => {
    const f = run('stutter-step', { seconds: 1.2 }).broken;
    expect(f.least).toBe(0);
    expect(f.most).toBeGreaterThan(8);
  });
  it('fixed: every frame moves the same distance', () => {
    const f = run('stutter-step', { seconds: 1.2 }).fixed;
    expect(f.most - f.least).toBeLessThan(0.01);
  });
});

describe('loaded-deck', () => {
  /** Runs a shuffle once for every possible sequence of random picks, so there is no luck involved. */
  function everyRun(shuffle: (items: number[], random: () => number) => void, choices: number[]) {
    const seen = new Map<string, number>();
    const total = choices.reduce((a, b) => a * b, 1);
    for (let k = 0; k < total; k++) {
      let rest = k;
      let step = 0;
      const deck = [0, 1, 2, 3, 4, 5];
      shuffle(deck, () => {
        const n = choices[step++];
        const pick = rest % n;
        rest = Math.floor(rest / n);
        return (pick + 0.5) / n;
      });
      seen.set(deck.join(''), (seen.get(deck.join('')) ?? 0) + 1);
    }
    return [...seen.values()];
  }
  it('broken: 46,656 runs land on the 720 orders unevenly', async () => {
    const { shuffle } = await import('./loaded-deck/broken');
    const counts = everyRun(shuffle, [6, 6, 6, 6, 6, 6]);
    expect(counts.length).toBe(720);
    expect(Math.max(...counts) / Math.min(...counts)).toBeGreaterThan(3);
  });
  it('fixed: 720 runs give 720 different orders', async () => {
    const { shuffle } = await import('./loaded-deck/fixed');
    const counts = everyRun(shuffle, [6, 5, 4, 3, 2]);
    expect(counts.length).toBe(720);
    expect(Math.max(...counts)).toBe(1);
  });
});

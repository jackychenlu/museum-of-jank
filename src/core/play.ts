import type { Cue, Exhibit, Input, Params, Side } from './types';

const NONE: ReadonlySet<string> = new Set();
export const NO_INPUT: Input = { held: NONE, pressed: NONE, tap: null };

/** What a cue list says happened in the time span (from, to]. */
export function inputAt(cues: Cue[], from: number, to: number): Input {
  const held = new Set<string>();
  const pressed = new Set<string>();
  let tap: Input['tap'] = null;
  for (const c of cues) {
    const starts = c.at > from && c.at <= to;
    if ('press' in c && starts) pressed.add(c.press);
    if ('hold' in c && to >= c.at && to < c.until) held.add(c.hold);
    if ('tap' in c && starts) tap = { x: c.tap[0], y: c.tap[1] };
  }
  return { held, pressed, tap };
}

export function defaults(ex: Exhibit): Params {
  return Object.fromEntries(ex.choices.map((c) => [c.id, c.start]));
}

/** Runs the broken and the fixed side in lockstep on a virtual clock. */
export class Pair {
  broken: Side;
  fixed: Side;
  time = 0;
  private owed = 0;

  constructor(readonly ex: Exhibit, readonly params: Params) {
    this.broken = ex.make('broken', params);
    this.fixed = ex.make('fixed', params);
  }

  get fps() { return this.params.fps ?? 60; }

  frame(input: Input) {
    const dt = 1 / this.fps;
    this.time += dt;
    this.broken.frame(dt, input);
    this.fixed.frame(dt, input);
  }

  /** Turns real time into however many whole frames the chosen frame rate calls for. */
  advance(seconds: number, next: (from: number, to: number) => Input) {
    this.owed += seconds;
    const dt = 1 / this.fps;
    while (this.owed >= dt) {
      this.owed -= dt;
      this.frame(next(this.time, this.time + dt));
    }
  }
}

/** Plays a cue list to the end without a screen. Used by the tests and for still pictures. */
export function rehearse(ex: Exhibit, opts: { params?: Params; cues?: Cue[]; seconds?: number } = {}): Pair {
  const pair = new Pair(ex, { ...defaults(ex), ...opts.params });
  const cues = opts.cues ?? ex.demo.cues;
  const frames = Math.round((opts.seconds ?? ex.demo.seconds) * pair.fps);
  for (let i = 0; i < frames; i++) pair.frame(inputAt(cues, pair.time, pair.time + 1 / pair.fps));
  return pair;
}

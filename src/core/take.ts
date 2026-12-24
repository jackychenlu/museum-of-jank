import { NO_INPUT, Pair, inputAt } from './play';
import type { Cue, Exhibit, Input, Params } from './types';

/**
 * One run of an exhibit, with every frame of input kept. The scenes give the same result every time,
 * so any moment can be shown again by playing the inputs from the start up to that frame.
 */
export class Take {
  pair: Pair;
  /** The frame on show. */
  at = 0;
  /** Frames where something went wrong on the broken side. */
  slips: number[] = [];
  private inputs: Input[] = [];
  private wrongs = 0;
  private wasBad = false;

  constructor(readonly ex: Exhibit, readonly params: Params) {
    this.pair = new Pair(ex, params);
  }

  /** Frames played so far, including the ones after the frame on show. */
  get length() { return this.inputs.length; }
  /** False while an older frame is on show. */
  get live() { return this.at === this.inputs.length; }

  /** Plays a new frame at the end. */
  record(input: Input) {
    // Most frames have no input at all, and a long run should not keep thousands of empty sets.
    this.inputs.push(input.held.size || input.pressed.size || input.tap ? input : NO_INPUT);
    this.pair.frame(input);
    this.at++;
    this.look();
  }

  /** Plays the next frame again, exactly as it went. */
  again() {
    if (!this.live) this.pair.frame(this.inputs[this.at++]);
  }

  seek(frame: number) {
    const to = Math.min(this.length, Math.max(0, Math.round(frame)));
    if (to < this.at) { this.pair = new Pair(this.ex, this.params); this.at = 0; }
    while (this.at < to) this.again();
  }

  /** Forgets everything after the frame on show, so that play can go on from here. */
  cut() {
    if (this.live) return;
    const { at } = this;
    const inputs = this.inputs.slice(0, at);
    this.inputs = [];
    this.slips = [];
    this.wrongs = 0;
    this.wasBad = false;
    this.pair = new Pair(this.ex, this.params);
    this.at = 0;
    for (const input of inputs) this.record(input);
  }

  /** The last slip before the frame on show, or else the last one there is. */
  slipBefore(frame: number): number | undefined {
    return this.slips.filter((s) => s < frame).at(-1) ?? this.slips.at(-1);
  }

  private look() {
    const facts = this.pair.broken.facts();
    const { bad } = this.ex.verdict(facts, this.params);
    const wrongs = this.ex.wrongs?.(facts) ?? 0;
    if (this.ex.wrongs ? wrongs > this.wrongs : bad && !this.wasBad) this.slips.push(this.at);
    this.wrongs = wrongs;
    this.wasBad = bad;
  }
}

/** Plays a cue list up to a moment, as a run that can be looked through. */
export function filmed(ex: Exhibit, params: Params, cues: Cue[], seconds: number): Take {
  const take = new Take(ex, params);
  const frames = Math.round(seconds * take.pair.fps);
  for (let i = 0; i < frames; i++) take.record(inputAt(cues, take.pair.time, take.pair.time + 1 / take.pair.fps));
  return take;
}

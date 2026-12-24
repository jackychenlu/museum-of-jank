import { defaults, inputAt } from '../core/play';
import { Take, filmed } from '../core/take';
import { H, W, type Exhibit, type Input, type Params } from '../core/types';
import { t } from './words';

const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Two canvases and the clock that keeps them in step. */
export class Stage {
  params: Params;
  take: Take;
  demo = true;
  paused = false;
  speed = 1;
  visible = false;
  onChange = () => {};
  /** Called after every drawing, for the timeline. */
  onDraw = () => {};
  /** A still picture from the demo, for visitors who asked for less motion. */
  private poster = false;
  private owed = 0;
  private held = new Set<string>();
  private pressed = new Set<string>();
  private tap: Input['tap'] = null;
  private painters: [CanvasRenderingContext2D, 'broken' | 'fixed', HTMLElement | null][] = [];

  constructor(readonly ex: Exhibit, readonly root: HTMLElement) {
    this.params = defaults(ex);
    for (const kind of ['broken', 'fixed'] as const) {
      const canvas = root.querySelector<HTMLCanvasElement>(`canvas[data-side=${kind}]`)!;
      this.painters.push([canvas.getContext('2d')!, kind, root.querySelector(`[data-verdict=${kind}]`)]);
    }
    this.take = new Take(ex, this.params);
    this.playDemo();
  }

  playDemo() {
    this.demo = true;
    this.paused = this.poster = still();
    this.owed = 0;
    // With reduced motion we show the telling moment as a still picture instead.
    this.take = this.poster ? filmed(this.ex, this.params, this.ex.demo.cues, this.ex.demo.poster) : new Take(this.ex, this.params);
    this.onChange();
    this.draw();
  }

  /** Clears both scenes and hands them to the visitor. */
  takeOver() {
    this.demo = this.paused = this.poster = false;
    this.owed = 0;
    this.take = new Take(this.ex, this.params);
    this.onChange();
  }

  set(id: string, value: number) {
    this.params = { ...this.params, [id]: value };
    if (this.demo) this.playDemo();
    else this.takeOver();
  }

  /** Before any input: a stopped run goes on from the frame on show, a running demo starts over. */
  private handOver() {
    if (!this.poster && (this.paused || !this.take.live)) {
      this.take.cut();
      this.demo = this.paused = false;
      this.owed = 0;
      this.onChange();
    } else if (this.demo) this.takeOver();
  }

  press(id: string) {
    this.handOver();
    this.pressed.add(id);
    this.held.add(id);
  }
  release(id: string) { this.held.delete(id); }
  releaseAll() { this.held.clear(); }
  touch(x: number, y: number) {
    this.handOver();
    this.tap = { x, y };
  }

  // ---- Looking back ----

  /** Stops, or plays on from the frame on show. */
  toggle() {
    this.paused = !this.paused;
    this.poster = false;
    this.owed = 0;
    this.onChange();
  }

  /** Stops at a frame of this run. */
  show(frame: number) {
    this.paused = true;
    this.poster = false;
    this.take.seek(frame);
    this.onChange();
    this.draw();
  }

  /** One frame back or on. At the end of a run, on means the next new frame. */
  step(by: 1 | -1) {
    if (by === 1 && this.take.live) this.record();
    this.show(this.take.at + (by === 1 && this.take.live ? 0 : by));
  }

  /** The last time it went wrong, then the one before that. */
  showSlip() {
    const slip = this.take.slipBefore(this.paused ? this.take.at : Infinity);
    if (slip !== undefined) this.show(slip);
  }

  private record() {
    const { take } = this;
    const { time, fps } = take.pair;
    if (this.demo) { take.record(inputAt(this.ex.demo.cues, time, time + 1 / fps)); return; }
    take.record({ held: new Set([...this.held, ...this.pressed]), pressed: this.pressed, tap: this.tap });
    this.pressed = new Set();
    this.tap = null;
  }

  /** Turns real time into however many whole frames the chosen frame rate calls for. */
  update(seconds: number) {
    if (this.paused) return;
    const dt = 1 / this.take.pair.fps;
    this.owed += Math.min(seconds, 0.1) * this.speed;
    while (this.owed >= dt) {
      this.owed -= dt;
      if (this.take.live) { this.record(); continue; }
      this.take.again();
      if (!this.take.live) continue;
      // The replay has caught up. A demo goes on, but nobody is steering the visitor's own run.
      if (!this.demo) this.paused = true;
      this.onChange();
      if (this.paused) return;
    }
    if (this.demo && this.take.pair.time > this.ex.demo.seconds) this.take = new Take(this.ex, this.params);
  }

  draw() {
    for (const [g, kind, out] of this.painters) {
      const c = g.canvas;
      const wide = Math.round(c.clientWidth * Math.min(devicePixelRatio || 1, 2)) || W;
      if (c.width !== wide) { c.width = wide; c.height = Math.round((wide * H) / W); }
      const s = c.width / W;
      g.setTransform(s, 0, 0, s, 0, 0);
      const side = this.take.pair[kind];
      side.draw(g);
      if (!out) continue;
      const v = this.ex.verdict(side.facts(), this.params);
      const text = t(v.text);
      if (out.textContent !== text) out.textContent = text;
      out.classList.toggle('bad', v.bad);
    }
    this.onDraw();
  }
}

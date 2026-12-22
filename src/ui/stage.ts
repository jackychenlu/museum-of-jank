import { Pair, defaults, inputAt, rehearse } from '../core/play';
import { H, W, type Exhibit, type Input, type Params } from '../core/types';
import { t } from './words';

const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Two canvases and the clock that keeps them in step. */
export class Stage {
  params: Params;
  pair: Pair;
  demo = true;
  paused = false;
  speed = 1;
  visible = false;
  onChange = () => {};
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
    this.pair = new Pair(ex, this.params);
    this.playDemo();
  }

  playDemo() {
    this.demo = true;
    this.paused = still();
    // With reduced motion we show the telling moment as a still picture instead.
    this.pair = this.paused ? rehearse(this.ex, { params: this.params, seconds: this.ex.demo.poster }) : new Pair(this.ex, this.params);
    this.onChange();
    this.draw();
  }

  /** Clears both scenes and hands them to the visitor. */
  takeOver() {
    this.demo = false;
    this.paused = false;
    this.pair = new Pair(this.ex, this.params);
    this.onChange();
  }

  set(id: string, value: number) {
    this.params = { ...this.params, [id]: value };
    if (this.demo) this.playDemo();
    else this.takeOver();
  }

  press(id: string) {
    if (this.demo) this.takeOver();
    this.pressed.add(id);
    this.held.add(id);
  }
  release(id: string) { this.held.delete(id); }
  releaseAll() { this.held.clear(); }
  touch(x: number, y: number) {
    if (this.demo) this.takeOver();
    this.tap = { x, y };
  }

  update(seconds: number) {
    if (this.paused) return;
    this.pair.advance(Math.min(seconds, 0.1) * this.speed, (from, to) => {
      if (this.demo) return inputAt(this.ex.demo.cues, from, to);
      const input: Input = { held: new Set([...this.held, ...this.pressed]), pressed: this.pressed, tap: this.tap };
      this.pressed = new Set();
      this.tap = null;
      return input;
    });
    if (this.demo && this.pair.time > this.ex.demo.seconds) this.pair = new Pair(this.ex, this.params);
  }

  draw() {
    for (const [g, kind, out] of this.painters) {
      const c = g.canvas;
      const wide = Math.round(c.clientWidth * Math.min(devicePixelRatio || 1, 2)) || W;
      if (c.width !== wide) { c.width = wide; c.height = Math.round((wide * H) / W); }
      const s = c.width / W;
      g.setTransform(s, 0, 0, s, 0, 0);
      const side = this.pair[kind];
      side.draw(g);
      if (!out) continue;
      const v = this.ex.verdict(side.facts(), this.params);
      const text = t(v.text);
      if (out.textContent !== text) out.textContent = text;
      out.classList.toggle('bad', v.bad);
    }
  }
}

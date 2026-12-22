import type { Exhibit, Input, Params, Side } from '../../core/types';
import { H, W } from '../../core/types';
import { C, box, disc, guard, indoors, line } from '../../core/paint';
import { FixedStep as BrokenStep } from './broken';
import { FixedStep } from './fixed';
import broken from './broken.ts?raw';
import ts from './fixed.ts?raw';
import cs from './Fixed.cs?raw';
import gd from './fixed.gd?raw';

const FLOOR = 150;
const EDGE = 34;

class Scene implements Side {
  clock: BrokenStep | FixedStep;
  now = 70;
  before = 70;
  v = 170;
  shown = 70;
  trail: number[] = [];
  moves: number[] = [];
  constructor(private isFixed: boolean, hz: number) { this.clock = isFixed ? new FixedStep(1 / hz) : new BrokenStep(1 / hz); }

  frame(dt: number, input: Input) {
    const push = (input.held.has('right') ? 1 : 0) - (input.held.has('left') ? 1 : 0);
    const steps = this.clock.advance(dt);
    for (let i = 0; i < steps; i++) {
      this.before = this.now;
      this.v = Math.max(-320, Math.min(320, this.v + push * 500 * this.clock.step));
      this.now += this.v * this.clock.step;
      if (this.now > W - EDGE && this.v > 0) this.v = -this.v;
      if (this.now < EDGE && this.v < 0) this.v = -this.v;
    }
    const last = this.shown;
    this.shown = 'alpha' in this.clock ? this.before + (this.now - this.before) * this.clock.alpha : this.now;
    this.trail.push(this.shown);
    if (this.trail.length > 48) this.trail.shift();
    this.moves.push(Math.abs(this.shown - last));
    if (this.moves.length > 30) this.moves.shift();
  }

  facts() {
    const recent = this.moves.slice(-30);
    return { least: Math.min(...recent), most: Math.max(...recent) };
  }

  draw(g: CanvasRenderingContext2D) {
    indoors(g, FLOOR);
    const color = this.isFixed ? C.teal : C.red;
    // One tick for every frame that reached the screen.
    box(g, 0, FLOOR + 20, W, 34, 0, C.ink);
    this.trail.forEach((x, i) => {
      g.globalAlpha = 0.25 + 0.75 * (i / this.trail.length);
      line(g, [[x, FLOOR + 27], [x, FLOOR + 47]], color === C.red ? '#ff7a66' : '#5fd3c8', 2);
    });
    g.globalAlpha = 1;
    const face = this.v < 0 ? -1 : 1;
    const x = this.shown;
    guard(g, x, FLOOR - 13, { face, scale: 1.5 });
    box(g, x - 25, FLOOR - 13, 50, 5, 2.5, C.sun);
    disc(g, x - 16, FLOOR - 4, 4.5, C.ink);
    disc(g, x + 16, FLOOR - 4, 4.5, C.ink);
    box(g, 0, H - 14, W, 14, 0, C.plum);
  }
}

export const stutterStep: Exhibit = {
  id: 'stutter-step',
  title: { en: 'The stutter at a perfect 60 fps', zh: '滿幀還是抖的角色' },
  symptom: { en: '“It says 60 fps but it still looks choppy.”', zh: '「明明顯示 60 fps，看起來還是一頓一頓的。」' },
  tryIt: {
    en: 'Push left or right and watch the ticks below. Each tick is one frame on screen. Even spacing looks smooth.',
    zh: '往左或往右推，看下面的刻度。每一條是畫面上的一幀，間距平均才會順。',
  },
  why: {
    en: 'Physics ticks at its own fixed rate, the screen at another. With 20 physics steps and 60 frames a second, two frames out of three show the same position and the third one jumps. The frame counter still says 60.',
    zh: '物理有自己的固定頻率，畫面是另一個。物理每秒 20 步、畫面 60 幀時，三幀裡有兩幀停在原地，第三幀一次跳過去。幀率計數器照樣顯示 60。',
  },
  fix: {
    en: 'Keep the previous physics state as well. Draw somewhere between the two, based on the time left over after the last step.',
    zh: '把上一步的物理狀態也留著。依照這一步剩下的時間，把角色畫在兩個狀態中間。',
  },
  slips: {
    en: 'At 50 physics steps and 60 frames it is only a slight shiver. People report it as “feels off”.',
    zh: '物理 50 步配 60 幀時只會輕微抖動，玩家通常只會說「感覺怪怪的」。',
  },
  cost: {
    en: 'The picture runs up to one physics step behind. After a teleport, set previous to current, or the character smears across the level.',
    zh: '畫面最多會慢一個物理步。瞬間移動之後，要把上一個狀態設成目前狀態，不然角色會從原地滑過去。',
  },
  buttons: [
    { id: 'left', label: { en: 'Push left', zh: '往左推' }, keys: ['ArrowLeft', 'KeyA'] },
    { id: 'right', label: { en: 'Push right', zh: '往右推' }, keys: ['ArrowRight', 'KeyD'] },
  ],
  choices: [{ id: 'hz', label: { en: 'Physics rate', zh: '物理頻率' }, options: [10, 20, 50], unit: 'Hz', start: 20 }],
  demo: { seconds: 6, poster: 1.4, cues: [] },
  make: (kind, p: Params) => new Scene(kind === 'fixed', p.hz),
  verdict: (f) => {
    const a = f.least.toFixed(1);
    const b = f.most.toFixed(1);
    return {
      text: { en: `Moves ${a} to ${b} px per frame`, zh: `每幀移動 ${a} 到 ${b} px` },
      bad: f.most - f.least > 1.2,
    };
  },
  code: { broken, ts, cs, gd },
};

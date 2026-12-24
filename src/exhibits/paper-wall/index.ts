import type { Exhibit, Input, Params, Side } from '../../core/types';
import { Bits, C, box, disc, guard, indoors, line, shape } from '../../core/paint';
import { hitsWall } from './broken';
import { sweep } from './fixed';
import broken from './broken.ts?raw';
import ts from './fixed.ts?raw';
import cs from './Fixed.cs?raw';
import gd from './fixed.gd?raw';

const WALL = { left: 232, top: 56, right: 242, bottom: 176 };
const MUZZLE = 78;
const AIM = 142; // height of the shot
const VASE = 322;

class Scene implements Side {
  shot: { x: number; dots: number[]; done: boolean; stuck: number | null } | null = null;
  marks: number[] = [];
  bits = new Bits();
  shots = 0; through = 0;
  vaseGone = 0;
  kick = 0;
  constructor(private isFixed: boolean, private speed: number) {}

  frame(dt: number, input: Input) {
    this.bits.step(dt);
    this.vaseGone = Math.max(0, this.vaseGone - dt);
    this.kick = Math.max(0, this.kick - dt * 6);
    if (input.pressed.has('fire') && (!this.shot || this.shot.done)) {
      // Bullets never leave at exactly the same point in a real game either.
      const jitter = (this.shots * 0.382) % 1;
      const x = MUZZLE - jitter * this.speed * dt * 0.9;
      this.shot = { x, dots: [x], done: false, stuck: null };
      this.shots++;
      this.kick = 1;
      return;
    }
    const s = this.shot;
    if (!s || s.done) return;
    const next = s.x + this.speed * dt;
    const hit = this.isFixed
      ? sweep(s.x, AIM, next, AIM, WALL)
      : hitsWall(next, AIM, WALL) ? 1 : -1;
    const wasBefore = s.x < WALL.left;
    s.x = hit >= 0 ? s.x + (next - s.x) * hit : next;
    s.dots.push(s.x);
    if (hit >= 0) {
      s.done = true; s.stuck = s.x;
      this.marks = [...this.marks, ((this.shots * 7) % 9) - 4].slice(-8);
      this.bits.burst(WALL.left, AIM, 9, [C.sand, C.paper], 90);
    } else if (wasBefore && s.x > WALL.right) this.through++;
    if (!s.done && s.x >= VASE - 12) {
      s.done = true;
      if (!this.vaseGone) this.bits.burst(VASE, 128, 22, [C.teal, C.paper, C.sun], 190);
      this.vaseGone = 0.9;
    }
  }

  facts() { return { shots: this.shots, through: this.through }; }

  draw(g: CanvasRenderingContext2D) {
    indoors(g);
    // Pedestal and the priceless vase.
    box(g, VASE - 20, 152, 40, 24, 2, C.cream);
    box(g, VASE - 25, 147, 50, 7, 2, C.paper);
    if (!this.vaseGone) {
      shape(g, [[VASE - 7, 104], [VASE + 7, 104], [VASE + 5, 112], [VASE + 15, 126], [VASE + 8, 147], [VASE - 8, 147], [VASE - 15, 126], [VASE - 5, 112]], C.teal);
      shape(g, [[VASE - 14, 122], [VASE + 14, 122], [VASE + 14, 131], [VASE - 14, 131]], C.sun);
      box(g, VASE - 9, 101, 18, 5, 2, '#08605c');
    }
    // The wall.
    box(g, WALL.left, WALL.top, WALL.right - WALL.left, WALL.bottom - WALL.top, 0, C.ink);
    box(g, WALL.left - 5, WALL.top - 6, 20, 8, 2, C.ink);
    this.marks.forEach((m) => disc(g, WALL.left, AIM + m * 1.4, 2.5, C.sand));
    // Where the bullet really was, frame by frame.
    if (this.shot) {
      const color = this.isFixed ? C.teal : C.red;
      const d = this.shot.dots;
      if (this.isFixed) line(g, d.map((x): [number, number] => [x, AIM]), color, 3);
      else line(g, [[d[0], AIM], [d[d.length - 1], AIM]], color, 1.5, [1, 5]);
      d.forEach((x) => disc(g, x, AIM, 4.5, color));
      disc(g, d[d.length - 1], AIM, 7, C.ink);
    }
    this.bits.draw(g);
    guard(g, 40 - this.kick * 5, 176, { scale: 1.4 });
    box(g, 48 - this.kick * 9, AIM - 6, 30, 12, 3, C.ink);
    box(g, 50 - this.kick * 9, AIM + 4, 9, 11, 2, C.ink);
  }
}

export const paperWall: Exhibit = {
  id: 'paper-wall',
  title: { en: 'The wall made of paper', zh: '紙糊的牆' },
  symptom: { en: '“Sometimes bullets just go through walls.”', zh: '「子彈有時候會直接穿牆。」' },
  tryIt: {
    en: 'Keep firing. Each dot is one frame. Slow bullets are safe, fast ones step right over the wall.',
    zh: '一直開槍。每個點是一幀的位置。慢的子彈沒事，快的會直接跨過牆。',
  },
  why: {
    en: 'The bullet does not fly, it teleports a little every frame. At 2,400 px per second it moves 40 px at a time and the wall is 10 px thick. The game asks “inside the wall?” only at the dots, so most shots are never inside.',
    zh: '子彈不是在飛，是每一幀瞬移一小段。每秒 2,400 px 時一次跳 40 px，牆只有 10 px 厚。遊戲只在那些點上問「在牆裡嗎」，大多數時候答案都是不在。',
  },
  fix: {
    en: 'Check the line from the old position to the new one. If it crosses the wall, stop at the crossing.',
    zh: '檢查舊位置到新位置的整條線。只要穿過牆，就停在交點上。',
  },
  slips: {
    en: 'It depends on where the bullet starts, so it works most of the time and never twice the same way.',
    zh: '會不會穿過，要看子彈從哪裡出發。所以大多時候正常，回報了又重現不出來。',
  },
  cost: {
    en: 'More maths per bullet than a point check. Use it for things that move further than the thinnest wall in one step.',
    zh: '每顆子彈的計算比只查一個點多。一步的距離會超過最薄的牆，才需要用。',
  },
  buttons: [{ id: 'fire', main: true, label: { en: 'Fire', zh: '開槍' }, keys: ['Space', 'KeyF'] }],
  choices: [{ id: 'speed', label: { en: 'Bullet speed', zh: '子彈速度' }, options: [500, 1200, 2400, 4200], unit: 'px/s', start: 2400 }],
  demo: {
    seconds: 6, poster: 1.84,
    cues: [0.4, 1, 1.6, 2.2, 2.8, 3.4, 4, 4.6, 5.2].map((at) => ({ at, press: 'fire' })),
  },
  make: (kind, p: Params) => new Scene(kind === 'fixed', p.speed),
  verdict: (f) => ({
    text: { en: `${f.through} of ${f.shots} shots got through`, zh: `${f.shots} 發有 ${f.through} 發穿牆` },
    bad: f.through > 0,
  }),
  wrongs: (f) => f.through,
  code: { broken, ts, cs, gd },
};

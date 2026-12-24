import type { Exhibit, Input, Side } from '../../core/types';
import { H, W } from '../../core/types';
import { Bits, C, box, guard, outdoors, tag } from '../../core/paint';
import { shouldJump } from './broken';
import { JumpBuffer } from './fixed';
import broken from './broken.ts?raw';
import ts from './fixed.ts?raw';
import cs from './Fixed.cs?raw';
import gd from './fixed.gd?raw';

const SPEED = 170;
const LAP = 476;
const HURDLES = [250, 374]; // the second one comes right after you land
const FLOOR = 176;
const GRAVITY = 1000;
const JUMP = 330;
const HERO_X = 120;

class Scene implements Side {
  x = 0;
  y = 0;
  vy = 0;
  onFloor = true;
  time = 0;
  buffer = new JumpBuffer(0.12);
  bits = new Bits();
  toppled = new Map<number, number>();
  ouch = 0;
  squash = 0;
  waiting: number[] = []; // presses made in the air, not answered yet
  note: { text: string; good: boolean; age: number } | null = null;
  presses = 0; jumps = 0; eaten = 0; crashes = 0;
  constructor(private isFixed: boolean) {}

  frame(dt: number, input: Input) {
    this.time += dt;
    this.x += SPEED * dt;
    this.bits.step(dt, SPEED * dt);
    this.ouch = Math.max(0, this.ouch - dt);
    this.squash = Math.max(0, this.squash - dt * 5);
    if (this.note && (this.note.age += dt) > 1.1) this.note = null;

    const pressed = input.pressed.has('jump');
    if (pressed) this.presses++;
    const goes = this.isFixed ? this.buffer.update(this.onFloor, pressed, dt) : shouldJump(this.onFloor, pressed);

    if (pressed && !goes) this.waiting.push(this.time);
    if (goes) {
      const early = this.waiting.length ? (this.time - this.waiting[this.waiting.length - 1]) * 1000 : 0;
      if (early > 0) this.note = { text: `-${Math.round(early)} ms`, good: true, age: 0 };
      this.waiting = [];
      this.vy = -JUMP; this.onFloor = false; this.jumps++; this.squash = -0.8;
      this.bits.burst(HERO_X, FLOOR, 6, [C.paper, C.sand], 70);
    }
    if (!this.onFloor) {
      this.vy += GRAVITY * dt;
      this.y += this.vy * dt;
      if (this.y >= 0) {
        this.y = 0; this.vy = 0; this.onFloor = true; this.squash = 1;
        this.bits.burst(HERO_X, FLOOR, 5, [C.paper, C.sand], 60);
        const last = this.waiting[this.waiting.length - 1];
        if (!this.isFixed && last !== undefined) this.note = { text: `-${Math.round((this.time + dt - last) * 1000)} ms`, good: false, age: 0 };
      }
    }
    const lost = this.waiting.filter((t) => this.time - t > 0.2);
    this.eaten += lost.length;
    this.waiting = this.waiting.filter((t) => this.time - t <= 0.2);

    for (const [i, h] of this.hurdlesNear()) {
      if (!this.toppled.has(i) && Math.abs(h - this.x) < 13 && this.y > -26) {
        this.toppled.set(i, 0);
        this.crashes++;
        this.ouch = 0.5;
        this.bits.burst(HERO_X + 10, FLOOR - 18, 12, [C.wood, C.sand], 150);
      }
    }
    for (const [i, a] of this.toppled) this.toppled.set(i, Math.min(1, a + dt * 6));
  }

  *hurdlesNear(): Iterable<[number, number]> {
    const lap = Math.floor((this.x - HERO_X) / LAP);
    for (let k = lap; k <= lap + 2; k++) for (let j = 0; j < 2; j++) if (k >= 0) yield [k * 2 + j, k * LAP + HURDLES[j]];
  }

  facts() { return { presses: this.presses, jumps: this.jumps, eaten: this.eaten, crashes: this.crashes }; }

  draw(g: CanvasRenderingContext2D) {
    outdoors(g, this.x);
    const left = this.x - HERO_X;
    box(g, 0, FLOOR, W, H - FLOOR, 0, C.plum);
    box(g, 0, FLOOR, W, 7, 0, C.sand);
    for (let i = Math.floor(left / 44); i * 44 < left + W; i++) box(g, i * 44 - left, FLOOR + 18 + (i & 1) * 10, 22, 7, 3, '#6d4a7e');
    for (const [i, h] of this.hurdlesNear()) {
      const fallen = this.toppled.get(i) ?? 0;
      g.save();
      g.translate(h - left + 7, FLOOR);
      g.rotate(fallen * 1.45);
      box(g, -16, -27, 5, 27, 1, C.wood);
      box(g, -2, -27, 5, 27, 1, C.wood);
      box(g, -19, -30, 25, 9, 2, C.paper);
      box(g, -13, -30, 6, 9, 0, C.red);
      box(g, -1, -30, 6, 9, 0, C.red);
      g.restore();
    }
    this.bits.draw(g);
    guard(g, HERO_X, FLOOR + this.y, {
      walk: this.onFloor ? this.x : 0, air: !this.onFloor, scale: 1.25, tall: 1 - this.squash * 0.22, mood: this.ouch ? 'ouch' : 'ok',
    });
    if (this.note) tag(g, this.note.text, HERO_X, 62, this.note.good ? C.teal : C.red);
  }
}

export const earlyJump: Exhibit = {
  id: 'early-jump',
  title: { en: 'The jump that came too early', zh: '太早按的跳' },
  symptom: { en: '“The jump button only works half the time.”', zh: '「跳躍鍵有一半的時候沒反應。」' },
  tryIt: {
    en: 'Clear the first hurdle, then press jump again just before you land.',
    zh: '跳過第一個欄架，然後在落地前一瞬間再按一次跳。',
  },
  why: {
    en: 'The press lasts one frame. If the feet are still a hair above the ground in that frame, the game says no and forgets it. A moment later the player lands, stands there and hits the hurdle.',
    zh: '按下去只算一幀。那一幀腳還差一點沒碰地，遊戲就說不行，然後忘掉。下一刻角色落地，站著不動，直接撞上去。',
  },
  fix: {
    en: 'Remember the press for about 0.12 seconds and use it on the first step where a jump is allowed. Clear it when it is used, so one press never gives two jumps.',
    zh: '把這次按鍵記住大約 0.12 秒，一到可以跳的那一步就用掉。用完要清除，按一次才不會跳兩次。',
  },
  slips: {
    en: 'It only shows when jumps come back to back. A flat test level never asks for that.',
    zh: '要連續跳才會發生。平坦的測試關卡根本遇不到。',
  },
  cost: {
    en: 'Too long a window makes the character jump when nobody wants it any more. Clear it on death, on a cutscene and when a menu opens.',
    zh: '時間設太長，角色會在玩家已經不想跳的時候跳起來。死亡、過場、開選單時都要清掉。',
  },
  buttons: [{ id: 'jump', main: true, label: { en: 'Jump', zh: '跳' }, keys: ['Space', 'ArrowUp', 'KeyW'] }],
  choices: [],
  demo: {
    seconds: 6.6, poster: 2.18,
    cues: [{ at: 1.17, press: 'jump' }, { at: 1.76, press: 'jump' }, { at: 3.97, press: 'jump' }, { at: 4.56, press: 'jump' }],
  },
  make: (kind) => new Scene(kind === 'fixed'),
  verdict: (f) => ({
    text: { en: `${f.presses} presses, ${f.jumps} jumps, ${f.crashes} crashes`, zh: `按 ${f.presses} 次，跳 ${f.jumps} 次，撞 ${f.crashes} 次` },
    bad: f.crashes > 0,
  }),
  wrongs: (f) => f.crashes,
  code: { broken, ts, cs, gd },
};

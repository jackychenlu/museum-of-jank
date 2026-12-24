import type { Exhibit, Input, Side } from '../../core/types';
import { H, W } from '../../core/types';
import { Bits, C, box, disc, guard, line, outdoors, shape, tag } from '../../core/paint';
import { shouldJump } from './broken';
import { CoyoteJump } from './fixed';
import broken from './broken.ts?raw';
import ts from './fixed.ts?raw';
import cs from './Fixed.cs?raw';
import gd from './fixed.gd?raw';

const SPEED = 170;
const LAP = 340;
const LEDGE = 270; // the first 270 px of every lap is ground, the rest is a gap
const FLOOR = 160;
const GRAVITY = 1000;
const JUMP = 330;
const GRACE = 0.12;
const HERO_X = 130;

class Scene implements Side {
  x = 60;
  y = 0; // height below the floor line; negative is up
  vy = 0;
  onFloor = true;
  lost = false;
  coyote = new CoyoteJump(GRACE);
  bits = new Bits();
  leftLedgeAt = 0;
  time = 0;
  squash = 0;
  flag: { x: number; late: number; worked: boolean } | null = null;
  jumps = 0; falls = 0; ignored = 0;
  constructor(private isFixed: boolean) {}

  overGround(x: number) { return ((x % LAP) + LAP) % LAP < LEDGE; }

  frame(dt: number, input: Input) {
    this.time += dt;
    this.x += SPEED * dt;
    this.bits.step(dt, SPEED * dt);
    this.squash = Math.max(0, this.squash - dt * 5);

    if (this.lost) {
      if (this.y > 170 && this.x % LAP > 90 && this.x % LAP < 130) { this.lost = false; this.y = -130; this.vy = 0; }
      else { this.vy += GRAVITY * dt; this.y = Math.min(400, this.y + this.vy * dt); return; }
    }

    if (this.onFloor && !this.overGround(this.x)) { this.onFloor = false; this.leftLedgeAt = this.time - dt; }

    const pressed = input.pressed.has('jump');
    const goes = this.isFixed ? this.coyote.update(this.onFloor, pressed, dt) : shouldJump(this.onFloor, pressed);
    if (pressed && this.vy >= 0 && (goes || !this.overGround(this.x))) {
      const late = this.onFloor ? 0 : (this.time - this.leftLedgeAt) * 1000;
      this.flag = { x: this.x, late, worked: goes };
      if (!goes) this.ignored++;
    }
    if (goes) {
      this.vy = -JUMP; this.onFloor = false; this.jumps++; this.squash = -0.8;
      this.bits.burst(HERO_X, FLOOR + this.y, 6, [C.paper, C.sand], 70);
    }
    if (!this.onFloor) {
      const before = this.y;
      this.vy += GRAVITY * dt;
      this.y += this.vy * dt;
      if (before <= 0.001 && this.y >= 0 && this.vy > 0 && this.overGround(this.x)) {
        this.y = 0; this.vy = 0; this.onFloor = true; this.squash = 1;
        this.bits.burst(HERO_X, FLOOR, 5, [C.paper, C.sand], 60);
      } else if (this.y > 46) { this.lost = true; this.falls++; }
    }
  }

  facts() { return { jumps: this.jumps, falls: this.falls, ignored: this.ignored }; }

  draw(g: CanvasRenderingContext2D) {
    outdoors(g, this.x);
    const left = this.x - HERO_X;
    const fallen = this.y > 0;
    const drawGuard = () => guard(g, HERO_X, FLOOR + this.y, {
      walk: this.onFloor ? this.x : 0, air: !this.onFloor, scale: 1.25,
      tall: 1 - this.squash * 0.22, mood: this.lost ? 'dizzy' : 'ok',
    });
    if (fallen) drawGuard();
    for (let i = Math.floor(left / LAP) - 1; i * LAP < left + W; i++) {
      const sx = i * LAP - left;
      box(g, sx, FLOOR, LEDGE, H, 0, C.plum);
      box(g, sx, FLOOR, LEDGE, 7, 0, C.sand);
      for (let k = 0; k < 6; k++) box(g, sx + 14 + k * 44, FLOOR + 20 + (k % 2) * 16, 22, 8, 3, '#6d4a7e');
      // The grace window, drawn at its true width.
      const zone = GRACE * SPEED;
      g.globalAlpha = 0.85;
      shape(g, [[sx + LEDGE, FLOOR], [sx + LEDGE + zone, FLOOR], [sx + LEDGE + zone, FLOOR + 5], [sx + LEDGE, FLOOR + 5]], C.sun);
      g.globalAlpha = 1;
    }
    this.bits.draw(g);
    if (this.flag) {
      const fx = this.flag.x - left;
      if (fx > -40) {
        const color = this.flag.worked ? C.teal : C.red;
        line(g, [[fx, FLOOR], [fx, FLOOR - (this.flag.late ? 74 : 20)]], color, 3);
        disc(g, fx, FLOOR, 4, color);
        if (this.flag.late) tag(g, `+${Math.round(this.flag.late)} ms`, fx - 30, FLOOR - 82, color);
      }
    }
    if (!fallen) drawGuard();
  }
}

export const coyoteTime: Exhibit = {
  id: 'coyote-time',
  title: { en: 'The ledge that eats jumps', zh: '會吃掉跳躍的懸崖' },
  symptom: { en: '“I pressed jump! I swear I pressed jump!”', zh: '「我有按跳！我真的有按！」' },
  tryIt: {
    en: 'Jump as late as you dare. The yellow strip past the edge is 0.12 seconds wide.',
    zh: '盡量晚一點跳。懸崖外的黃色區塊剛好是 0.12 秒的寬度。',
  },
  why: {
    en: 'The game only accepts a jump while the feet touch the ground. People aim for the very edge, and their thumb is often a few frames late. The game is technically right and feels unfair every time.',
    zh: '遊戲只在腳踩著地的時候接受跳躍。玩家都想跳在最邊緣，手指卻常常慢個幾幀。遊戲沒有算錯，玩起來就是不公平。',
  },
  fix: {
    en: 'Keep a short timer that refills on the ground and drains in the air. While it has time left, a jump still counts. Spend it when the jump starts, or one ledge gives two jumps.',
    zh: '放一個小計時器，踩地就補滿，離地就倒數。還有剩就能跳。起跳時要立刻歸零，不然同一個懸崖會多送一次跳躍。',
  },
  slips: {
    en: 'You built the level, so you jump early without thinking about it.',
    zh: '關卡是你做的，你早就習慣提前跳了。',
  },
  cost: {
    en: 'Speedrunners will find it. Around 0.1 seconds is common. Leave it out when exact footing is the challenge.',
    zh: '速通玩家一定會利用它。常見的長度大約 0.1 秒。如果玩法就是考驗精準踩點，就別加。',
  },
  buttons: [{ id: 'jump', main: true, label: { en: 'Jump', zh: '跳' }, keys: ['Space', 'ArrowUp', 'KeyW'] }],
  choices: [],
  demo: {
    seconds: 8, poster: 1.55,
    cues: [{ at: 1.3, press: 'jump' }, { at: 3.18, press: 'jump' }, { at: 5.3, press: 'jump' }, { at: 7.3, press: 'jump' }],
  },
  make: (kind) => new Scene(kind === 'fixed'),
  verdict: (f) => ({
    text: { en: `${f.ignored} ignored, ${f.falls} falls`, zh: `${f.ignored} 次按了沒反應，摔 ${f.falls} 次` },
    bad: f.ignored > 0,
  }),
  wrongs: (f) => f.ignored,
  code: { broken, ts, cs, gd },
};

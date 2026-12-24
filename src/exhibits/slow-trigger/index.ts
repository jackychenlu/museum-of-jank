import type { Exhibit, Input, Side } from '../../core/types';
import { Bits, C, box, disc, guard, indoors, shape } from '../../core/paint';
import { Trigger as BrokenTrigger } from './broken';
import { Trigger as FixedTrigger } from './fixed';
import broken from './broken.ts?raw';
import ts from './fixed.ts?raw';
import cs from './Fixed.cs?raw';
import gd from './fixed.gd?raw';

const INTERVAL = 0.075; // 800 rounds per minute
const FULL = 40;
const SPEED = 620;
const FLOOR = 176;

class Scene implements Side {
  trigger: BrokenTrigger | FixedTrigger;
  bullets: number[] = [];
  hp = FULL;
  shots = 0; heldFor = 0; beaten = 0;
  gone = 0;
  kick = 0;
  time = 0;
  hurt = 0;
  bits = new Bits();
  constructor(private isFixed: boolean) {
    this.trigger = isFixed ? new FixedTrigger(INTERVAL) : new BrokenTrigger(INTERVAL);
  }

  frame(dt: number, input: Input) {
    this.time += dt;
    this.bits.step(dt);
    this.kick = Math.max(0, this.kick - dt * 14);
    this.hurt = Math.max(0, this.hurt - dt * 10);
    if (this.gone > 0 && (this.gone -= dt) <= 0) this.hp = FULL;
    this.bullets = this.bullets.map((x) => x + SPEED * dt);
    const landed = this.bullets.filter((x) => x > 288).length;
    this.bullets = this.bullets.filter((x) => x <= 288);
    if (landed && this.gone <= 0) {
      this.hp -= landed; this.hurt = 1;
      this.bits.burst(290, 128, 2 * landed, ['#d9c7e2', C.paper], 90);
      if (this.hp <= 0) { this.beaten++; this.gone = 0.7; this.bits.burst(322, 120, 34, ['#d9c7e2', C.mauve, C.paper], 230); }
    }
    const held = input.held.has('fire');
    if (held) this.heldFor += dt;
    const n = this.trigger.update(held, dt);
    // Two shots in one frame leave the barrel one interval apart.
    for (let i = 0; i < n; i++) this.bullets.push(96 + i * INTERVAL * SPEED);
    if (n) { this.shots += n; this.kick = 1; }
  }

  facts() {
    // Before a full second, one shot more or less would swing the rate enough to call either side wrong.
    return { shots: this.shots, beaten: this.beaten, perMinute: this.heldFor > 1 ? ((this.shots - 0.5) / this.heldFor) * 60 : 0 };
  }

  draw(g: CanvasRenderingContext2D) {
    indoors(g, FLOOR);
    // The dust bunny.
    if (this.gone <= 0) {
      const s = 1 + this.hurt * 0.05;
      const bob = Math.sin(this.time * 4) * 2;
      g.save();
      g.translate(328, FLOOR);
      g.scale(s, 2 - s);
      shape(g, [[-14, -70], [-24, -112], [-13, -116], [-2, -72]], '#8d7199');
      shape(g, [[6, -72], [14, -116], [25, -110], [16, -68]], '#8d7199');
      for (let i = 0; i < 13; i++) {
        const a = (i / 13) * Math.PI * 2;
        disc(g, Math.cos(a) * 34, -38 + Math.sin(a) * 29 + bob * 0.4, 13, i % 2 ? '#b79bc0' : C.mauve);
      }
      disc(g, 0, -38, 37, '#b79bc0');
      disc(g, -16, -46, 6, C.paper); disc(g, 6, -46, 6, C.paper);
      disc(g, -18, -45, 2.8); disc(g, 4, -45, 2.8);
      shape(g, [[-18, -27], [8, -27], [3, -18], [-12, -18]], C.ink);
      box(g, -11, -27, 5, 5, 0, C.paper); box(g, -3, -27, 5, 5, 0, C.paper);
      g.restore();
    }
    box(g, 196, 18, 184, 16, 8, C.ink);
    box(g, 199, 21, 178 * Math.max(0, this.hp / FULL), 10, 5, this.isFixed ? '#5fd3c8' : '#ff7a66');
    for (const x of this.bullets) { box(g, x - 9, 126, 16, 5, 2.5, C.sun); disc(g, x + 6, 128.5, 3.4, C.ink); }
    this.bits.draw(g);
    guard(g, 52 - this.kick * 3, FLOOR, { scale: 1.4 });
    box(g, 58 - this.kick * 6, 122, 40, 11, 3, C.ink);
    box(g, 62 - this.kick * 6, 130, 9, 14, 2, C.ink);
    if (this.kick > 0.55) shape(g, [[98, 127], [106, 118], [108, 125], [118, 127], [108, 130], [106, 137]], C.sun);
  }
}

export const slowTrigger: Exhibit = {
  id: 'slow-trigger',
  title: { en: 'The gun that jams on slow PCs', zh: '慢電腦上射比較慢的槍' },
  symptom: { en: '“Bosses take forever on my old PC.”', zh: '「我的舊電腦打王要打特別久。」' },
  tryIt: {
    en: 'Hold fire and switch the frame rate. The gun should always do 800 rounds a minute.',
    zh: '按住開火，再切換幀率。這把槍應該永遠是每分鐘 800 發。',
  },
  why: {
    en: 'A shot can only leave on a frame. When the cooldown ends between two frames, the shot is a bit late, and resetting the timer to the full interval keeps that delay for good. At 15 fps nearly half the shots go missing.',
    zh: '子彈只能在某一幀射出。冷卻在兩幀中間結束時，這發就晚了一點。如果直接把計時器重設成完整間隔，晚掉的時間就永遠補不回來。15 fps 時，將近一半的子彈會消失。',
  },
  fix: {
    en: 'Add the interval to what is left instead of overwriting it, and fire as many shots as are due this frame. Do not let it save up shots while nobody holds the trigger.',
    zh: '把間隔「加」到剩餘時間上，不要直接蓋掉，並在這一幀把該射的都射完。沒按住扳機時，不能偷存子彈。',
  },
  slips: {
    en: 'Even at 60 fps it is 10% too slow, and everyone balances the boss around that without knowing.',
    zh: '就連 60 fps 也慢了 10%，大家只是在不知情的狀況下，照這個速度調好了王的血量。',
  },
  cost: {
    en: 'Weapons get stronger where they were too weak, so check your balance again. In a long freeze it fires a burst, so cap dt.',
    zh: '原本偏慢的武器會變強，數值要重新檢查。畫面卡很久時會一次射出一大串，所以 dt 要設上限。',
  },
  buttons: [{ id: 'fire', main: true, label: { en: 'Hold to fire', zh: '按住開火' }, keys: ['Space', 'KeyF'] }],
  choices: [{ id: 'fps', label: { en: 'Frame rate', zh: '幀率' }, options: [15, 30, 60, 144], unit: 'fps', start: 15 }],
  demo: { seconds: 7, poster: 2.4, cues: [{ at: 0.2, hold: 'fire', until: 6.6 }] },
  make: (kind) => new Scene(kind === 'fixed'),
  verdict: (f) => {
    const n = Math.round(f.perMinute / 10) * 10;
    return {
      text: n
        ? { en: `${n} rounds/min, ${f.beaten} beaten`, zh: `每分鐘 ${n} 發，打倒 ${f.beaten} 隻` }
        : { en: 'Ready', zh: '準備好了' },
      bad: n > 0 && Math.abs(n - 800) > 45,
    };
  },
  code: { broken, ts, cs, gd },
};

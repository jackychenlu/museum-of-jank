import type { Exhibit, Input, Params, Side } from '../../core/types';
import { H, W } from '../../core/types';
import { Bits, C, box, disc, guard, indoors, line, shape, tag } from '../../core/paint';
import { HitStop as BrokenStop } from './broken';
import { HitStop as FixedStop } from './fixed';
import broken from './broken.ts?raw';
import ts from './fixed.ts?raw';
import cs from './Fixed.cs?raw';
import gd from './fixed.gd?raw';

const FLOOR = 176;
const ROPE = 78;
const PIVOT: [number, number] = [252, 14];

class Scene implements Side {
  timers: { left: number; run: () => void }[] = [];
  brokenStop = new BrokenStop((left, run) => this.timers.push({ left, run }));
  fixedStop = new FixedStop();
  world = 0; // game time, the one that freezes
  frozen = 0;
  longest = 0;
  hits = 0;
  angle = 0; spin = 0;
  punch = 0;
  queued: number[] = [];
  bits = new Bits();
  constructor(private isFixed: boolean, private stop: number) {}

  land() {
    this.hits++;
    this.spin += 3.4;
    this.punch = 1;
    this.bits.burst(PIVOT[0] - 24, 126, 10, [C.sun, C.paper, C.red], 190);
    (this.isFixed ? this.fixedStop : this.brokenStop).hit(this.stop);
  }

  frame(dt: number, input: Input) {
    for (const t of this.timers) t.left -= dt;
    const due = this.timers.filter((t) => t.left <= 0);
    this.timers = this.timers.filter((t) => t.left > 0);
    due.forEach((t) => t.run());

    this.queued = this.queued.map((t) => t - dt);
    if (input.pressed.has('punch')) this.land();
    if (input.pressed.has('combo')) this.queued.push(0, 0.07, 0.14);
    while (this.queued.some((t) => t <= 0)) { this.queued.splice(this.queued.findIndex((t) => t <= 0), 1); this.land(); }

    const scale = this.isFixed ? this.fixedStop.update(dt) : this.brokenStop.timeScale;
    this.frozen = scale === 0 ? this.frozen + dt : 0;
    this.longest = Math.max(this.longest, this.frozen);
    const g = dt * scale;
    this.world += g;
    this.bits.step(g);
    this.punch = Math.max(0, this.punch - g * 5);
    this.spin += (-this.angle * 26 - this.spin * 1.6) * g;
    this.angle = Math.max(-1.25, Math.min(1.25, this.angle + this.spin * g));
  }

  facts() { return { hits: this.hits, frozenFor: this.frozen, longest: this.longest }; }

  draw(g: CanvasRenderingContext2D) {
    indoors(g, FLOOR, false);
    // A wall clock, so you can see whether time is passing.
    disc(g, 58, 52, 27, C.ink);
    disc(g, 58, 52, 23, C.paper);
    for (let i = 0; i < 12; i++) disc(g, 58 + Math.cos((i * Math.PI) / 6) * 18, 52 + Math.sin((i * Math.PI) / 6) * 18, 1.5, C.mauve);
    const hand = this.world * 1.6 - Math.PI / 2;
    line(g, [[58, 52], [58 + Math.cos(hand) * 17, 52 + Math.sin(hand) * 17]], C.red, 3);
    disc(g, 58, 52, 3);
    // A mouse that never stops, unless time does.
    const mx = 440 - ((this.world * 70) % 480);
    g.save();
    g.translate(mx, FLOOR + 30 + Math.sin(this.world * 22));
    g.beginPath(); g.fillStyle = C.rose; g.ellipse(0, 0, 13, 7.5, 0, 0, Math.PI * 2); g.fill();
    disc(g, -7, -7, 4.5, C.rose); disc(g, -10, -1, 1.5);
    line(g, [[12, 1], [20, -4], [27, 0]], C.rose, 2);
    g.restore();
    // The punching bag.
    line(g, [[PIVOT[0] - 40, 6], [PIVOT[0] + 40, 6]], C.ink, 7);
    g.save();
    g.translate(...PIVOT);
    g.rotate(-this.angle);
    line(g, [[0, 0], [-12, ROPE]], C.ink, 2.5);
    line(g, [[0, 0], [12, ROPE]], C.ink, 2.5);
    box(g, -21, ROPE - 2, 42, 74, 12, C.red);
    box(g, -21, ROPE + 12, 42, 7, 0, C.paper);
    box(g, 9, ROPE + 4, 7, 60, 3.5, '#b52a19');
    g.restore();
    this.bits.draw(g);
    const reach = Math.sin(this.punch * Math.PI * 0.5) * 34;
    guard(g, 186, FLOOR, { scale: 1.4, tall: 1 + Math.sin(this.world * 6) * 0.025 });
    line(g, [[196, 146], [204 + reach, 140]], C.ink, 6);
    disc(g, 208 + reach, 140, 8.5, C.sun);
    shape(g, [[202 + reach, 134], [202 + reach, 146], [198 + reach, 144], [198 + reach, 136]], C.ink);
    if (this.frozen > 0) {
      g.fillStyle = 'rgba(120, 190, 235, 0.34)';
      g.fillRect(0, 0, W, H);
      if (this.frozen > 0.5) tag(g, `${this.frozen.toFixed(1)} s`, 334, 60, C.red);
    }
  }
}

export const frozenForever: Exhibit = {
  id: 'frozen-forever',
  title: { en: 'The punch that stopped time', zh: '一拳打停時間' },
  symptom: { en: '“The game froze in the middle of a combo. The music kept playing.”', zh: '「連打到一半畫面就定住了，音樂還在播。」' },
  tryIt: {
    en: 'One punch is fine. Now punch again while the picture is still frozen, or press Combo.',
    zh: '打一拳沒事。趁畫面還停住時再補一拳，或直接按連打。',
  },
  why: {
    en: 'Each hit stops time and plans to put back the speed it found. The second hit arrives while time is stopped, finds 0, and faithfully puts back 0. Nothing is left that would ever start time again.',
    zh: '每一擊都會暫停時間，並打算之後還原成「剛才的速度」。第二擊來的時候時間已經停了，它記下的是 0，最後也老實還原成 0。之後再也沒有東西會讓時間重新走動。',
  },
  fix: {
    en: 'Do not save and restore. Keep one countdown in real time. A new hit can only make it longer, and when it runs out, time runs again.',
    zh: '不要「存起來再還原」。只留一個用真實時間倒數的計時器。新的一擊只能把它延長，倒數完時間就會走。',
  },
  slips: {
    en: 'It needs two hits inside a fraction of a second. Alone at your desk you punch one enemy at a time.',
    zh: '要在零點幾秒內連中兩下才會發生。你自己測試時，通常一次只打一隻。',
  },
  cost: {
    en: 'None. If a pause menu also changes the time scale, let one place own it, or the two will fight.',
    zh: '沒有代價。如果暫停選單也會改時間倍率，就讓同一個地方管，不然會互相蓋掉。',
  },
  buttons: [
    { id: 'punch', main: true, label: { en: 'Punch', zh: '出拳' }, keys: ['Space', 'KeyF'] },
    { id: 'combo', label: { en: 'Combo', zh: '連打' }, keys: ['KeyC'] },
  ],
  choices: [{ id: 'stop', label: { en: 'Freeze per hit', zh: '每擊停頓' }, options: [80, 200, 400], unit: 'ms', start: 200 }],
  demo: {
    seconds: 7.5, poster: 4.4,
    cues: [{ at: 0.6, press: 'punch' }, { at: 1.7, press: 'punch' }, { at: 2.8, press: 'combo' }, { at: 4.6, press: 'punch' }, { at: 5.8, press: 'combo' }],
  },
  make: (kind, p: Params) => new Scene(kind === 'fixed', p.stop / 1000),
  verdict: (f) => ({
    text: f.frozenFor > 0.6
      ? { en: `Frozen for ${f.frozenFor.toFixed(1)} s`, zh: `已經停住 ${f.frozenFor.toFixed(1)} 秒` }
      : { en: `${f.hits} hits, time still runs`, zh: `打了 ${f.hits} 下，時間照走` },
    bad: f.frozenFor > 0.6,
  }),
  code: { broken, ts, cs, gd },
};

import type { Exhibit, Input, Side } from '../../core/types';
import { H, W } from '../../core/types';
import { C, box, disc, label, shape } from '../../core/paint';
import { shuffle as brokenShuffle } from './broken';
import { shuffle as fixedShuffle } from './fixed';
import broken from './broken.ts?raw';
import ts from './fixed.ts?raw';
import cs from './Fixed.cs?raw';
import gd from './fixed.gd?raw';

const N = 6;
const COLORS = [C.red, C.sun, C.teal, C.mauve, C.wood, C.ink];

function seeded(seed: number): () => number {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

class Scene implements Side {
  deck = [0, 1, 2, 3, 4, 5];
  counts = Array.from({ length: N }, () => new Array<number>(N).fill(0));
  total = 0;
  hop = 0;
  random = seeded(20261222);
  constructor(private isFixed: boolean) {}

  deal(times: number) {
    for (let k = 0; k < times; k++) {
      const deck = [0, 1, 2, 3, 4, 5];
      (this.isFixed ? fixedShuffle : brokenShuffle)(deck, this.random);
      deck.forEach((card, place) => this.counts[card][place]++);
      this.deck = deck;
    }
    this.total += times;
    this.hop = 1;
  }

  frame(dt: number, input: Input) {
    this.hop = Math.max(0, this.hop - dt * 5);
    if (input.pressed.has('one')) this.deal(1);
    if (input.pressed.has('many')) this.deal(1000);
    if (input.pressed.has('lots')) this.deal(50000);
  }

  /** How far a square is from fair: 0.3 means it comes up 30% too often. */
  lean(card: number, place: number) { return this.total ? (this.counts[card][place] / this.total) * N - 1 : 0; }

  facts() {
    let worst = 0;
    for (let c = 0; c < N; c++) for (let p = 0; p < N; p++) worst = Math.max(worst, Math.abs(this.lean(c, p)));
    return { shuffles: this.total, worst: worst * 100 };
  }

  suit(g: CanvasRenderingContext2D, card: number, x: number, y: number, r: number) {
    const c = COLORS[card];
    if (card === 0) disc(g, x, y, r, c);
    if (card === 1) shape(g, [[x, y - r * 1.2], [x + r * 1.15, y + r * 0.8], [x - r * 1.15, y + r * 0.8]], c);
    if (card === 2) box(g, x - r * 0.9, y - r * 0.9, r * 1.8, r * 1.8, 1, c);
    if (card === 3) shape(g, [[x, y - r * 1.3], [x + r, y], [x, y + r * 1.3], [x - r, y]], c);
    if (card === 4) { box(g, x - r * 0.4, y - r * 1.1, r * 0.8, r * 2.2, 1, c); box(g, x - r * 1.1, y - r * 0.4, r * 2.2, r * 0.8, 1, c); }
    if (card === 5) { disc(g, x, y, r, c); disc(g, x, y, r * 0.5, C.paper); }
  }

  draw(g: CanvasRenderingContext2D) {
    g.fillStyle = '#0c6b67';
    g.fillRect(0, 0, W, H);
    const left = 48;
    const cw = 56;
    const top = 66;
    const ch = 24;
    // The deck after the latest shuffle.
    this.deck.forEach((card, i) => {
      const y = 8 - Math.sin(this.hop * Math.PI) * 5 * ((i % 2) + 0.4);
      box(g, left + i * cw + 11, y + 3, 34, 46, 5, '#084a47');
      box(g, left + i * cw + 11, y, 34, 46, 5, C.paper);
      this.suit(g, card, left + i * cw + 28, y + 23, 9);
    });
    // Rows: which card. Columns: where it ended up. Colour: too often or too rarely.
    for (let c = 0; c < N; c++) {
      disc(g, 25, top + c * ch + 12, 11, C.paper);
      this.suit(g, c, 25, top + c * ch + 12, 5.5);
      for (let p = 0; p < N; p++) {
        const lean = Math.max(-1, Math.min(1, this.lean(c, p) / 0.35));
        const x = left + p * cw;
        const y = top + c * ch;
        box(g, x + 1, y + 1, cw - 2, ch - 2, 3, C.cream);
        g.globalAlpha = Math.abs(lean) * 0.9;
        box(g, x + 1, y + 1, cw - 2, ch - 2, 3, lean > 0 ? C.red : '#2b62b8');
        g.globalAlpha = 1;
        const pct = this.total ? Math.round((this.counts[c][p] / this.total) * 100) + '%' : '';
        label(g, pct, x + cw / 2, y + ch / 2 + 1, 13, Math.abs(lean) > 0.55 ? C.paper : C.ink);
      }
    }
  }
}

export const loadedDeck: Exhibit = {
  id: 'loaded-deck',
  title: { en: 'The loaded deck', zh: '灌了鉛的牌組' },
  symptom: { en: '“The starting hand feels rigged.”', zh: '「起手牌感覺被動過手腳。」' },
  tryIt: {
    en: 'Shuffle 50,000 times. Rows are cards, columns are where they land. Every square should say 17%.',
    zh: '洗五萬次看看。橫排是牌，直排是洗完的位置。每一格都應該是 17%。',
  },
  why: {
    en: 'Swapping each card with any other card gives 6 × 6 × 6 × 6 × 6 × 6 = 46,656 equally likely runs, but six cards have only 720 orders. 46,656 does not divide by 720, so some orders must come up more often than others.',
    zh: '每張牌都和任意一張交換，共有 6 的 6 次方，也就是 46,656 種過程，但六張牌只有 720 種排列。46,656 不能被 720 整除，所以一定有些排列比較常出現。',
  },
  fix: {
    en: 'Go from the last card down and swap only with cards that have no final place yet. That gives exactly 720 runs, one for each order.',
    zh: '從最後一張往前走，只和還沒定位的牌交換。這樣剛好 720 種過程，一種排列對一種。',
  },
  slips: {
    en: 'One shuffled hand looks random either way. You only see it after thousands of them.',
    zh: '單看一次，兩種洗法都很亂。要洗上幾千次才看得出來。',
  },
  cost: {
    en: 'Nothing, it is even a little shorter. Sorting with a random comparison is also unfair, so avoid that one too.',
    zh: '沒有代價，迴圈還少跑一次。用「隨機比較」來排序也不公平，一樣別用。',
  },
  buttons: [
    { id: 'one', label: { en: 'Shuffle once', zh: '洗 1 次' }, keys: ['Digit1'] },
    { id: 'many', label: { en: '× 1,000', zh: '洗 1,000 次' }, keys: ['Digit2'] },
    { id: 'lots', main: true, label: { en: '× 50,000', zh: '洗 50,000 次' }, keys: ['Space', 'Digit3'] },
  ],
  choices: [],
  demo: {
    seconds: 6, poster: 3.2,
    cues: [
      ...[0.3, 0.7, 1.1].map((at) => ({ at, press: 'one' })),
      ...[1.5, 1.8, 2.1, 2.4].map((at) => ({ at, press: 'many' })),
      { at: 2.9, press: 'lots' },
    ],
  },
  make: (kind) => new Scene(kind === 'fixed'),
  verdict: (f) => {
    if (f.shuffles < 1000) return { text: { en: `${f.shuffles} shuffles, too few to tell`, zh: `洗了 ${f.shuffles} 次，還看不出來` }, bad: false };
    const noise = 400 * Math.sqrt((N - 1) / f.shuffles);
    const worst = f.worst.toFixed(f.worst < 10 ? 1 : 0);
    return {
      text: { en: `Worst square is off by ${worst}%`, zh: `最偏的一格差了 ${worst}%` },
      bad: f.worst > Math.max(6, noise),
    };
  },
  code: { broken, ts, cs, gd },
};

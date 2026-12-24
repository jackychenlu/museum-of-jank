import type { Exhibit, Input, Side } from '../../core/types';
import { C, box, disc, guard, line, shape, tag } from '../../core/paint';
import { canSee as brokenSee } from './broken';
import { canSee as fixedSee } from './fixed';
import broken from './broken.ts?raw';
import ts from './fixed.ts?raw';
import cs from './Fixed.cs?raw';
import gd from './fixed.gd?raw';

const T = 20;
const MAP = [
  '....................',
  '....#.......#.......',
  '....................',
  '.......#........#...',
  '..#..........#......',
  '..........#.........',
  '.....#..............',
  '.............#...#..',
  '..#.....#...........',
  '....................',
  '....................',
];
export const WALLS = MAP.map((row) => [...row].map((c) => c === '#'));
export const MONSTER: [number, number] = [15, 5];

class Scene implements Side {
  x = 3; y = 5;
  face: 1 | -1 = 1;
  time = 0;
  see: typeof fixedSee;
  unfair: Set<number>;
  ambushes = 0;
  private was = false;
  constructor(isFixed: boolean) {
    this.see = isFixed ? fixedSee : brokenSee;
    this.unfair = new Set();
    for (let y = 0; y < 11; y++) for (let x = 0; x < 20; x++) {
      if (!WALLS[y][x] && this.see(WALLS, ...MONSTER, x, y) && !this.see(WALLS, x, y, ...MONSTER)) this.unfair.add(y * 20 + x);
    }
  }

  go(x: number, y: number) {
    if (WALLS[y]?.[x] !== false || (x === MONSTER[0] && y === MONSTER[1])) return;
    if (x !== this.x) this.face = x > this.x ? 1 : -1;
    this.x = x; this.y = y;
  }

  frame(dt: number, input: Input) {
    this.time += dt;
    const p = input.pressed;
    if (p.has('left')) this.go(this.x - 1, this.y);
    if (p.has('right')) this.go(this.x + 1, this.y);
    if (p.has('up')) this.go(this.x, this.y - 1);
    if (p.has('down')) this.go(this.x, this.y + 1);
    if (input.tap) this.go(Math.floor(input.tap.x / T), Math.floor(input.tap.y / T));
    const now = this.unfair.has(this.y * 20 + this.x);
    if (now && !this.was) this.ambushes++;
    this.was = now;
  }

  facts() {
    return { unfairTiles: this.unfair.size, ambushed: this.was ? 1 : 0, ambushes: this.ambushes };
  }

  draw(g: CanvasRenderingContext2D) {
    const [mx, my] = MONSTER;
    const iSee = this.see(WALLS, this.x, this.y, mx, my);
    const seesMe = this.see(WALLS, mx, my, this.x, this.y);
    for (let y = 0; y < 11; y++) for (let x = 0; x < 20; x++) {
      const lit = this.see(WALLS, this.x, this.y, x, y);
      const far = Math.hypot(x - this.x, y - this.y);
      g.fillStyle = !lit ? '#1d0f26' : far < 4.5 ? '#ffe9b8' : far < 8.5 ? '#eccf9f' : '#cdaa8b';
      g.fillRect(x * T, y * T, T, T);
      if (WALLS[y][x]) {
        box(g, x * T, y * T, T, T, 0, lit ? C.plum : '#38224a');
        box(g, x * T, y * T, T, 13, 0, lit ? C.mauve : '#4a3060');
      }
      // Tiles where the monster sees you and you do not see it.
      if (this.unfair.has(y * 20 + x)) disc(g, x * T + T / 2, y * T + T / 2, 3, C.red);
    }
    const hx = (this.x + 0.5) * T;
    const hy = (this.y + 0.5) * T;
    const ex = (mx + 0.5) * T;
    const ey = (my + 0.5) * T;
    if (seesMe) line(g, [[ex, ey], [hx, hy]], iSee ? C.wood : C.red, iSee ? 2 : 3, iSee ? [2, 6] : []);
    if (iSee) {
      const wob = Math.sin(this.time * 5);
      shape(g, [[ex - 11, ey + 9], [ex - 9, ey - 9], [ex - 3 + wob, ey - 13], [ex + 4, ey - 10], [ex + 10, ey - 5], [ex + 11, ey + 9], [ex + 5, ey + 5], [ex, ey + 9], [ex - 5, ey + 5]], C.ink);
    }
    if (iSee || seesMe) {
      disc(g, ex - 4, ey - 3, iSee ? 3 : 4, C.red);
      disc(g, ex + 4, ey - 3, iSee ? 3 : 4, C.red);
      disc(g, ex - 4, ey - 3, 1.3, C.paper);
      disc(g, ex + 4, ey - 3, 1.3, C.paper);
    }
    guard(g, hx, hy + 9, { face: this.face, scale: 0.72, mood: seesMe && !iSee ? 'ouch' : 'ok' });
    if (seesMe && !iSee) tag(g, '!', hx, Math.max(12, hy - 32), C.red);
  }
}

export const oneWaySight: Exhibit = {
  id: 'one-way-sight',
  title: { en: 'It can see you', zh: '牠看得到你' },
  symptom: { en: '“I got hit by something that wasn’t on screen.”', zh: '「我被一個根本看不到的東西打死。」' },
  tryIt: {
    en: 'Walk around, or tap a tile to jump there. On a red dot the monster sees you and you do not see it.',
    zh: '走走看，或點一格直接過去。站在紅點上時，怪物看得到你，你看不到牠。',
  },
  why: {
    en: 'A line across a grid has to round to whole tiles, and rounding goes one way or the other depending on which end you start from. Your line to the monster hits a pillar. Its line to you passes just beside it.',
    zh: '在格子上畫線，途中要一直取整數。從哪一頭開始畫，會決定往哪邊取。你看過去的線撞到柱子，牠看過來的線剛好從旁邊擦過。',
  },
  fix: {
    en: 'Always draw the line from the same end, for example the upper one, whoever is looking. Same line, same tiles, same answer.',
    zh: '不管是誰在看，都從同一頭開始畫，例如固定從比較上面的那一點。線一樣，經過的格子就一樣，答案也一樣。',
  },
  slips: {
    en: 'On this whole map it only affects a few tiles. Players remember the death, not the tile.',
    zh: '整張地圖只有少數幾格會這樣。玩家只記得自己死了，說不出是在哪一格。',
  },
  cost: {
    en: 'Nothing for single checks. If you light whole rooms at once, look at symmetric shadowcasting, which gives nicer edges.',
    zh: '單次判斷沒有代價。如果要一次照亮整個房間，可以改用對稱的陰影投射法，邊緣會更好看。',
  },
  buttons: [
    { id: 'left', label: { en: 'Left', zh: '左' }, keys: ['ArrowLeft', 'KeyA'] },
    { id: 'up', label: { en: 'Up', zh: '上' }, keys: ['ArrowUp', 'KeyW'] },
    { id: 'down', label: { en: 'Down', zh: '下' }, keys: ['ArrowDown', 'KeyS'] },
    { id: 'right', label: { en: 'Right', zh: '右' }, keys: ['ArrowRight', 'KeyD'] },
  ],
  choices: [],
  taps: true,
  demo: {
    seconds: 8, poster: 2,
    cues: [
      { at: 0.5, press: 'right' }, { at: 0.9, press: 'right' }, { at: 1.3, press: 'up' },
      { at: 3.4, tap: [230, 50] }, { at: 5.6, tap: [150, 190] },
    ],
  },
  make: (kind) => new Scene(kind === 'fixed'),
  verdict: (f) => ({
    text: f.ambushed
      ? { en: 'It sees you. You see nothing.', zh: '牠看得到你，你看不到牠' }
      : { en: `${f.unfairTiles} unfair tiles on this map`, zh: `這張地圖有 ${f.unfairTiles} 格不公平` },
    bad: f.unfairTiles > 0,
  }),
  wrongs: (f) => f.ambushes,
  code: { broken, ts, cs, gd },
};

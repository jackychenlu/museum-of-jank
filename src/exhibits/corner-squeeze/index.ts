import type { Exhibit, Input, Side } from '../../core/types';
import { C, box, disc, guard, line, tag } from '../../core/paint';
import { canStep as brokenStep } from './broken';
import { canStep as fixedStep } from './fixed';
import broken from './broken.ts?raw';
import ts from './fixed.ts?raw';
import cs from './Fixed.cs?raw';
import gd from './fixed.gd?raw';

const T = 20;
const MAP = [
  '........#...........',
  '.......#............',
  '......#.........##..',
  '.....#......#...##..',
  '....#........#......',
  '...#..........#.....',
  '...............#....',
  '......##........#...',
  '......##.........#..',
  '..................#.',
  '....................',
];
export const WALLS = MAP.map((row) => [...row].map((c) => c === '#'));
const STOPS: [number, number][] = [[10, 4], [18, 5], [9, 9], [2, 1]];
const R = 8.5;

type Cell = [number, number];
type StepRule = typeof fixedStep;

/** Plain A* with eight directions. The step rule is the only thing that differs. */
export function findPath(walls: boolean[][], from: Cell, to: Cell, canStep: StepRule): Cell[] {
  const w = walls[0].length;
  const id = (c: Cell) => c[1] * w + c[0];
  const guess = (c: Cell) => {
    const dx = Math.abs(c[0] - to[0]);
    const dy = Math.abs(c[1] - to[1]);
    return Math.max(dx, dy) + (Math.SQRT2 - 1) * Math.min(dx, dy);
  };
  const cost = new Map<number, number>([[id(from), 0]]);
  const back = new Map<number, Cell>();
  const open: { c: Cell; f: number }[] = [{ c: from, f: guess(from) }];
  const done = new Set<number>();
  while (open.length) {
    let best = 0;
    for (let i = 1; i < open.length; i++) if (open[i].f < open[best].f) best = i;
    const { c } = open.splice(best, 1)[0];
    if (done.has(id(c))) continue;
    done.add(id(c));
    if (id(c) === id(to)) {
      const path: Cell[] = [c];
      for (let p = back.get(id(c)); p; p = back.get(id(p))) path.unshift(p);
      return path;
    }
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) {
      if (!canStep(walls, c[0], c[1], dx, dy)) continue;
      const n: Cell = [c[0] + dx, c[1] + dy];
      const g = cost.get(id(c))! + (dx && dy ? Math.SQRT2 : 1);
      if (g < (cost.get(id(n)) ?? Infinity) - 1e-9) {
        cost.set(id(n), g);
        back.set(id(n), c);
        open.push({ c: n, f: g + guess(n) });
      }
    }
  }
  return [];
}

class Scene implements Side {
  x = 1.5 * T; y = 1.5 * T;
  path: Cell[] = [];
  goal: Cell | null = null;
  face: 1 | -1 = 1;
  walked = 0;
  stuck = 0;
  idle = 0;
  stop = 0;
  arrivals = 0; jams = 0; time = 0;
  constructor(private isFixed: boolean) {}

  cell(): Cell { return [Math.floor(this.x / T), Math.floor(this.y / T)]; }

  send(to: Cell) {
    if (WALLS[to[1]]?.[to[0]] !== false) return;
    this.goal = to;
    this.stuck = 0; this.idle = 0;
    let from = this.cell();
    if (WALLS[from[1]]?.[from[0]] !== false) from = [Math.round(this.x / T - 0.5), Math.round(this.y / T - 0.5)];
    this.path = findPath(WALLS, from, to, this.isFixed ? fixedStep : brokenStep);
  }

  /** Push the round body out of every wall it overlaps. */
  collide() {
    const [cx, cy] = this.cell();
    for (let j = cy - 1; j <= cy + 1; j++) for (let i = cx - 1; i <= cx + 1; i++) {
      if (!WALLS[j]?.[i]) continue;
      const nx = Math.max(i * T, Math.min(this.x, i * T + T));
      const ny = Math.max(j * T, Math.min(this.y, j * T + T));
      const dx = this.x - nx;
      const dy = this.y - ny;
      const d = Math.hypot(dx, dy);
      if (d >= R || d === 0) continue;
      this.x = nx + (dx / d) * R;
      this.y = ny + (dy / d) * R;
    }
  }

  frame(dt: number, input: Input) {
    this.time += dt;
    if (input.tap) this.send([Math.floor(input.tap.x / T), Math.floor(input.tap.y / T)]);
    if (input.pressed.has('next')) this.send(STOPS[this.stop++ % STOPS.length]);
    if (!this.path.length) return;
    if (this.stuck > 0) this.stuck += dt;
    const [tx, ty] = this.path[0];
    const dx = (tx + 0.5) * T - this.x;
    const dy = (ty + 0.5) * T - this.y;
    const d = Math.hypot(dx, dy);
    const step = 95 * dt;
    if (d <= step + 1.5) {
      this.path.shift();
      if (!this.path.length) { this.arrivals++; this.goal = null; }
      return;
    }
    const ox = this.x;
    const oy = this.y;
    this.x += (dx / d) * step;
    this.y += (dy / d) * step;
    for (let i = 0; i < 3; i++) this.collide();
    if (Math.abs(dx) > 2) this.face = dx > 0 ? 1 : -1;
    const moved = Math.hypot(this.x - ox, this.y - oy);
    this.walked += moved;
    this.idle = moved < step * 0.25 ? this.idle + dt : 0;
    if (this.idle > 0.35 && !this.stuck) { this.stuck = dt; this.jams++; }
  }

  facts() { return { arrivals: this.arrivals, jams: this.jams, stuckFor: this.stuck }; }

  draw(g: CanvasRenderingContext2D) {
    for (let j = 0; j < 11; j++) for (let i = 0; i < 20; i++) {
      g.fillStyle = (i + j) % 2 ? '#f6e2c0' : C.cream;
      g.fillRect(i * T, j * T, T, T);
    }
    if (this.goal) {
      const [gx, gy] = this.goal;
      disc(g, (gx + 0.5) * T, (gy + 0.5) * T, 9, C.sun);
      disc(g, (gx + 0.5) * T, (gy + 0.5) * T, 4, C.ink);
    }
    if (this.path.length) {
      line(g, [[this.x, this.y], ...this.path.map(([x, y]): [number, number] => [(x + 0.5) * T, (y + 0.5) * T])], this.isFixed ? C.teal : C.red, 3, [1, 6]);
    }
    WALLS.forEach((row, j) => row.forEach((wall, i) => {
      if (!wall) return;
      box(g, i * T, j * T, T, T, 0, C.plum);
      box(g, i * T, j * T, T, 13, 0, C.mauve);
      box(g, i * T + 4, j * T + 3, T - 8, 5, 1, '#b79bc0');
    }));
    const shake = this.stuck ? Math.sin(this.time * 50) * 1.2 : 0;
    guard(g, this.x + shake, this.y + 9, { face: this.face, walk: this.stuck ? this.time * 90 : this.walked, scale: 0.72, mood: this.stuck ? 'ouch' : 'ok' });
    if (this.stuck > 0.2) tag(g, `${this.stuck.toFixed(1)} s`, this.x, Math.max(14, this.y - 34), C.red);
  }
}

export const cornerSqueeze: Exhibit = {
  id: 'corner-squeeze',
  title: { en: 'The gap that isn’t there', zh: '根本不存在的縫' },
  symptom: { en: '“The guard is stuck on a corner again.”', zh: '「警衛又卡在轉角了。」' },
  tryIt: {
    en: 'Tap any free tile to send the guard there. The dotted line is the route the pathfinder promised.',
    zh: '點任何一塊空地，警衛就會走過去。虛線是尋路算出來的路線。',
  },
  why: {
    en: 'The search moves a point, the game moves a body. Where two crates touch at their corners, a point can slip through diagonally. The route looks valid, the guard walks into it and never comes out.',
    zh: '尋路移動的是一個點，遊戲移動的是一個身體。兩個箱子角碰角的地方，點可以斜斜鑽過去。路線看起來沒問題，警衛走進去就卡死。',
  },
  fix: {
    en: 'Allow a diagonal step only when both squares beside it are free. The route gets a little longer and a body fits through all of it.',
    zh: '斜走之前，先確認旁邊兩格都是空的。路線會長一點，但身體整段都走得過去。',
  },
  slips: {
    en: 'Straight walls never show it. It takes one crate placed diagonally by a level designer, months later.',
    zh: '牆都是直的就不會發生。幾個月後有人斜著擺了一個箱子，才會出事。',
  },
  cost: {
    en: 'Two more lookups per diagonal. It covers bodies up to one tile wide. Larger ones need walls thickened by their radius.',
    zh: '每次斜走多查兩格。身體不超過一格寬才適用，更大的要先把牆依半徑加厚。',
  },
  buttons: [{ id: 'next', main: true, label: { en: 'Send the guard', zh: '派警衛出發' }, keys: ['Space', 'Enter'] }],
  choices: [],
  taps: true,
  demo: {
    seconds: 12, poster: 2.6,
    cues: [{ at: 0.4, tap: [210, 90] }, { at: 5.2, tap: [370, 110] }],
  },
  make: (kind) => new Scene(kind === 'fixed'),
  verdict: (f) => ({
    text: f.stuckFor > 0
      ? { en: `Stuck for ${f.stuckFor.toFixed(1)} s`, zh: `卡住 ${f.stuckFor.toFixed(1)} 秒了` }
      : { en: `Arrived ${f.arrivals}×, stuck ${f.jams}×`, zh: `走到 ${f.arrivals} 次，卡住 ${f.jams} 次` },
    bad: f.jams > 0,
  }),
  wrongs: (f) => f.jams,
  code: { broken, ts, cs, gd },
};

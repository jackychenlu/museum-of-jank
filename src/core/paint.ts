import { H, W } from './types';

export const C = {
  ink: '#2b1636', plum: '#5b3a6b', mauve: '#9b7ba6', cream: '#fff3d9', paper: '#fffaf0',
  sky: '#a9dcdc', skyLow: '#e3f3df', sun: '#ffc93c', red: '#e23d28', rose: '#f5a99b',
  teal: '#0b7a75', sand: '#f0d9a8', wood: '#b8753f',
};
type G = CanvasRenderingContext2D;

export function box(g: G, x: number, y: number, w: number, h: number, r = 0, fill = C.ink) {
  g.fillStyle = fill;
  g.beginPath();
  g.roundRect(x, y, w, h, r);
  g.fill();
}
export function disc(g: G, x: number, y: number, r: number, fill = C.ink) {
  g.fillStyle = fill;
  g.beginPath();
  g.arc(x, y, Math.max(0, r), 0, Math.PI * 2);
  g.fill();
}
export function line(g: G, pts: [number, number][], color = C.ink, width = 2, dash: number[] = []) {
  g.strokeStyle = color;
  g.lineWidth = width;
  g.lineCap = 'round';
  g.lineJoin = 'round';
  g.setLineDash(dash);
  g.beginPath();
  pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
  g.stroke();
  g.setLineDash([]);
}
export function shape(g: G, pts: [number, number][], fill = C.ink) {
  g.fillStyle = fill;
  g.beginPath();
  pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
  g.closePath();
  g.fill();
}
export function label(g: G, s: string, x: number, y: number, size = 13, color = C.ink, align: CanvasTextAlign = 'center') {
  g.font = `800 ${size}px Archivo, "Noto Sans TC", "PingFang TC", system-ui, sans-serif`;
  g.fillStyle = color;
  g.textAlign = align;
  g.textBaseline = 'middle';
  g.fillText(s, x, y);
}
/** A label on a pill, readable over any background. */
export function tag(g: G, s: string, x: number, y: number, fill = C.ink, color = C.paper) {
  g.font = '800 13px Archivo, system-ui, sans-serif';
  const w = g.measureText(s).width + 14;
  const cx = Math.min(W - w / 2 - 4, Math.max(w / 2 + 4, x));
  box(g, cx - w / 2, y - 10, w, 20, 10, fill);
  label(g, s, cx, y + 1, 13, color);
}

/** Outdoor backdrop with hills that slide slower than the ground. */
export function outdoors(g: G, scroll = 0) {
  const sky = g.createLinearGradient(0, 0, 0, H);
  sky.addColorStop(0, C.sky);
  sky.addColorStop(1, C.skyLow);
  g.fillStyle = sky;
  g.fillRect(0, 0, W, H);
  disc(g, 318, 52, 24, C.sun);
  const hill = (speed: number, base: number, size: number, gap: number, fill: string) => {
    const off = (((scroll * speed) % gap) + gap) % gap;
    g.fillStyle = fill;
    for (let x = -off - gap; x < W + gap; x += gap) {
      g.beginPath();
      g.ellipse(x + gap / 2, base, gap * 0.72, size, 0, Math.PI, 0);
      g.fill();
    }
  };
  hill(0.12, 178, 74, 210, '#c4b6d3');
  hill(0.3, 186, 46, 150, C.mauve);
  g.fillRect(0, 185, W, H - 185);
}

/** A room in the museum: wall, dado rail, floor. */
export function indoors(g: G, floorY = 176, pictures = true) {
  g.fillStyle = '#f7c9bd';
  g.fillRect(0, 0, W, floorY);
  g.fillStyle = '#f2b5a7';
  g.fillRect(0, floorY - 34, W, 34);
  g.fillStyle = '#fbe3da';
  g.fillRect(0, floorY - 37, W, 4);
  if (pictures) {
    box(g, 26, 26, 66, 48, 2, C.wood);
    box(g, 31, 31, 56, 38, 0, C.sky);
    disc(g, 72, 42, 5, C.sun);
    shape(g, [[31, 69], [31, 58], [48, 46], [62, 60], [72, 53], [87, 65], [87, 69]], C.teal);
    box(g, 120, 18, 40, 56, 2, C.wood);
    box(g, 125, 23, 30, 46, 0, C.cream);
    disc(g, 140, 42, 9, C.rose);
    shape(g, [[126, 69], [130, 55], [150, 55], [154, 69]], C.plum);
  }
  g.fillStyle = C.plum;
  g.fillRect(0, floorY, W, H - floorY);
  g.fillStyle = '#6d4a7e';
  g.fillRect(0, floorY, W, 5);
}

export interface Pose {
  face?: 1 | -1;
  /** Distance walked, in pixels. Drives the legs. */
  walk?: number;
  air?: boolean;
  /** 1 is normal, below 1 is squashed. */
  tall?: number;
  mood?: 'ok' | 'ouch' | 'dizzy';
  scale?: number;
}
/** The night guard. (x, y) is the point between the feet. */
export function guard(g: G, x: number, y: number, p: Pose = {}) {
  const { face = 1, walk = 0, air = false, tall = 1, mood = 'ok', scale = 1 } = p;
  g.save();
  g.translate(x, y);
  g.scale(face * scale * (1 + (1 - tall) * 0.6), scale * tall);
  const s = Math.sin(walk / 7);
  const legs: [number, number][] = air ? [[-7, -3], [6, -6]] : [[-5 + s * 5, -Math.max(0, -Math.cos(walk / 7)) * 4], [5 - s * 5, -Math.max(0, Math.cos(walk / 7)) * 4]];
  for (const [lx, ly] of legs) {
    line(g, [[lx * 0.5, -10], [lx, ly - 2]], C.ink, 5);
    line(g, [[lx, ly - 2], [lx + 4, ly - 2]], C.ink, 5);
  }
  box(g, -11, -33, 22, 25, 9, C.teal);
  g.save();
  g.beginPath();
  g.roundRect(-11, -33, 22, 25, 9);
  g.clip();
  g.fillStyle = '#08605c';
  g.fillRect(-11, -33, 7, 25);
  g.fillStyle = C.sun;
  g.fillRect(-11, -15, 22, 3);
  g.restore();
  box(g, -7, -31, 18, 13, 6, C.cream);
  if (mood === 'ok') {
    disc(g, 2, -25, 1.9);
    disc(g, 8, -25, 1.9);
  } else {
    for (const ex of [2, 8]) {
      line(g, [[ex - 2, -27], [ex + 2, -23]], C.ink, 1.6);
      if (mood === 'dizzy') line(g, [[ex + 2, -27], [ex - 2, -23]], C.ink, 1.6);
    }
  }
  box(g, -10, -40, 19, 9, 4, C.ink);
  box(g, 2, -34, 13, 3, 1.5, C.ink);
  disc(g, 1, -36, 2, C.sun);
  g.restore();
}

/** Short-lived bits: dust, shards, sparks. Purely decorative. */
export class Bits {
  private list: { x: number; y: number; vx: number; vy: number; life: number; r: number; c: string }[] = [];
  private n = 1;
  private rnd() { this.n = (this.n * 16807) % 2147483647; return this.n / 2147483647; }
  burst(x: number, y: number, count: number, colors: string[], power = 120) {
    for (let i = 0; i < count; i++) {
      const a = this.rnd() * Math.PI * 2;
      const v = power * (0.3 + this.rnd() * 0.7);
      this.list.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - power * 0.4, life: 0.35 + this.rnd() * 0.4, r: 1.5 + this.rnd() * 3, c: colors[i % colors.length] });
    }
  }
  step(dt: number, scroll = 0) {
    for (const b of this.list) { b.x += b.vx * dt - scroll; b.y += b.vy * dt; b.vy += 420 * dt; b.life -= dt; }
    this.list = this.list.filter((b) => b.life > 0);
  }
  draw(g: G) { for (const b of this.list) disc(g, b.x, b.y, b.r * Math.min(1, b.life * 4), b.c); }
}

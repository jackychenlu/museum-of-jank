/** Draws every exhibit's poster frame to one PNG, so you can look at the scenes without a browser. */
import { createCanvas } from '@napi-rs/canvas';
import { mkdirSync, writeFileSync } from 'node:fs';
import { exhibits } from '../src/exhibits';
import { rehearse } from '../src/core/play';
import { H, W } from '../src/core/types';

const [only, at, scaleArg] = process.env.SHEET?.split(',') ?? [];
const list = exhibits.filter((e) => !only || only === '*' || e.id === only);
const S = Number(scaleArg || 1.5);
const gap = 12;
const sheet = createCanvas((W * 2 + gap * 3) * S, ((H + gap) * list.length + gap) * S);
const g = sheet.getContext('2d') as unknown as CanvasRenderingContext2D;
g.scale(S, S);
g.fillStyle = '#ffffff';
g.fillRect(0, 0, 2000, 9000);
list.forEach((ex, i) => {
  const pair = rehearse(ex, { seconds: at ? Number(at) : ex.demo.poster });
  [pair.broken, pair.fixed].forEach((side, k) => {
    g.save();
    g.translate(gap + k * (W + gap), gap + i * (H + gap));
    g.beginPath();
    g.rect(0, 0, W, H);
    g.clip();
    side.draw(g);
    g.restore();
  });
  console.log(ex.id, JSON.stringify(pair.broken.facts()), JSON.stringify(pair.fixed.facts()));
});
mkdirSync('out', { recursive: true });
writeFileSync('out/sheet.png', sheet.toBuffer('image/png'));

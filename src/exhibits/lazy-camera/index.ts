import type { Exhibit, Input, Side } from '../../core/types';
import { H, W } from '../../core/types';
import { C, box, disc, guard, label, line, outdoors } from '../../core/paint';
import { follow as brokenFollow } from './broken';
import { follow as fixedFollow } from './fixed';
import broken from './broken.ts?raw';
import ts from './fixed.ts?raw';
import cs from './Fixed.cs?raw';
import gd from './fixed.gd?raw';

const RUN = 300; // px per second
const SHARPNESS = -60 * Math.log(0.9); // matches "0.1 per frame" at 60 fps
const FLOOR = 184;

class Scene implements Side {
  x = 0;
  camera = 0;
  face: 1 | -1 = 1;
  moving = false;
  worst = 0;
  constructor(private isFixed: boolean) {}

  frame(dt: number, input: Input) {
    const dir = (input.held.has('right') ? 1 : 0) - (input.held.has('left') ? 1 : 0);
    this.moving = dir !== 0;
    if (dir) this.face = dir as 1 | -1;
    this.x += dir * RUN * dt;
    this.camera = this.isFixed ? fixedFollow(this.camera, this.x, SHARPNESS, dt) : brokenFollow(this.camera, this.x);
    this.worst = Math.max(this.worst, Math.abs(this.x - this.camera));
  }

  facts() { return { trailing: this.worst, now: Math.abs(this.x - this.camera) }; }

  draw(g: CanvasRenderingContext2D) {
    outdoors(g, this.camera);
    const left = this.camera - W / 2;
    box(g, 0, FLOOR, W, H - FLOOR, 0, C.plum);
    box(g, 0, FLOOR, W, 5, 0, '#6d4a7e');
    for (let i = Math.floor(left / 90) - 1; i * 90 < left + W + 90; i++) {
      const sx = i * 90 - left;
      box(g, sx - 2, FLOOR - 70, 4, 70, 0, C.ink);
      line(g, [[sx, FLOOR - 70], [sx + 12, FLOOR - 76]], C.ink, 4);
      disc(g, sx + 15, FLOOR - 72, 6, C.cream);
      label(g, String(i), sx, FLOOR + 21, 13, C.rose);
    }
    // Where the camera is aimed, and how far away the player is.
    line(g, [[W / 2, 14], [W / 2, FLOOR - 4]], C.paper, 2, [2, 7]);
    const hx = this.x - left;
    const gap = hx - W / 2;
    if (Math.abs(gap) > 14) {
      const end = hx - Math.sign(gap) * 14;
      line(g, [[W / 2, FLOOR - 18], [end, FLOOR - 18]], this.isFixed ? C.teal : C.red, 4);
    }
    guard(g, hx, FLOOR, { face: this.face, walk: this.moving ? this.x : 0, scale: 1.25 });
  }
}

export const lazyCamera: Exhibit = {
  id: 'lazy-camera',
  title: { en: 'The lazy camera', zh: '跟不上的鏡頭' },
  symptom: {
    en: '“On my laptop the camera can’t keep up with me.”',
    zh: '「在我的筆電上，鏡頭都跟不上角色。」',
  },
  tryIt: {
    en: 'Hold a direction, then switch the frame rate. The dotted line is where the camera is aimed.',
    zh: '按住一個方向跑，再切換幀率。虛線是鏡頭對準的位置。',
  },
  why: {
    en: 'The camera closes 10% of the gap every frame. At 144 fps that happens 144 times a second, at 15 fps only 15 times. So the frame rate decides how tight your camera feels, and on a slow machine the player outruns the screen.',
    zh: '鏡頭每一幀補上 10% 的距離。144 fps 一秒補 144 次，15 fps 只補 15 次。鏡頭緊不緊，變成由幀率決定。機器一慢，角色就跑出畫面。',
  },
  fix: {
    en: 'Work out how much of the gap should be left after dt seconds, and use that. Two short frames then add up to exactly one long one.',
    zh: '改成計算「經過 dt 秒後，還該剩多少距離」。這樣兩個短幀加起來，剛好等於一個長幀。',
  },
  slips: {
    en: 'You tune 0.1 on your own machine, where it feels perfect.',
    zh: '你在自己的電腦上把 0.1 調到剛剛好，當然看不出問題。',
  },
  cost: {
    en: 'One exp() per axis. “0.1 * dt * 60” looks like a fix but overshoots when a frame takes too long.',
    zh: '每個軸多算一次 exp()。寫成「0.1 * dt * 60」看似修好，遇到很長的一幀還是會衝過頭。',
  },
  buttons: [
    { id: 'left', label: { en: 'Left', zh: '左' }, keys: ['ArrowLeft', 'KeyA'] },
    { id: 'right', label: { en: 'Right', zh: '右' }, keys: ['ArrowRight', 'KeyD'] },
  ],
  choices: [{ id: 'fps', label: { en: 'Frame rate', zh: '幀率' }, options: [15, 30, 60, 144], unit: 'fps', start: 15 }],
  demo: {
    seconds: 5, poster: 1.6,
    cues: [{ at: 0.3, hold: 'right', until: 2.2 }, { at: 2.7, hold: 'left', until: 4.4 }],
  },
  make: (kind) => new Scene(kind === 'fixed'),
  verdict: (f) => ({
    text: {
      en: `Fell ${Math.round(f.trailing)} px behind`,
      zh: `最多落後 ${Math.round(f.trailing)} px`,
    },
    bad: f.trailing > 70,
  }),
  code: { broken, ts, cs, gd },
};

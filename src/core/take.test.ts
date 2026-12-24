/** Looking back only helps if the old frame is exactly the one you saw. */
import { createCanvas } from '@napi-rs/canvas';
import { describe, expect, it } from 'vitest';
import { exhibits } from '../exhibits';
import type { Exhibit } from './types';
import { defaults, rehearse } from './play';
import { Take, filmed } from './take';
import { H, W } from './types';

const get = (id: string) => exhibits.find((e) => e.id === id)!;
const demo = (ex: Exhibit, seconds = ex.demo.seconds) => filmed(ex, defaults(ex), ex.demo.cues, seconds);
const g = createCanvas(W, H).getContext('2d');
const picture = (take: Take, kind: 'broken' | 'fixed') => {
  take.pair[kind].draw(g as unknown as CanvasRenderingContext2D);
  return Buffer.from(g.getImageData(0, 0, W, H).data).toString('base64');
};

describe('a recorded run', () => {
  it.each(exhibits.map((e) => [e.id, e] as const))('%s: going back shows the same pictures, pixel by pixel', (_, ex) => {
    const live = new Take(ex, defaults(ex));
    const whole = demo(ex);
    const seen = new Map<number, string>();
    for (let i = 0; i < whole.length; i++) {
      whole.seek(i + 1); // forwards, so this only plays one frame
      if (i % 41 === 0) seen.set(i + 1, picture(whole, 'broken') + picture(whole, 'fixed'));
      else whole.pair.broken.draw(g as unknown as CanvasRenderingContext2D); // drawing must not change anything
    }
    expect(live.live).toBe(true);
    for (const [frame, before] of [...seen].reverse()) {
      whole.seek(frame);
      expect(picture(whole, 'broken') + picture(whole, 'fixed') === before, `frame ${frame}`).toBe(true);
    }
    whole.seek(Infinity);
    expect(whole.pair.broken.facts()).toEqual(rehearse(ex).broken.facts());
  }, 20_000);

  it.each(exhibits.map((e) => [e.id, e] as const))('%s: the demo has a mistake to show, and only the broken side makes it', (_, ex) => {
    const take = demo(ex);
    expect(take.slips.length).toBeGreaterThan(0);
    for (const slip of take.slips) {
      take.seek(slip);
      expect(ex.verdict(take.pair.broken.facts(), take.params).bad).toBe(true);
      expect(ex.verdict(take.pair.fixed.facts(), take.params).bad).toBe(false);
      if (ex.wrongs) expect(ex.wrongs(take.pair.fixed.facts())).toBe(0);
    }
  });

  it('marks every ignored jump on the frame of the press', () => {
    const take = filmed(get('coyote-time'), {}, [{ at: 1.3, press: 'jump' }, { at: 5.3, press: 'jump' }], 6);
    expect(take.slips.map((s) => s / 60)).toEqual([1.3, 5.3].map((at) => expect.closeTo(at, 1)));
    expect(take.slipBefore(Infinity)).toBe(take.slips[1]);
    expect(take.slipBefore(take.slips[1])).toBe(take.slips[0]);
    expect(take.slipBefore(take.slips[0])).toBe(take.slips[1]);
  });

  it('going on from an old frame drops what came after, and its marks', () => {
    const take = filmed(get('coyote-time'), {}, [{ at: 1.3, press: 'jump' }], 3);
    expect(take.pair.broken.facts()).toMatchObject({ ignored: 1, falls: 1 });
    take.seek(70); // 1.17 s, still on the ledge
    take.cut();
    expect([take.length, take.slips.length, take.live]).toEqual([70, 0, true]);
    take.record({ held: new Set(['jump']), pressed: new Set(['jump']), tap: null });
    for (let i = 0; i < 60; i++) take.record({ held: new Set(), pressed: new Set(), tap: null });
    expect(take.pair.broken.facts()).toMatchObject({ jumps: 1, falls: 0 });
    take.seek(-5);
    expect(take.at).toBe(0);
  });

  it('a five-minute run still goes back quickly', () => {
    const take = filmed(get('paper-wall'), defaults(get('paper-wall')), Array.from({ length: 300 }, (_, i) => ({ at: i + 0.5, press: 'fire' })), 300);
    const start = performance.now();
    take.seek(take.length - 1);
    expect(performance.now() - start).toBeLessThan(500);
  }, 20_000);
});

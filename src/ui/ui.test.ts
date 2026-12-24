// @vitest-environment jsdom
/** Drives the real page code with pointer and key events. Layout and real browsers are not covered. */
import { createCanvas } from '@napi-rs/canvas';
import { beforeAll, describe, expect, it } from 'vitest';
import { exhibits } from '../exhibits';

let clock = 0;
let frames: FrameRequestCallback[] = [];
const $ = <T extends HTMLElement>(s: string) => document.querySelector<T>(s)!;
/** Lets the page run for a while at 60 pictures per second. */
function pass(seconds: number) {
  for (let i = 0; i < seconds * 60; i++) {
    clock += 1000 / 60;
    const now = frames;
    frames = [];
    now.forEach((f) => f(clock));
  }
}
const pointer = (el: Element, type: string) => el.dispatchEvent(Object.assign(new Event(type, { bubbles: true, cancelable: true }), { pointerId: 1 }));
const tapKey = (code: string) => {
  document.body.dispatchEvent(new KeyboardEvent('keydown', { code, bubbles: true, cancelable: true }));
  pass(0.05);
  document.body.dispatchEvent(new KeyboardEvent('keyup', { code, bubbles: true }));
};
const go = (hash: string) => { location.hash = hash; dispatchEvent(new Event('hashchange')); };

beforeAll(async () => {
  document.body.innerHTML = '<header id="top"></header><main id="main"></main><footer id="foot"></footer>';
  const contexts = new WeakMap<HTMLCanvasElement, unknown>();
  Object.assign(HTMLCanvasElement.prototype, {
    getContext(this: HTMLCanvasElement) {
      if (!contexts.has(this)) {
        const g = createCanvas(400, 220).getContext('2d');
        contexts.set(this, new Proxy(g, {
          get: (o, k) => { if (k === 'canvas') return this; const v = Reflect.get(o, k); return typeof v === 'function' ? v.bind(o) : v; },
          set: (o, k, v) => Reflect.set(o, k, v),
        }));
      }
      return contexts.get(this);
    },
  });
  Object.assign(Element.prototype, { setPointerCapture() {} });
  Object.assign(globalThis, {
    matchMedia: () => ({ matches: false }),
    scrollTo() {},
    requestAnimationFrame: (f: FrameRequestCallback) => frames.push(f),
    IntersectionObserver: class {
      constructor(private cb: (e: object[]) => void) {}
      observe(target: Element) { this.cb([{ target, isIntersecting: true }]); }
      disconnect() {}
    },
  });
  performance.now = () => clock;
  await import('./main');
});

describe('the page', () => {
  it('shows all ten exhibits at the entrance and draws them', () => {
    expect(document.querySelectorAll('.rooms li').length).toBe(exhibits.length - 1);
    pass(2);
    expect($('[data-verdict=broken]').textContent).toMatch(/1 ignored/);
    expect($('[data-verdict=fixed]').textContent).toMatch(/0 ignored/);
  });

  it('hands over control on the first press and starts from the beginning', () => {
    expect($('.status span').textContent).toMatch(/Demo/);
    pointer($('[data-key=jump]'), 'pointerdown');
    pointer($('[data-key=jump]'), 'pointerup');
    expect($('.status span').textContent).toMatch(/You are playing/);
    pass(0.2);
    expect($('[data-verdict=broken]').textContent).toBe('0 ignored, 0 falls');
  });

  it.each(exhibits.map((e) => [e.id, e] as const))('%s: opens, plays its demo and accepts its keys', (_, ex) => {
    go(ex.id);
    expect($('h1').textContent).toBe(ex.title.en);
    pass(ex.demo.seconds - 0.2);
    expect($('[data-verdict=broken]').classList.contains('bad')).toBe(true);
    expect($('[data-verdict=fixed]').classList.contains('bad')).toBe(false);
    for (const b of ex.buttons) for (const code of b.keys) tapKey(code);
    expect($('.status span').textContent).toMatch(/You are playing/);
    pass(0.5);
  });

  it('holding a button works until it is let go', () => {
    go('slow-trigger');
    const b = $('[data-key=fire]');
    pointer(b, 'pointerdown');
    pass(3);
    expect($('[data-verdict=fixed]').textContent).toMatch(/^(790|800|810) rounds/);
    const rate = () => Number($('[data-verdict=broken]').textContent!.split(' ')[0]);
    expect(rate()).toBeLessThan(480);
    document.querySelector<HTMLElement>('[data-value="144"]')!.click();
    pass(3);
    expect(rate()).toBeGreaterThan(720);
    pointer(b, 'pointerup');
  });

  describe('looking back', () => {
    const act = (name: string) => $(`[data-act=${name}]`).click();
    const track = () => $<HTMLInputElement>('.track input');
    const now = () => Number(track().value);
    const verdict = () => $('[data-verdict=broken]').textContent;
    const status = () => $('.status span').textContent;

    it('shows the mistake of a run you just played, frame by frame, and lets you go on from there', () => {
      go('coyote-time');
      $('[data-act=reset]').click();
      expect($<HTMLButtonElement>('[data-act=slip]').disabled).toBe(true);
      pass(1.3);
      tapKey('Space'); // just past the ledge
      pass(1);
      expect(verdict()).toBe('1 ignored, 1 falls');
      expect(document.querySelectorAll('.slips i').length).toBe(1);

      act('slip');
      expect(status()).toMatch(/^Stopped/);
      expect(verdict()).toBe('1 ignored, 0 falls');
      const slip = now();
      expect($('.count').textContent).toBe(`Frame ${slip}, ${(slip / 60).toFixed(2)} s`);
      act('back');
      expect([now(), verdict()]).toEqual([slip - 1, '0 ignored, 0 falls']);
      pass(0.5);
      expect(now()).toBe(slip - 1);
      document.body.dispatchEvent(new KeyboardEvent('keydown', { code: 'Period', bubbles: true }));
      expect([now(), verdict()]).toEqual([slip, '1 ignored, 0 falls']);

      // Playing on shows the rest of the run and stops at its end, because nobody is steering.
      const end = Number(track().max);
      act('toggle');
      expect(status()).toMatch(/already happened/);
      pass(2);
      expect([now(), verdict(), Number(track().max)]).toEqual([end, '1 ignored, 1 falls', end]);
      expect(status()).toMatch(/^Stopped/);

      // Back to before the ledge, and this time in time.
      track().value = String(slip - 15);
      track().dispatchEvent(new Event('input'));
      pass(0.05);
      expect(now()).toBe(slip - 15);
      tapKey('Space');
      pass(0.6);
      expect(status()).toMatch(/You are playing/);
      expect(verdict()).toBe('0 ignored, 0 falls');
    });

    it('works on the demo too, and the arrows on the timeline do not steer the game', () => {
      go('lazy-camera');
      pass(2);
      act('slip');
      expect($('[data-verdict=broken]').classList.contains('bad')).toBe(true);
      const at = now();
      track().dispatchEvent(new KeyboardEvent('keydown', { code: 'ArrowRight', key: 'ArrowRight', bubbles: true, cancelable: true }));
      expect(status()).toMatch(/^Stopped/);
      act('on');
      expect(now()).toBe(at + 1);
      act('toggle');
      pass(3);
      expect(status()).toMatch(/Demo/);
      act('toggle');
      act('demo');
      expect([status(), now()]).toEqual([expect.stringMatching(/Demo/), 0]);
    });
  });

  it('a tap on either picture reaches both sides', () => {
    go('corner-squeeze');
    const c = $('canvas[data-side=fixed]');
    Object.defineProperties(c, { clientWidth: { value: 400 }, clientHeight: { value: 220 } });
    const click = new MouseEvent('click', { bubbles: true });
    Object.defineProperties(click, { offsetX: { value: 210 }, offsetY: { value: 90 } });
    c.dispatchEvent(click);
    pass(6);
    expect($('[data-verdict=broken]').textContent).toMatch(/Stuck for/);
    expect($('[data-verdict=fixed]').textContent).toBe('Arrived 1×, stuck 0×');
  });

  it('switches code language and page language', () => {
    go('coyote-time');
    $('[data-code=cs]').click();
    expect($('#snippet').textContent).toBe(exhibits[0].code.cs.trimEnd());
    $('[data-code=gd]').click();
    expect($('#snippet').textContent).toBe(exhibits[0].code.gd.trimEnd());
    $('#lang').click();
    expect($('h1').textContent).toBe(exhibits[0].title.zh);
    expect(document.documentElement.lang).toBe('zh-Hant');
    $('#lang').click();
  });
});

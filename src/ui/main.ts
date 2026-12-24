import { exhibits } from '../exhibits';
import type { Exhibit } from '../core/types';
import { H, W } from '../core/types';
import { highlight } from './highlight';
import { Stage } from './stage';
import { lang, setLang, t, w } from './words';

const $ = <T extends HTMLElement>(s: string, from: ParentNode = document) => from.querySelector<T>(s)!;
const main = $('#main');
let stages: Stage[] = [];
let active: Stage | null = null;
let watcher: IntersectionObserver | null = null;

const cross = '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M5 5l10 10M15 5L5 15"/></svg>';
const tick = '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M4 11l4 4 8-10"/></svg>';

const arrow = (d: string) => `<svg viewBox="0 0 20 20" aria-hidden="true"><path d="${d}"/></svg>`;

const frame = (ex: Exhibit, kind: 'broken' | 'fixed', small = false) => `
  <figure class="${kind}">
    <div class="picture"><canvas data-side="${kind}" width="${W}" height="${H}" role="img" aria-label="${t(ex.title)}, ${w(kind)}"></canvas></div>
    ${small ? '' : `<figcaption><span class="mark">${kind === 'broken' ? cross : tick}${w(kind)}</span><output data-verdict="${kind}"></output></figcaption>`}
  </figure>`;

const pair = (ex: Exhibit) => `
  <div class="pair">${frame(ex, 'broken')}${frame(ex, 'fixed')}</div>
  <div class="keys">${ex.buttons.map((b) => `<button type="button" class="key${b.main ? ' main' : ''}" data-key="${b.id}">${t(b.label)}</button>`).join('')}</div>
  <div class="desk">
    <div class="film" role="group" aria-label="${w('timeline')}">
      <div class="track"><input type="range" min="0" max="0" step="1" value="0" aria-label="${w('timeline')}"><div class="slips" aria-hidden="true"></div></div>
      <button type="button" data-act="toggle"></button>
      <button type="button" data-act="back" aria-label="${w('back')}" title="${w('back')} ( , )">${arrow('M12 4l-6 6 6 6')}</button>
      <button type="button" data-act="on" aria-label="${w('on')}" title="${w('on')} ( . )">${arrow('M8 4l6 6-6 6')}</button>
      <button type="button" class="slip" data-act="slip">${w('slip')}</button>
      <span class="count"></span>
    </div>
    <div class="dials">
      ${ex.choices.map((c) => `<div class="dial" role="group" aria-label="${t(c.label)}"><span>${t(c.label)} (${c.unit})</span><div>${c.options.map((o) => `<button type="button" data-dial="${c.id}" data-value="${o}">${o.toLocaleString('en')}</button>`).join('')}</div></div>`).join('')}
      <div class="dial" role="group" aria-label="${w('speed')}"><span>${w('speed')}</span><div>${[[1, '1×'], [0.5, '½×'], [0.25, '¼×']].map(([v, l]) => `<button type="button" data-speed="${v}">${l}</button>`).join('')}</div></div>
      <button type="button" class="quiet" data-act="reset">${w('reset')}</button>
    </div>
    <p class="status"><span></span> <button type="button" class="link" data-act="demo">${w('replay')}</button></p>
  </div>`;

/** Wires one full exhibit: buttons, keyboard, taps and dials. */
function mount(ex: Exhibit, root: HTMLElement) {
  const stage = new Stage(ex, root);
  stage.onChange = () => {
    $('.status span', root).textContent = w(stage.paused ? 'stopped' : !stage.take.live ? 'replaying' : stage.demo ? 'demo' : 'yours');
    $('[data-act=toggle]', root).textContent = w(stage.paused ? 'resume' : 'pause');
    $('[data-act=demo]', root).hidden = stage.demo && !stage.paused;
    root.querySelectorAll<HTMLButtonElement>('[data-dial]').forEach((b) => b.setAttribute('aria-pressed', String(stage.params[b.dataset.dial!] === Number(b.dataset.value))));
    root.querySelectorAll<HTMLButtonElement>('[data-speed]').forEach((b) => b.setAttribute('aria-pressed', String(stage.speed === Number(b.dataset.speed))));
  };
  const track = $<HTMLInputElement>('.track input', root);
  let drawn = '';
  stage.onDraw = () => {
    const { at, length, slips, pair } = stage.take;
    const now = [at, length, slips.length].join();
    if (now === drawn) return;
    drawn = now;
    track.max = String(length);
    track.value = String(at);
    const time = `${w('frame')} ${at}, ${(at / pair.fps).toFixed(2)} s`;
    track.setAttribute('aria-valuetext', time);
    $('.count', root).textContent = time;
    $('.slips', root).innerHTML = slips.map((s) => `<i style="left:${((s / length) * 100).toFixed(2)}%"></i>`).join('');
    $<HTMLButtonElement>('[data-act=slip]', root).disabled = slips.length === 0;
  };
  // Going back means playing from the start again, so do it at most once per picture.
  let wanted: number | null = null;
  track.addEventListener('input', () => {
    if (wanted === null) requestAnimationFrame(() => { const to = wanted!; wanted = null; stage.show(to); });
    wanted = Number(track.value);
  });
  track.addEventListener('pointerup', () => track.blur()); // give the arrow keys back to the game
  stage.onChange();
  stage.draw();
  root.querySelectorAll<HTMLButtonElement>('[data-key]').forEach((b) => {
    const id = b.dataset.key!;
    const up = () => { stage.release(id); b.classList.remove('down'); };
    b.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      b.setPointerCapture(e.pointerId);
      b.classList.add('down');
      stage.press(id);
    });
    for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) b.addEventListener(type, up);
    b.addEventListener('contextmenu', (e) => e.preventDefault());
    // Enter, or a screen reader's "activate": there is no pointer, so hold it briefly.
    b.addEventListener('click', (e) => { if (e.detail === 0) { stage.press(id); setTimeout(up, 200); } });
  });
  if (ex.taps) root.querySelectorAll<HTMLCanvasElement>('canvas').forEach((c) => {
    c.classList.add('tappable');
    c.addEventListener('click', (e) => stage.touch((e.offsetX / c.clientWidth) * W, (e.offsetY / c.clientHeight) * H));
  });
  root.addEventListener('click', (e) => {
    const b = (e.target as HTMLElement).closest<HTMLButtonElement>('button');
    if (!b) return;
    if (b.dataset.dial) stage.set(b.dataset.dial, Number(b.dataset.value));
    if (b.dataset.speed) { stage.speed = Number(b.dataset.speed); stage.onChange(); }
    if (b.dataset.act === 'reset') stage.takeOver();
    if (b.dataset.act === 'demo') stage.playDemo();
    if (b.dataset.act === 'toggle') stage.toggle();
    if (b.dataset.act === 'back') stage.step(-1);
    if (b.dataset.act === 'on') stage.step(1);
    if (b.dataset.act === 'slip') stage.showSlip();
    // After a click, the space bar should jump again and not press this button.
    if (e.detail > 0) b.blur();
  });
  watch(stage);
  active = stage;
  return stage;
}

function watch(stage: Stage) {
  stages.push(stage);
  watcher!.observe(stage.root);
}

function clear() {
  watcher?.disconnect();
  stages = [];
  active = null;
  watcher = new IntersectionObserver((seen) => {
    for (const s of seen) for (const st of stages) if (st.root === s.target) st.visible = s.isIntersecting;
  }, { rootMargin: '80px' });
}

function home() {
  const [first, ...rest] = exhibits;
  main.className = 'home';
  main.innerHTML = `
    <section class="wall lobby">
      <div class="lead"><h1>${w('headline')}</h1><p>${w('intro')}</p></div>
      <div id="live">${pair(first)}</div>
      <p class="onward"><a href="#${first.id}">${t(first.title)}: ${w('more')}</a></p>
    </section>
    <section class="wall rooms"><h2>${w('gallery')}</h2><ul>${rest.map((ex) => `
      <li><a href="#${ex.id}"><div class="mini" data-ex="${ex.id}">${frame(ex, 'broken', true)}${frame(ex, 'fixed', true)}</div>
      <div class="plaque"><h3>${t(ex.title)}</h3><p>${t(ex.symptom)}</p></div></a></li>`).join('')}</ul></section>
    <section class="proof"><h2>${w('howTitle')}</h2><div>
      ${(['how1', 'how2', 'how3'] as const).map((k) => `<div><h3>${w(k)}</h3><p>${w(`${k}b`)}</p></div>`).join('')}
    </div></section>`;
  mount(first, $('#live'));
  main.querySelectorAll<HTMLElement>('.mini').forEach((m) => watch(new Stage(exhibits.find((e) => e.id === m.dataset.ex)!, m)));
}

const LANGS = [['ts', 'TypeScript', 'checkedTs'], ['cs', 'C#', 'checkedCs'], ['gd', 'GDScript', 'checkedGd']] as const;
let codeLang: 'ts' | 'cs' | 'gd' = 'gd';
try { const c = localStorage.getItem('jank-code'); if (c === 'ts' || c === 'cs' || c === 'gd') codeLang = c; } catch { /* fine */ }

function room(ex: Exhibit) {
  const at = exhibits.indexOf(ex);
  const near = (d: number) => exhibits[(at + d + exhibits.length) % exhibits.length];
  main.className = 'room';
  main.innerHTML = `
    <section class="wall">
      <div class="lead"><h1>${t(ex.title)}</h1><p class="quote">${t(ex.symptom)}</p><p>${t(ex.tryIt)}</p></div>
      <div id="live">${pair(ex)}</div>
    </section>
    <section class="notes">
      <div class="text">${(['why', 'fix', 'slips', 'cost'] as const).map((k) => `<div class="${k}"><h2>${w(k)}</h2><p>${t(ex[k])}</p></div>`).join('')}</div>
      <div class="code">
        <h2>${w('fixCode')}</h2>
        <div class="tabs" role="tablist">${LANGS.map(([id, name]) => `<button type="button" role="tab" id="tab-${id}" aria-controls="snippet" data-code="${id}">${name}</button>`).join('')}<button type="button" class="copy">${w('copy')}</button></div>
        <pre id="snippet" role="tabpanel" tabindex="0"><code></code></pre>
        <p class="checked"></p>
        <h2>${w('bugCode')}</h2>
        <pre tabindex="0"><code>${highlight(ex.code.broken.trimEnd(), false)}</code></pre>
      </div>
    </section>
    <nav class="onto"><a href="#${near(-1).id}"><span>${w('prev')}</span>${t(near(-1).title)}</a><a href="#${near(1).id}"><span>${w('next')}</span>${t(near(1).title)}</a></nav>`;
  mount(ex, $('#live'));

  const show = () => {
    const [id, , note] = LANGS.find((l) => l[0] === codeLang)!;
    $('#snippet code').innerHTML = highlight(ex.code[id].trimEnd(), id === 'gd');
    $('.checked').textContent = w(note);
    main.querySelectorAll<HTMLElement>('[data-code]').forEach((b) => {
      b.setAttribute('aria-selected', String(b.dataset.code === id));
      b.tabIndex = b.dataset.code === id ? 0 : -1;
    });
    $('#snippet').setAttribute('aria-labelledby', `tab-${id}`);
  };
  const choose = (id: string) => {
    codeLang = id as typeof codeLang;
    try { localStorage.setItem('jank-code', id); } catch { /* fine */ }
    show();
  };
  $('.tabs').addEventListener('click', (e) => { const id = (e.target as HTMLElement).dataset.code; if (id) choose(id); });
  $('.tabs').addEventListener('keydown', (e) => {
    const step = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? 2 : 0;
    if (!step || !(e.target as HTMLElement).dataset.code) return;
    e.preventDefault();
    e.stopPropagation();
    choose(LANGS[(LANGS.findIndex((l) => l[0] === codeLang) + step) % 3][0]);
    $(`#tab-${codeLang}`).focus();
  });
  $('.copy').addEventListener('click', async (e) => {
    const b = e.currentTarget as HTMLButtonElement;
    try {
      await navigator.clipboard.writeText(ex.code[codeLang]);
      b.textContent = w('copied');
    } catch {
      getSelection()?.selectAllChildren($('#snippet code'));
      b.textContent = w('selectIt');
    }
    setTimeout(() => { b.textContent = w('copy'); }, 1800);
  });
  show();
}

function render() {
  document.documentElement.lang = lang() === 'zh' ? 'zh-Hant' : 'en';
  const ex = exhibits.find((e) => e.id === location.hash.slice(1));
  document.title = ex ? `${t(ex.title)} · ${w('name')}` : w('name');
  $('#top').innerHTML = `<a class="name" href="#lobby"><svg viewBox="0 0 32 32" aria-hidden="true"><g transform="rotate(-9 16 16)"><rect x="4" y="6" width="24" height="20" fill="currentColor"/><rect x="8" y="10" width="16" height="12" fill="#e23d28"/></g></svg>${w('name')}</a>
    <span>${ex ? `<a href="#lobby">${w('all')}</a>` : ''}<button type="button" id="lang" lang="${lang() === 'zh' ? 'en' : 'zh-Hant'}">${w('other')}</button></span>`;
  $('#foot').innerHTML = `<p>${w('foot')}</p>`;
  $('#lang').addEventListener('click', () => { setLang(lang() === 'zh' ? 'en' : 'zh'); render(); });
  clear();
  if (ex) room(ex);
  else home();
}

addEventListener('hashchange', () => { render(); scrollTo(0, 0); });

const keyOf = (e: KeyboardEvent) => active?.ex.buttons.find((b) => b.keys.includes(e.code))?.id;
addEventListener('keydown', (e) => {
  // On the timeline the arrows move the timeline.
  if ((e.target as HTMLElement).tagName === 'INPUT' && /^(Arrow|Page|Home|End)/.test(e.key)) return;
  if (active?.visible && (e.code === 'Comma' || e.code === 'Period') && !e.ctrlKey && !e.metaKey && !e.altKey) {
    active.step(e.code === 'Period' ? 1 : -1);
    return;
  }
  const id = keyOf(e);
  if (!id || !active?.visible || e.ctrlKey || e.metaKey || e.altKey) return;
  // Space on another button should press that button, and Enter should follow links.
  const on = (e.target as HTMLElement).closest?.('button:not(.key), a, pre');
  if (on && (e.code === 'Space' || e.code === 'Enter')) return;
  e.preventDefault();
  if (!e.repeat) {
    active.press(id);
    active.root.querySelector(`[data-key=${id}]`)?.classList.add('down');
  }
});
addEventListener('keyup', (e) => {
  const id = keyOf(e);
  if (!id) return;
  active!.release(id);
  active!.root.querySelector(`[data-key=${id}]`)?.classList.remove('down');
});
addEventListener('blur', () => active?.releaseAll());

let last = performance.now();
function loop(now: number) {
  const dt = (now - last) / 1000;
  last = now;
  for (const s of stages) {
    if (!s.visible) continue;
    s.update(dt);
    s.draw();
  }
  requestAnimationFrame(loop);
}
render();
requestAnimationFrame(loop);
document.fonts?.ready.then(() => stages.forEach((s) => s.draw()));

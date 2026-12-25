// 遊ぶ画面。タイトルの背景では自動クリアの記録を流す
import { createState, step, isBack } from './core.mjs';
import { LEVELS } from './levels.mjs';
import { demoInput, DEMOS } from './demo.mjs';
import { View } from './view.mjs';
import { Gauge } from './gauge.mjs';
import { Tape } from './tape.mjs';
import { C, drawLogo } from './art.mjs';
import { play, wake, music, wing, buzz } from './audio.mjs';
import { $, t, lang, calm, store } from './dom.mjs';

const root = $('#play'), cv = $('#screen'), view = new View(cv), card = $('#card'), tapeCv = $('#tape'), gauge = new Gauge($('#gauge'));
let s, mode = 'title', acc = 0, last = 0, slow = 0, hold = 0, tap = 0, signText = null, logoKey = '', logoAt = 0, tape = new Tape(), route = [], lag = 0;
const best = i => { try { return JSON.parse(store.get('best.' + i)); } catch { return null; } }, time = f => (f / 60).toFixed(2);

function load(i) { s = createState(LEVELS[i], i); view.reset(s); slow = 0; route = []; gauge.fs = 60; }
export function title(i = 0) {
  mode = 'title'; tape = new Tape(); view.anchor = innerWidth > innerHeight ? 0.6 : 0.4; view.sunAt = innerWidth > innerHeight ? 0.76 : 0.7; view.lift = 0; load(i); logoKey = ''; logoAt = calm ? 1 : 0; buzz(0);
  $('#title').hidden = false; tapeCv.hidden = $('#tape-note').hidden = false; $('#hud').hidden = true; card.hidden = true; root.classList.add('titled'); stages(); resize();
}
export function begin(i) {
  wake(); mode = 'play'; view.anchor = view.sunAt = undefined; load(i); $('#title').hidden = true; tapeCv.hidden = $('#tape-note').hidden = true; $('#hud').hidden = false; card.hidden = true; root.classList.remove('titled'); signText = null; hold = tap = 0; resize(); cv.focus({ preventScroll: true });
}
export function stages() {
  $('#stages').replaceChildren(...LEVELS.map((lv, i) => { const b = document.createElement('button'), r = best(i); b.innerHTML = `<span>${i + 1} ${t(...lv.name)}</span><small>${r ? `${time(r.time)}${t('秒', 's')}　★${r.stars}` : '−'}</small>`; b.onclick = () => begin(i); return b; }));
}
function show(html) { card.innerHTML = html; card.hidden = false; card.querySelector('button')?.focus(); }
function pause(v = mode === 'play') {
  if (v && mode === 'play') { mode = 'pause'; buzz(0); show(`<h2>${t('ひとやすみ', 'Paused')}</h2><div class="row"><button class="go" data-a="resume">${t('続ける', 'Resume')}</button><button data-a="title">${t('タイトルへ', 'Title')}</button></div>`); }
  else if (!v && mode === 'pause') { mode = 'play'; card.hidden = true; hold = 0; cv.focus({ preventScroll: true }); }
}
function clear() {
  mode = 'clear'; buzz(0); const i = s.id, old = best(i), rec = !old || s.clock < old.time; store.set('best.' + i, JSON.stringify({ time: Math.min(s.clock, old?.time ?? 1e9), stars: Math.max(s.got, old?.stars ?? 0) }));
  show(`<h2>${t('飛びきった！', 'You made it!')}</h2><canvas id="route" aria-label="${t('飛んだ跡。青は表、朱は裏', 'Your path: blue front, red back')}"></canvas><p class="count"><b>${s.beats}</b>${t('回羽ばたいて、', ' flaps. Only ')}<b class="k">${s.counted}</b>${t('回だけ数えられた', ' were counted')}</p><dl><div><dt>${t('時間', 'Time')}</dt><dd>${time(s.clock)}</dd></div><div><dt>${t('星', 'Stars')}</dt><dd>${s.got}/${s.stars.length}</dd></div><div><dt>${t('くしゃっ', 'Crumples')}</dt><dd>${s.crumples}</dd></div></dl>${rec && old ? `<p>${t('記録更新', 'New record')}</p>` : ''}<div class="row">${i + 1 < LEVELS.length ? `<button class="go" data-a="next">${t('次の空へ', 'Next sky')}</button>` : `<button class="go" data-a="lab">${t('ラボで確かめる', 'Try the lab')}</button>`}<button data-a="again">${t('もう一度', 'Again')}</button><button data-a="title">${t('タイトルへ', 'Title')}</button></div>`);
  drawRoute($('#route'), s.lv, route);
}
/** 飛んだ跡を1枚の横長の紙に描く */
export function drawRoute(c, lv, pts, w = 900) {
  const lo = Math.min(0, ...pts.map(p => p[1])) - 6, h = Math.round((246 - lo) / 2.4), kx = w / (lv.goal + 60), ky = h / (246 - lo), g = c.getContext('2d'); c.width = w; c.height = h; const R = (x, y, a, b, col) => { g.fillStyle = col; g.fillRect(Math.round(x * kx), Math.round((y - lo) * ky), Math.max(1, Math.round(a * kx)), Math.max(1, Math.round(b * ky))); };
  g.fillStyle = '#fffaf0'; g.fillRect(0, 0, w, h); for (const z of lv.zones) R(z.a, lo, z.b - z.a, 250 - lo, z.kind === 'filter' ? '#dfe8f0' : z.fs === 40 ? '#e6d0f4' : '#ffeebb'); for (const q of lv.pillars) { R(q.x - 11, Math.min(0, lo), q.w, q.top - lo, '#c9b48c'); R(q.x - 11, q.bottom, q.w, 250 - q.bottom, '#c9b48c'); } for (const q of lv.shoji) R(q.x - 5, q.y, 10, q.h, '#f6b48a'); for (const q of lv.stars) R(q.x - 14, q.y - 5, 28, 11, C.gold);
  for (const [x, y, b] of pts) { g.fillStyle = b ? C.shu : C.ai; g.fillRect(x * kx | 0, ((y - lo) * ky | 0) - 1, 2, 3); }
}
card.onclick = e => { const a = e.target.dataset.a; if (a === 'resume') pause(false); if (a === 'title') title(); if (a === 'next') begin(s.id + 1); if (a === 'again') begin(s.id); if (a === 'lab') { title(); location.hash = '#/lab'; } };

/** 物理を1フレーム進める。障子を破った直後だけ、時間の流れを遅くする */
function tick(force = false) {
  if (!force && slow > 0 && slow-- % 3) return;
  const demo = mode === 'title', h = demo ? demoInput(s.id, s.t) : hold || tap, from = s.p.phase; tap = 0; s.p.log = []; lag = h; const waiting = s.wait;
  step(s, h); if (!s.out && !s.win) { if (!waiting) route.push([s.p.x, s.p.y, isBack(s.p.rate, s.p.fs)]); tape.push(s.p, from); } view.react(s, from);
  if (!demo) { if (!s.out && !s.win) { music(s.id, s.t, isBack(s.p.rate, s.p.fs)); buzz(s.p.rate); } else buzz(0); }
  for (const e of s.ev) { if (e.k === 'shoji' && !calm) slow = 16; if (!demo) { if (e.k === 'flap') wing(e.back); else play(e); } }
  if (demo && (s.win > 120 || s.t > DEMOS[s.id].length * 5 + 160)) { const keep = tape; load((s.id + 1) % LEVELS.length); tape = keep; }
  if (mode === 'play' && s.win === 100) clear();
}
export function resize() { const r = root.getBoundingClientRect(); if (r.width) { view.fit(r.width, r.height); if (mode === 'title') { view.lift = innerWidth > innerHeight ? Math.round(170 / view.k) : Math.round(r.height * 0.62 / view.k); if (view.H - view.lift < 200 && innerWidth > innerHeight) view.lift = Math.max(70, view.H - 215); } else view.lift = 0; } }

function hud() {
  $('#h-stage').textContent = `${s.id + 1} ${t(...s.lv.name)}`; $('#h-time').textContent = time(s.clock); $('#h-star').textContent = `★ ${s.got}/${s.stars.length}`;
  let q = ''; for (const g of s.lv.signs) if (s.p.x >= g.x - 20 && s.p.x < g.x + 620) q = g[lang]; if (s.win) q = ''; if (q !== signText) $('#sign').textContent = signText = q;
  $('#pad').classList.toggle('back', isBack(s.p.rate, s.p.fs)); $('#pad').classList.toggle('down', !!hold); gauge.draw(s.p.rate, s.p.fs, s.p.filter);
}
export function frame(now) {
  const dt = Math.min(100, now - last); last = now; if (!s) return;
  if (mode === 'play' || mode === 'title') { acc += dt; let n = 0; while (acc >= 1000 / 60 - 0.5 && n++ < 6) { acc -= 1000 / 60; tick(); } acc = Math.max(0, acc); }
  view.draw(s, { calm, hold: lag });
  if (mode === 'title') { logoAt = Math.min(1, logoAt + dt / 700); const e = 1 - (1 - logoAt) ** 3, key = lang + Math.round(e * 34) + document.fonts.check('16px DotGothic16', 'オリハネ'); if (key !== logoKey) drawLogo($('#logo'), lang, e); logoKey = key; tape.draw(tapeCv, innerWidth); } else hud();
}
const KEYS = ['Space', 'ArrowUp', 'KeyA', 'KeyW', 'KeyZ', 'KeyX', 'Enter'];
addEventListener('keydown', e => {
  if (root.hidden || e.metaKey || e.ctrlKey) return; if (e.code === 'KeyP' || e.code === 'Escape') { if (mode === 'play' || mode === 'pause') pause(); return; }
  if (e.code === 'KeyR' && mode === 'play') return begin(s.id); if (mode !== 'play' || !KEYS.includes(e.code) || (e.target.closest?.('button,a') && ['Space', 'Enter'].includes(e.code))) return; e.preventDefault(); hold = 1; if (!e.repeat) tap = 1; wake();
});
addEventListener('keyup', e => { if (KEYS.includes(e.code)) hold = 0; }); addEventListener('blur', () => { hold = 0; pause(true); });
// 画面のどこを押しても羽ばたく
for (const b of [cv, $('#pad')]) { b.onpointerdown = e => { if (mode !== 'play' || e.button) return; e.preventDefault(); b.setPointerCapture(e.pointerId); hold = tap = 1; cv.focus({ preventScroll: true }); wake(); }; b.onpointerup = b.onpointercancel = () => { hold = 0; }; b.oncontextmenu = e => e.preventDefault(); }
$('#start').onclick = () => begin(0); $('#b-retry').onclick = () => begin(s.id); $('#b-pause').onclick = () => pause();
$('#b-guide').onclick = e => { view.guide = !view.guide; e.currentTarget.setAttribute('aria-pressed', view.guide); cv.focus({ preventScroll: true }); };
export const leave = () => { pause(true); buzz(0); };
// 確認と撮影用
export const debug = { get tape() { return tape; }, get s() { return s; }, view, gauge, get route() { return route; }, get mode() { return mode; }, hud, clear, freeze() { mode = 'frozen'; }, set hold(v) { hold = v; }, frozenTick() { tick(true); view.draw(s, { calm: false, hold }); hud(); } };

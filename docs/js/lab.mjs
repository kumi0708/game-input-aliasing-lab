// ラボ。5つの実験
import { level, fold, isBack } from './core.mjs';
import { C, canvas, text, poly, bird, ANCHOR, bayer, scene, mod } from './art.mjs';
import { count, alias, twins } from './pad.mjs';
import { HI, LO, SEC, tones, lowpass, decimate, restore, spectrogram } from './dsp.mjs';
import { output, wing } from './audio.mjs';
import { $, t, lang, calm } from './dom.mjs';
const root = $('#lab'); let tab = 'pad', run = () => {}, onKey = null, stop = () => {};
const TABS = [['pad', '連射パッド', 'Turbo pad'], ['mash', 'あなたの連打', 'Your mashing'], ['fold', '折り紙グラフ', 'Paper graph'], ['fan', '扇風機', 'Fan'], ['wave', '音と重力波', 'Sound and gravity']];
const set = { rate: 40, fs: 60, duty: 50, saved: 0, boost: 5, f2: 40, s2: 60, rps: 20, blades: 3, fps: 60, sig: 'rise' };

export function open(sub) {
  stop(); stop = () => {}; onKey = null; tab = TABS.some(q => q[0] === sub) ? sub : 'pad';
  root.innerHTML = `<h1 class="sr">${t('ラボ', 'Lab')}</h1><div class="tabs">${TABS.map(([k, a, b]) => `<button data-tab="${k}" ${k === tab ? 'aria-current="true"' : ''}>${t(a, b)}</button>`).join('')}</div><div class="bench"><div><div class="glass"><canvas id="lab-cv"></canvas></div><div class="legend" id="legend"></div></div><div class="side" id="side"></div></div>`;
  for (const b of root.querySelectorAll('[data-tab]')) b.onclick = () => { history.replaceState(null, '', '#/lab/' + b.dataset.tab); open(b.dataset.tab); $(`[data-tab=${b.dataset.tab}]`, root).focus(); };
  ({ pad: padLab, mash: mashLab, fold: foldLab, fan: fanLab, wave: waveLab })[tab]();
}
export const frame = now => run(now);
const slider = (k, ja, en, min, max, step = 1, unit = '') => `<div class="field"><label for="f-${k}"><span>${t(ja, en)}</span><output id="o-${k}">${set[k]}${unit}</output></label><input type="range" id="f-${k}" data-k="${k}" data-unit="${unit}" min="${min}" max="${max}" step="${step}" value="${set[k]}"></div>`;
const choice = (k, list) => `<div class="row">${list.map(([v, a, b]) => `<button data-set="${k}" data-v="${v}">${t(a, b)}</button>`).join('')}</div>`;
/** スライダーとボタンを set の値へつなぐ */
function bind(fn) {
  const sync = () => { for (const i of root.querySelectorAll('input[data-k]')) { i.value = set[i.dataset.k]; $('#o-' + i.dataset.k).textContent = set[i.dataset.k] + i.dataset.unit; } for (const b of root.querySelectorAll('[data-set]')) b.setAttribute('aria-pressed', String(set[b.dataset.set]) === b.dataset.v); fn(); };
  for (const i of root.querySelectorAll('input[data-k]')) i.oninput = () => { set[i.dataset.k] = +i.value; sync(); };
  for (const b of root.querySelectorAll('[data-set]')) b.onclick = () => { set[b.dataset.set] = isNaN(+b.dataset.v) ? b.dataset.v : +b.dataset.v; sync(); }; sync();
}
const legend = list => { $('#legend').innerHTML = list.map(([c, a, b]) => `<span><i style="background:${c}"></i>${t(a, b)}</span>`).join(''); };
const setup = (w, h, label) => { const cv = $('#lab-cv'); cv.width = w; cv.height = h; cv.setAttribute('role', 'img'); cv.setAttribute('aria-label', label); const g = cv.getContext('2d'); g.imageSmoothingEnabled = false; return g; };
const verdict = (big, small, back) => { const v = $('#v'); v.className = 'verdict' + (back ? ' back' : ''); v.innerHTML = `${big}<small>${small}</small>`; };
const num = v => +v.toFixed(1);
/** 1秒60回に揃えて fn を呼ぶ */
const ticker = fn => { let last = 0, acc = 0; return now => { acc += Math.min(100, now - last); last = now; while (acc >= 1000 / 60 - 0.5) { acc -= 1000 / 60; fn(); } acc = Math.max(0, acc); }; };

// ---- 1. 連射パッド
function drawPad(g, x, y, on, back) {
  const R = (a, b, w, h, c) => { g.fillStyle = c; g.fillRect(x + a, y + b, w, h); }; R(4, 5, 116, 54, 'rgba(27,33,72,.25)'); R(-1, -1, 118, 56, C.ink); R(0, 0, 116, 54, '#ece4d2'); R(0, 0, 116, 3, '#fff'); R(0, 48, 116, 6, '#b9b3a6'); R(4, 10, 108, 34, '#3a3f66'); R(4, 10, 108, 2, C.ink);
  R(14, 21, 22, 8, C.ink); R(21, 14, 8, 22, C.ink); R(15, 22, 20, 3, '#5a6090'); R(43, 28, 10, 4, '#8a8fb4'); R(56, 28, 10, 4, '#8a8fb4');
  for (const [cx, a] of [[80, 0], [99, on]]) { const d = a ? 2 : 0; g.fillStyle = C.ink; g.fillRect(x + cx - 8, y + 19, 17, 17); g.fillStyle = a ? (back ? C.shuL : '#ff8a6a') : '#b02d1c'; g.fillRect(x + cx - 7, y + 20 + d, 15, 15 - d); g.fillStyle = a ? '#fff' : C.shu; g.fillRect(x + cx - 6, y + 21 + d, 13, 5); }
  if (on) for (const [a, b] of [[86, 4], [99, 1], [111, 5]]) R(a, b - 12, 2, 7, C.gold);
}
function padLab() {
  const W = 640, H = 372, g = setup(W, H, t('連射の信号と、ゲームが読み取った信号', 'Turbo signal and what the game reads')), sc = scene('morning'); let clock = 0, look = 0, lift = 0;
  $('#side').innerHTML = `<h2>${t('連射パッドを、最速にする', 'Turn the turbo all the way up')}</h2><p>${t('ゲームは、決まった瞬間にだけボタンを見る。あいだに何回押しても気づかない。', 'The game looks at the button only at fixed instants. Anything in between goes unseen.')}</p><p class="verdict" id="v" role="status"></p>${choice('rate', [[30, '30連射', '30/s'], [40, '40連射', '40/s'], [50, '50連射', '50/s'], [60, '60連射', '60/s']])}${slider('rate', '1秒の連射数', 'Presses per second', 1, 120)}${slider('duty', '押している時間の割合', 'Time held down', 10, 90, 5, '%')}<h3>${t('対策', 'Fixes')}</h3>${choice('fs', [[60, '毎秒60回読む', 'Read at 60'], [120, '120回', '120'], [240, '240回', '240']])}${choice('saved', [[0, '今の状態を見る', 'Look at the state'], [1, '押した回数をためる', 'Keep a press counter']])}`;
  legend([[C.ai, '本当の信号', 'Real signal'], [C.ink, '読み取りの瞬間', 'Read instants'], [C.shu, 'ゲームが見た信号', 'What the game sees']]); let got = 0;
  bind(() => { got = count(set.rate, set.fs, set.duty / 100, !!set.saved); const back = !set.saved && isBack(set.rate, set.fs) && got < set.rate - 0.5; verdict(t(`${set.rate}連射 → ${num(got)}連射`, `${set.rate}/s → ${num(got)}/s`), set.saved ? t('回数を数えておけば、いつ読んでも正しい', 'With a counter, it is right whenever you read it') : t(`折り返しは ${set.fs / 2}連射から`, `Folding starts at ${set.fs / 2}/s`), back); });
  const X0 = 24, SPAN = 0.2, PX = (W - 48) / SPAN; run = ticker(() => {
    clock += 1 / 60 / 14; const fs = set.fs, d = set.duty / 100, ph = s => 0.13 + s * set.rate, back = !set.saved && isBack(set.rate, fs);
    g.drawImage(sc.sky, 0, 200, 480, 150, 0, 0, W, 150); g.drawImage(sc.layers[3].im, 0, 58); g.drawImage(sc.layers[3].im, 480, 58); g.fillStyle = C.paper; g.fillRect(0, 148, W, H); g.fillStyle = C.ink; g.fillRect(0, 148, W, 2);
    const now = clock, start = now - SPAN * 0.78, xOf = s => X0 + (s - start) * PX; drawPad(g, 34, 48, level(ph(now), d), back);
    // 鳥は、数えられた回数だけ羽ばたき、その分だけ浮く
    look += got / 60; lift += (got / 60 - lift) * 0.06; const by = 124 - Math.min(1, lift) * 96; g.fillStyle = C.ink; g.fillRect(400, 14, 2, 122); for (let i = 0; i <= 6; i++) { g.fillRect(394, 134 - i * 19, 8, 1); if (i % 3 === 0) text(g, i * 10, 390, 134 - i * 19, C.ink, 16, C.paper, 1); } const im = bird({ look, back }); g.drawImage(im, 470 - ANCHOR[0] * 2, by - ANCHOR[1] * 2 + 10, im.width * 2, im.height * 2); g.fillStyle = back ? C.shu : C.ai; for (let x = 404; x < 440; x += 6) g.fillRect(x, by + 9, 4, 2); text(g, num(got), 576, 66, back ? C.shuD : C.aiD, 48); text(g, t('ゲームが数えた', 'counted'), 576, 106, C.ink, 16);
    const A = [188, 236], B = [296, 344]; text(g, t('連射パッド', 'Turbo pad'), X0, 170, C.aiD, 16, null, 0); text(g, t('ゲーム', 'Game'), X0, 278, C.shuD, 16, null, 0);
    g.save(); g.beginPath(); g.rect(X0, 150, xOf(now) - X0, H); g.clip(); let was = null;
    for (let x = X0; x <= xOf(now); x++) { const v = level(ph(start + (x - X0) / PX), d); g.fillStyle = C.ai; if (v) { g.fillStyle = '#cfe6f8'; g.fillRect(x, A[0], 1, A[1] - A[0]); g.fillStyle = C.ai; } g.fillRect(x, v ? A[0] : A[1] - 2, 1, 3); if (was !== null && was !== v) g.fillRect(x, A[0], 2, A[1] - A[0]); was = v; }
    const first = Math.ceil(start * fs) - 1; for (let i = first; i / fs <= now; i++) { const x = Math.round(xOf(i / fs)), nx = Math.round(xOf(Math.min(now, (i + 1) / fs))), v = level(ph(i / fs), d), pv = level(ph((i - 1) / fs), d); g.fillStyle = '#c9b88e'; for (let y = A[1] + 6; y < B[0] - 4; y += 5) g.fillRect(x, y, 1, 3); g.fillStyle = C.ink; g.fillRect(x - 3, (v ? A[0] : A[1] - 2) - 2, 7, 7); g.fillStyle = '#fff'; g.fillRect(x - 1, (v ? A[0] : A[1] - 2), 3, 3);
      if (set.saved) { const n = Math.floor(ph(i / fs)) - Math.floor(ph((i - 1) / fs)); for (let k = 0; k < n; k++) { g.fillStyle = C.ink; g.fillRect(x - 5, B[1] - 14 - k * 13, 11, 11); g.fillStyle = C.gold; g.fillRect(x - 4, B[1] - 13 - k * 13, 9, 9); } g.fillStyle = C.shu; g.fillRect(x, B[1], nx - x, 2); }
      else { if (v) { g.fillStyle = '#fbd3c2'; g.fillRect(x, B[0], nx - x, B[1] - B[0]); } g.fillStyle = C.shu; g.fillRect(x, v ? B[0] : B[1] - 2, nx - x + 1, 3); if (v !== pv) g.fillRect(x, B[0], 2, B[1] - B[0]); if (v && !pv) { g.fillStyle = C.ink; poly(g, [[x - 5, B[0] - 12], [x + 6, B[0] - 12], [x + 0.5, B[0] - 4]], C.shuD); } } }
    g.restore(); g.fillStyle = C.gold; g.fillRect(xOf(now), 154, 2, H - 166); text(g, t('1/14 の速さで表示', 'shown 14× slower'), W - 12, H - 12, C.ink, 16, null, 1);
  });
}

// ---- 2. あなたの連打
function mashLab() {
  const W = 640, H = 360, g = setup(W, H, t('連打の速さと、数えられた速さ', 'Your mashing speed and the counted speed')), sc = scene('morning'); let times = [], phase = 0, on = 0, hits = [], rate = 0, seen = 0, y = 300, tick = 0, look = 0, top = 0; const trail = [];
  $('#side').innerHTML = `<h2>${t('Aを連打して、鳥を上げる', 'Mash A to lift the bird')}</h2><p>${t('1回押すと、連射装置が何倍にも増やす。がんばるほど上がる……のは、30まで。', 'A booster multiplies every press. The harder you mash, the higher it goes… until 30.')}</p><button id="mash">A</button><p class="verdict" id="v" role="status"></p>${choice('boost', [[1, '×1', '×1'], [3, '×3', '×3'], [5, '×5', '×5'], [8, '×8', '×8']])}<p id="top"></p>`;
  legend([[C.ai, '表：速いほど上がる', 'Front: faster is higher'], [C.shu, '裏：速いほど下がる', 'Back: faster is lower']]); bind(() => {});
  const b = $('#mash'), press = () => { times.push(performance.now()); b.classList.add('down'); wing(isBack(rate, 60)); }, up = () => b.classList.remove('down'); b.onpointerdown = e => { e.preventDefault(); press(); }; b.onpointerup = b.onpointerleave = b.onpointercancel = up; onKey = (e, down) => { if (!['Space', 'KeyA', 'KeyZ', 'Enter'].includes(e.code) || (e.target.closest?.('button') && e.target !== b && e.code !== 'KeyA')) return; e.preventDefault(); if (down && !e.repeat) press(); if (!down) up(); };
  const step = ticker(() => {
    const now = performance.now(); tick++; times = times.filter(q => now - q < 1000); const own = times.length > 1 && now - times.at(-1) < 450 ? (times.length - 1) / ((times.at(-1) - times[0]) / 1000 || 1) : 0; if (times.length > 4) top = Math.max(top, own);
    rate += (Math.min(119, own * set.boost) - rate) * 0.12; if (rate < 0.3) rate = 0; phase += rate / 60; const v = level(phase); if (v && !on) hits.push(tick); on = v; hits = hits.filter(q => tick - q < 60); seen += (hits.length - seen) * 0.15; look = phase;
    const back = isBack(rate, 60), ty = 306 - fold(rate, 60) / 30 * 236; y += (ty - y) * 0.12; trail.push([y, back]); if (trail.length > 150) trail.shift();
    g.drawImage(sc.sky, 0, 60, 480, 400, 0, 0, W, 330); g.drawImage(sc.sun, 470, 40); for (const l of [sc.layers[0], sc.layers[1], sc.layers[3], sc.layers[4]]) for (let x = -mod(tick * l.par * 3 | 0, 480); x < W; x += 480) g.drawImage(l.im, x, 330 - l.im.height - l.up); for (let x = -mod(tick * 3, 480); x < W; x += 480) g.drawImage(sc.ground, x, 324);
    for (let i = 0; i <= 3; i++) { const yy = 306 - i * 78.6; g.fillStyle = 'rgba(27,33,72,.45)'; for (let x = 44; x < W; x += 12) g.fillRect(x, yy, 5, 1); text(g, i * 10, 24, yy, C.ink, 16); }
    trail.forEach(([a, q], i) => { if (i % 5) return; g.fillStyle = q ? C.shu : C.ai; g.fillRect(300 - (trail.length - i) * 2, a, 4, 4); });
    const im = bird({ look, back, tilt: (ty - y) * 0.006 }); g.drawImage(im, 320 - ANCHOR[0] * 2, y - ANCHOR[1] * 2, im.width * 2, im.height * 2);
    if (tick % 6 === 0) { verdict(t(`${Math.round(rate)}回 → ${Math.round(fold(rate, 60))}回`, `${Math.round(rate)}/s → ${Math.round(fold(rate, 60))}/s`), t(`あなたの指 ${num(own)}回/秒 × ${set.boost}`, `Your finger ${num(own)}/s × ${set.boost}`), back); $('#top').textContent = top ? t(`自己最高 ${num(top)}回/秒`, `Your best: ${num(top)}/s`) : t('スペースキーでも連打できる', 'Space works too'); }
  }); run = step;
}

// ---- 3. 折り紙グラフ
function foldLab() {
  const W = 640, H = 400, g = setup(W, H, t('折り目で折った数直線', 'A number line folded at the fold frequency')); let open = 1, goal = 0, F = set.s2, dots = [];
  $('#side').innerHTML = `<h2>${t('数の帯を、山折り谷折り', 'Fold the number line')}</h2><p>${t('0から120までの帯を、読み取り回数の半分のところで折っていく。同じ高さに重なった数は、ゲームには区別できない。', 'Fold a strip from 0 to 120 at every half of the read rate. Numbers that land at the same height look identical to the game.')}</p><p class="verdict" id="v" role="status"></p>${slider('f2', '1秒の連射数', 'Presses per second', 0, 120)}${slider('s2', '1秒の読み取り回数', 'Reads per second', 24, 240, 2)}<div class="row"><button id="flat">${t('紙を広げる', 'Unfold')}</button></div>`;
  legend([[C.ai, '表', 'Front'], [C.shu, '裏', 'Back'], [C.gold, '実際に読み取って数えた結果', 'Actually sampled and counted'], [C.ink, '同じに見える数', 'Indistinguishable numbers']]);
  bind(() => { const tw = twins(set.f2, set.s2, 120); verdict(t(`${set.f2} → ${num(fold(set.f2, set.s2))}`, `${set.f2} → ${num(fold(set.f2, set.s2))}`), tw.length > 1 ? t(`${tw.join('・')} は、どれも同じに見える`, `${tw.join(', ')} all look the same`) : t('重なる数はない', 'Nothing overlaps'), isBack(set.f2, set.s2)); dots = []; for (let f = 5; f < 120; f += 10) dots.push([f, count(f, set.s2, 0.5, false, 6)]); });
  $('#flat').onclick = e => { goal = goal ? 0 : 1; e.currentTarget.textContent = goal ? t('紙を折る', 'Fold') : t('紙を広げる', 'Unfold'); };
  const L = 52, B = H - 48, PW = W - L - 24, K = PW / 120; run = ticker(() => {
    open += (goal - open) * 0.06; F += (set.s2 - F) * 0.15; const lift = 1 - open, X = f => L + f * K, Y = f => B - (fold(f, F) * K * 0.98 * lift + open * 120), back = isBack(set.f2, set.s2);
    g.fillStyle = C.paper; g.fillRect(0, 0, W, H); g.fillStyle = '#eadfc4'; for (let f = 0; f <= 120; f += 10) { g.fillRect(X(f), 20, 1, B - 20); if (f * K < B - 20) g.fillRect(L, B - f * K * 0.98, PW, 1); } g.fillStyle = C.ink; g.fillRect(L - 2, 20, 2, B - 18); g.fillRect(L - 2, B, PW + 8, 2);
    for (let f = 0; f <= 120; f += 20) text(g, f, X(f), B + 16, C.ink, 16, null); for (let f = 20; f * K < B - 30; f += 20) if (lift > 0.9) text(g, f, L - 8, B - f * K * 0.98, C.ink, 16, null, 1); text(g, t('本当の連射', 'Real'), W - 20, B + 36, C.ink, 16, null, 1); text(g, t('数えられた連射', 'Counted'), 6, 10, C.ink, 16, null, 0);
    for (let x = 0; x < PW; x++) { const y = Math.round(Y(x / K)); g.fillStyle = 'rgba(27,33,72,.16)'; g.fillRect(L + x + 5, y - 10, 1, 34); }
    for (let x = 0; x < PW; x++) { const f = x / K, y = Math.round(Y(f)), b = isBack(f, F), q = fold(f, F) / (F / 2), lit = (b ? 0.25 : 0.75) + (b ? 0.6 : 0.35) * q * lift; for (let k = -15; k < 15; k++) { g.fillStyle = k < -13 || k > 12 ? '#fffaf0' : b ? (lit > bayer(x, k & 3) ? C.shu : C.shuD) : lit > bayer(x, k & 3) ? C.ai : C.aiD; g.fillRect(L + x, y + k, 1, 1); } if (Math.round(f * 10) % 100 < 2) { g.fillStyle = '#fffaf0'; g.fillRect(L + x, y - 12, 1, 6); } }
    for (let f = 10; f < 120; f += 10) text(g, f, X(f), Y(f) + 2, '#fffaf0', 16, null);
    if (lift > 0.95) { for (const [f, n] of dots) { const x = X(f) | 0, y = B - n * K * 0.98 | 0; g.fillStyle = C.ink; g.fillRect(x - 4, y - 4, 9, 9); g.fillStyle = C.gold; g.fillRect(x - 3, y - 3, 7, 7); } const y = Y(set.f2) | 0; g.fillStyle = C.ink; for (let x = L; x < W - 20; x += 8) g.fillRect(x, y, 4, 2); for (const f of twins(set.f2, set.s2, 120)) { g.fillStyle = C.ink; g.fillRect(X(f) - 8, y - 7, 17, 17); g.fillStyle = '#fff'; g.fillRect(X(f) - 6, y - 5, 13, 13); } }
    const x = X(set.f2), y = Y(set.f2); g.fillStyle = back ? C.shu : C.ai; g.fillRect(x - 4, y - 3, 9, 9); const im = bird({ look: performance.now() / 1000 * Math.min(12, fold(set.f2, set.s2)), back }); g.drawImage(im, Math.round(x - ANCHOR[0]), Math.round(y - 42 - ANCHOR[1]));
  });
}

// ---- 4. 扇風機
function fanLab() {
  const W = 640, H = 380, g = setup(W, H, t('目で見た扇風機と、撮影した扇風機', 'A fan by eye and on camera')); let a = 0, shot = 0, due = 0; const blur = canvas(200, 200);
  $('#side').innerHTML = `<h2>${t('回っているのに、止まる', 'Spinning, yet standing still')}</h2><p>${t('カメラが撮るのは、1コマごとの一瞬。そのあいだに羽根がちょうど1枚分進むと、同じ形が並ぶ。', 'A camera records one instant per frame. If the blades advance by exactly one blade in between, every frame looks the same.')}</p><p class="verdict" id="v" role="status"></p>${choice('rps', [[18.5, '逆に回る', 'Backwards'], [20, '止まる', 'Frozen'], [21, 'ゆっくり回る', 'Slow motion']])}${slider('rps', '1秒の回転数', 'Turns per second', 0, 60, 0.5)}${slider('blades', '羽根の枚数', 'Blades', 2, 6)}${choice('fps', [[24, '24コマ/秒', '24 fps'], [30, '30コマ/秒', '30 fps'], [60, '60コマ/秒', '60 fps']])}`;
  legend([[C.aiL, '羽根', 'Blades'], [C.shu, '目印を付けた1枚', 'One marked blade']]);
  bind(() => {
    const deg = num(set.rps * 360 / set.fps), v = alias(set.rps * set.blades, set.fps) / set.blades, s = Math.abs(v) < 0.01, big = set.rps === 0 ? t('止まっている', 'Not spinning') : s ? t('止まって見える', 'Looks frozen') : v < 0 ? t(`逆に毎秒${num(-v)}回転`, `Backwards at ${num(-v)}/s`) : t(`前に毎秒${num(v)}回転`, `Forwards at ${num(v)}/s`); verdict(big, t(`1コマで ${deg}° 進む（羽根の間隔 ${num(360 / set.blades)}°）`, `${deg}° per frame (blade spacing ${num(360 / set.blades)}°)`), v < 0 || s);
    const q = blur.getContext('2d'); q.clearRect(0, 0, 200, 200); for (let y = 0; y < 200; y++) for (let x = 0; x < 200; x++) { const d = Math.hypot(x - 100, y - 100); if (d < 90 && d > 14 && bayer(x, y) < 0.32 + set.blades * 0.07) { q.fillStyle = d > 84 ? C.ai : C.aiL; q.fillRect(x, y, 1, 1); } }
  });
  const body = (cx, cy) => { g.fillStyle = 'rgba(27,33,72,.2)'; g.fillRect(cx - 50, 336, 116, 10); g.fillStyle = C.ink; g.fillRect(cx - 9, cy + 60, 18, 130); g.fillRect(cx - 54, 324, 108, 16); g.fillStyle = '#e6d9bd'; g.fillRect(cx - 7, cy + 60, 14, 128); g.fillRect(cx - 52, 326, 104, 12); g.fillStyle = '#fffaf0'; g.fillRect(cx - 7, cy + 60, 5, 128); g.fillRect(cx - 52, 326, 104, 3); };
  const cage = (cx, cy) => { g.fillStyle = C.ink; for (let i = 0; i < 720; i++) { const q = i / 720 * 6.2832; for (const r of [101, 102, 62]) g.fillRect(cx + Math.cos(q) * r | 0, cy + Math.sin(q) * r | 0, r > 100 ? 2 : 1, r > 100 ? 2 : 1); } g.fillStyle = 'rgba(27,33,72,.35)'; for (let i = 0; i < 24; i++) for (let r = 18; r < 100; r += 2) g.fillRect(cx + Math.cos(i * 0.2618) * r | 0, cy + Math.sin(i * 0.2618) * r | 0, 1, 1); for (const [r, c] of [[17, C.ink], [15, '#fffaf0'], [9, C.gold]]) poly(g, Array.from({ length: 14 }, (_, i) => [cx + Math.cos(i * 0.4488) * r, cy + Math.sin(i * 0.4488) * r]), c); };
  const blades = (cx, cy, ang) => { for (let i = 0; i < set.blades; i++) { const o = ang + i / set.blades * 6.2832, w = Math.min(0.62, 2.6 / set.blades), p = (d, r) => [cx + Math.cos(o + d) * r, cy + Math.sin(o + d) * r], edge = [p(0, 10), p(-w * 0.55, 46), p(-w * 0.8, 74), p(-w * 0.3, 90), p(w * 0.5, 88), p(w * 0.75, 60)]; poly(g, edge.map(([x, y]) => [cx + (x - cx) * 1.03, cy + (y - cy) * 1.03]), C.ink); poly(g, edge, i ? C.aiL : C.shuL); poly(g, [p(0, 10), p(w * 0.05, 90), p(w * 0.5, 88), p(w * 0.75, 60)], i ? C.ai : C.shu); } };
  run = ticker(() => {
    a += set.rps / 60; due += set.fps / 60; if (due >= 1) { due -= 1; shot += set.rps / set.fps; }
    g.fillStyle = '#dff2e4'; g.fillRect(0, 0, W / 2, H); g.fillStyle = '#ffe9c6'; g.fillRect(W / 2, 0, W / 2, H); g.fillStyle = '#c9b48c'; g.fillRect(0, 330, W, 50); g.fillStyle = '#dcc89e'; g.fillRect(0, 330, W, 3); for (let x = 0; x < W; x += 40) g.fillRect(x, 330, 1, 50);
    text(g, t('目で見ると', 'By eye'), 160, 24, C.ink, 32); text(g, t(`カメラ ${set.fps}コマ/秒`, `Camera, ${set.fps} fps`), 480, 24, C.ink, 32);
    body(160, 160); if (set.rps > 3) g.drawImage(blur, 60, 60); else blades(160, 160, a * 6.2832); cage(160, 160); body(480, 160); blades(480, 160, shot * 6.2832); cage(480, 160);
    g.fillStyle = C.ink; g.fillRect(W / 2 - 1, 0, 3, H); for (const [x, y, w, h] of [[330, 48, 20, 3], [330, 48, 3, 20], [610, 48, 20, 3], [627, 48, 3, 20], [330, 352, 20, 3], [330, 335, 3, 20], [610, 352, 20, 3], [627, 335, 3, 20]]) g.fillRect(x, y, w, h); g.fillStyle = due < 0.5 ? '#e2303f' : '#7a1a1c'; g.fillRect(612, 58, 8, 8);
  });
}

// ---- 5. 音と重力波
const made = {};
function prepare(sig) {
  if (made[sig]) return made[sig]; const raw = tones[sig](), lp = lowpass(3500), back = lowpass(3900), bad = decimate(raw), good = decimate(raw, lp), CW = 176, CH = 300;
  const pic = (a, rate, h, top) => { const s = spectrogram(a, rate, CW, h, top), c = canvas(CW, h), g = c.getContext('2d'), im = g.createImageData(CW, h), col = ['#1b2148', '#2a3f8c', '#1f7fd6', '#7cc4f2', '#ffe596', '#ffffff'].map(q => [1, 3, 5].map(i => parseInt(q.slice(i, i + 2), 16))); for (let y = 0; y < h; y++) for (let x = 0; x < CW; x++) { const v = Math.max(0, Math.min(0.999, (s[(h - 1 - y) * CW + x] - 0.3) * 1.55)) * 5, i = v | 0, q = col[i + (v - i > bayer(x, y) ? 1 : 0)], o = (y * CW + x) * 4; im.data.set([...q, 255], o); } g.putImageData(im, 0, 0); return c; };
  return (made[sig] = { raw, bad: restore(bad, back), good: restore(good, back), pics: [pic(raw, HI, CH, 8000), pic(bad, LO, CH / 2, 4000), pic(good, LO, CH / 2, 4000)] });
}
function waveLab() {
  const W = 640, H = 380, g = setup(W, H, t('元の音、そのまま標本化した音、フィルターを通した音', 'Original, plainly sampled, and filtered sound')); let d, src = null, at = 0, who = -1;
  $('#side').innerHTML = `<h2 id="head"></h2><p id="about"></p>${choice('sig', [['rise', 'のぼる音', 'Rising tone'], ['merge', '合体する星', 'Merging stars']])}<p class="verdict" id="v" role="status"></p><div class="row"><button data-p="0">${t('▶ 元の音', '▶ Original')}</button><button data-p="1">${t('▶ そのまま', '▶ Sampled')}</button><button data-p="2">${t('▶ フィルターあり', '▶ Filtered')}</button></div><p>${t('音が出る。音量に注意。', 'This plays sound. Mind the volume.')}</p>`;
  legend([[C.aiL, '弱い音', 'Quiet'], [C.goldL, '強い音', 'Loud'], [C.shu, '折り目（4,000 Hz）', 'Fold (4,000 Hz)']]); const halt = () => { try { src?.stop(); } catch { /* 停止済み */ } src = null; who = -1; }; stop = halt;
  bind(() => { halt(); d = prepare(set.sig); const r = set.sig === 'rise'; $('#head').textContent = r ? t('のぼる音が、折れて下がる', 'A rising tone folds and falls') : t('ノイズが、信号のふりをする', 'Noise that poses as signal'); $('#about').textContent = r ? t('200 Hzから7,600 Hzまで上がる音を、1秒に8,000回だけ記録する。4,000 Hzを超えた分は、下がる音に化ける。', 'A tone rising from 200 to 7,600 Hz, recorded only 8,000 times a second. Everything above 4,000 Hz turns into a falling tone.') : t('だんだん高くなる信号（重力波を模した音）に、測りたくない高い音が混ざっている。そのまま記録すると、その音が信号の近くへ折り返す。', 'A chirp modelled on a gravitational wave, plus an unwanted high tone. Recorded as is, that tone folds down right next to the signal.'); verdict(t('消すなら、記録する前', 'Filter before you record'), t('折り返した後では、本物と見分けられない', 'Once folded, it cannot be told from the real thing')); });
  for (const b of root.querySelectorAll('[data-p]')) b.onclick = () => { const i = +b.dataset.p, { ac, bus } = output(); if (!ac) { verdict(t('音がオフ', 'Sound is off'), t('右上の「音 オフ」を押すと聞ける', 'Turn it on at the top right')); return; } halt(); const a = [d.raw, d.bad, d.good][i], buf = ac.createBuffer(1, a.length, HI); buf.copyToChannel(a, 0); src = ac.createBufferSource(); src.buffer = buf; const v = ac.createGain(); v.gain.value = 0.22; src.connect(v).connect(bus); src.start(); at = ac.currentTime; who = i; const me = src; src.onended = () => { if (src === me) who = -1; }; run.ac = ac; };
  const names = [t('元の音', 'Original'), t('そのまま記録', 'Sampled as is'), t('フィルターあり', 'Filtered first')]; run = () => {
    g.fillStyle = C.paper; g.fillRect(0, 0, W, H); for (let i = 0; i < 3; i++) { const p = d.pics[i], x = 56 + i * 194, y = 340 - p.height; g.fillStyle = 'rgba(27,33,72,.22)'; g.fillRect(x + 4, y + 4, p.width, p.height); g.fillStyle = C.ink; g.fillRect(x - 2, y - 2, p.width + 4, p.height + 4); g.drawImage(p, x, y); text(g, names[i], x + 88, y - 16, i === 1 ? C.shuD : C.ink, 16, null); if (who === i) { const u = (run.ac.currentTime - at) / SEC; if (u >= 0 && u <= 1) { g.fillStyle = C.shuL; g.fillRect(x + u * p.width, y, 2, p.height); } } }
    g.fillStyle = C.shu; for (let x = 50; x < W - 14; x += 10) g.fillRect(x, 189, 6, 2); for (const [f, y] of [['8k', 42], ['4k', 190], ['0', 338]]) text(g, f, 48, y, C.ink, 16, null, 1); text(g, t('時間 →', 'time →'), W - 12, 364, C.ink, 16, null, 1);
    // 折り紙のように、上半分が下へ折れることを示す矢印
    g.fillStyle = C.shu; for (let i = 0; i < 40; i += 2) { const q = i / 40 * Math.PI, xx = 247 + Math.sin(q) * 10, yy = 150 + i; g.fillRect(xx - 6 | 0, yy, 2, 2); } poly(g, [[236, 190], [248, 190], [242, 198]], C.shu);
  };
}
addEventListener('keydown', e => { if (!root.hidden && onKey) onKey(e, true); }); addEventListener('keyup', e => { if (!root.hidden && onKey) onKey(e, false); });

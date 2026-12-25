// 羽ばたきの読み取りと飛行の物理。画面にも音にも依存しない
export const FPS = 60, MAX = 60, HOVER = 15, STRONG = 30;
export const BODY = { w: 12, h: 10 }, TOP = 12, FLOOR = 240;
const SLEW = 0.625, GRAVITY = 0.2, DRAG = 0.1, KICK = 0.8;

/** 羽ばたき1回は「前半ON・後半OFF」の信号。ボタンの連打と同じ形 */
export const level = (phase, duty = 0.5) => (phase - Math.floor(phase) < duty ? 1 : 0);
/** 折り返しの式。ゲームの物理では使わず、表示と検算だけに使う */
export const fold = (f, fs) => Math.abs(f - fs * Math.round(f / fs));
/** 奇数回だけ折り返していれば裏。裏では、速くするほど遅く数えられる */
export const isBack = (f, fs) => f > 0 && Math.ceil(f / (fs / 2)) % 2 === 0;

/** 1/60秒のあいだに訪れる読み取りを順に行い、OFF→ON を見つけた回数を返す */
export function sample(p, rate, fs, filter = false) {
  const from = p.phase, d = rate / FPS; let n = 0;
  while (p.next < 1) {
    const at = from + d * p.next, on = filter && rate > fs / 2 ? 0 : level(at);
    if (on && !p.on) n++;
    p.log?.push([p.next, on, on && !p.on]);
    p.on = on; p.look = at; p.next += FPS / fs;
  }
  p.next -= 1; p.phase = from + d; return n;
}

export function createState(lv, id = 0) {
  return { lv, id, clock: 0, t: 0, broken: lv.shoji.map(() => 0), stars: lv.stars.map(() => 0), got: 0, cp: 0, wait: 45, out: 0, win: 0, crumples: 0, beats: 0, counted: 0, flaps: 0, ev: [], p: spawn(lv, 0) };
}
function spawn(lv, i) { const c = lv.cps[i]; return { x: c.x, y: c.y, vy: 0, rate: HOVER, phase: 0, look: 0, next: 0, on: 0, fs: zoneAt(lv, c.x).fs, filter: false }; }
export const clone = s => ({ ...s, p: { ...s.p }, broken: s.broken.slice(), stars: s.stars.slice(), ev: [] });

const OPEN = { fs: 60, kind: 'open' };
export const zoneAt = (lv, x) => lv.zones.find(z => x >= z.a && x < z.b) ?? OPEN;
export const speed = rate => 1.6 + rate / 50;

/** 柱の先はとがっている。先端から taper の間は、幅を細くして当てる */
export function hitsPillar(q, x, y) {
  const reach = (depth) => depth > 0 && Math.abs(x - q.x) < Math.min(1, (depth + 1) / (q.taper + 1)) * q.w / 2 + BODY.w / 2 - 2;
  return reach(q.top - (y - BODY.h / 2)) || reach(y + BODY.h / 2 - q.bottom);
}

/** 飛行だけを1フレーム進める。予測線もこの関数で描く */
export function fly(lv, p, hold) {
  const z = zoneAt(lv, p.x);
  p.rate = Math.max(0, Math.min(MAX, p.rate + (hold ? SLEW : -SLEW)));
  p.fs = z.fs; p.filter = z.kind === 'filter';
  const n = sample(p, p.rate, p.fs, p.filter);
  p.vy += GRAVITY - DRAG * p.vy - n * KICK;
  p.y += p.vy; p.x += speed(p.rate);
  const roof = lv.sky && p.x > lv.sky ? -900 : TOP;
  if (p.y < roof) { p.y = roof; p.vy = Math.max(0, p.vy); }
  if (p.y > FLOOR - BODY.h / 2) { p.y = FLOOR - BODY.h / 2; p.vy = Math.min(0, p.vy); }
  return n;
}

export function step(s, hold) {
  const { lv, p } = s; s.ev = []; s.t++; s.flaps = 0;
  if (s.win) { s.win++; return s; }
  if (s.out) { if (++s.out > 58) { s.p = spawn(lv, s.cp); s.wait = 45; s.out = 0; s.broken = s.broken.map((b, i) => (lv.shoji[i].x > lv.cps[s.cp].x ? 0 : b)); s.ev.push({ k: 'retry' }); } return s; }
  if (s.wait) { s.wait--; p.phase += p.rate / FPS; p.look = p.phase; p.on = level(p.phase); return s; }
  s.clock++;
  const was = isBack(p.rate, p.fs), fs = p.fs, filter = p.filter, whole = Math.floor(p.phase);
  s.flaps = fly(lv, p, hold); s.counted += s.flaps; s.beats += Math.floor(p.phase) - whole;
  if (s.flaps) s.ev.push({ k: 'flap', back: isBack(p.rate, p.fs) });
  if (fs !== p.fs || filter !== p.filter) s.ev.push({ k: 'zone', fs: p.fs, filter: p.filter });
  else if (was !== isBack(p.rate, p.fs)) s.ev.push({ k: 'fold', back: !was });
  for (const q of lv.pillars) if (Math.abs(q.x - p.x) < 30 && hitsPillar(q, p.x, p.y)) return crumple(s, 'pillar');
  lv.shoji.forEach((q, i) => {
    if (s.out || s.broken[i] || p.x + BODY.w / 2 < q.x - 5 || p.x - BODY.w / 2 > q.x + 5 || p.y < q.y || p.y > q.y + q.h) return;
    if (p.rate > STRONG) { s.broken[i] = s.t; s.ev.push({ k: 'shoji', i, y: p.y }); } else crumple(s, 'shoji');
  });
  if (s.out) return s;
  lv.stars.forEach((q, i) => { if (!s.stars[i] && Math.abs(q.x - p.x) < 15 && Math.abs(q.y - p.y) < 15) { s.stars[i] = 1; s.got++; s.ev.push({ k: 'star', i }); } });
  if (lv.cps[s.cp + 1] && p.x >= lv.cps[s.cp + 1].x) { s.cp++; s.ev.push({ k: 'cp', i: s.cp }); }
  if (p.x >= lv.goal) { s.win = 1; s.ev.push({ k: 'win' }); }
  return s;
}
function crumple(s, why) { s.out = 1; s.crumples++; s.why = why; s.ev.push({ k: 'hit', why }); return s; }

/** 今の押し方を続けたときの軌跡。本番と同じ fly を先に進めるだけ */
export function predict(s, hold, n = 54) {
  const p = { ...s.p, log: null }, list = [];
  for (let i = 0; i < n; i++) { fly(s.lv, p, hold); list.push({ x: p.x, y: p.y, back: isBack(p.rate, p.fs), strong: p.rate > STRONG }); }
  return list;
}

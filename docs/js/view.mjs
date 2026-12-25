// ゲーム画面を低い解像度で描き、整数倍に拡大する
import { FLOOR, STRONG, predict, isBack, zoneAt } from './core.mjs';
import { C, ANCHOR, mod, rng, bayer, scene, dawn, drawProp, pinwheel, drawPillar, drawShoji, drawStar, bird, ball, poly, text } from './art.mjs';
import { t } from './dom.mjs';
const DEPTH = 44;

export class View {
  constructor(cv) { this.cv = cv; this.g = cv.getContext('2d'); this.fx = []; this.trail = []; this.cam = 0; this.camY = 0; this.shake = 0; this.guide = true; this.dawn = 0; this.spin = 0; this.fade = 0; }
  /** 要素の大きさに合わせ、にじまない整数倍率を選ぶ */
  fit(w, h) {
    const d = Math.min(3, devicePixelRatio || 1), k = Math.max(1, Math.floor(Math.min(w * d / (w < h ? 300 : 480), h * d / 290)));
    this.W = Math.ceil(w * d / k); this.H = Math.ceil(h * d / k); this.cv.width = this.W; this.cv.height = this.H; this.k = k / d;
    this.cv.style.width = this.W * this.k + 'px'; this.cv.style.height = this.H * this.k + 'px';
  }
  get base() { return Math.round(this.lift ? this.H - this.lift : this.H > this.W ? this.H * 0.56 : Math.max(this.H - DEPTH - (this.H - 290) * 0.35, 246)); }
  target(s) { return s.p.x - this.W * (this.anchor ?? (this.H > this.W ? 0.17 : 0.27)); }
  reset(s) {
    this.fx = []; this.trail = []; this.cam = this.target(s); this.camY = 0; this.shake = 0; this.dawn = 0; this.fade = 0; this.burst = []; this.told = -99;
    const r = rng(s.id * 31 + 5), lv = s.lv; this.props = []; for (let x = 40; x < lv.goal + 900; x += 30 + r() * 80) if (!lv.pillars.some(q => Math.abs(q.x - x) < 34)) this.props.push({ x: x | 0, k: r() * 90 | 0, wheel: r() < 0.16 });
  }
  /** 1フレームぶんの物理が進んだあとに呼ぶ */
  react(s, before) {
    const p = s.p, back = isBack(p.rate, p.fs), rnd = Math.random; this.spin = p.look;
    this.cam += (this.target(s) - this.cam) * (s.out ? 0.03 : s.ev.some(e => e.k === 'retry') ? 1 : 0.25); if (s.ev.some(e => e.k === 'retry')) { this.trail = []; this.fade = 12; }
    const up = s.lv.sky && p.x > s.lv.sky ? Math.min(0, p.y - 110) : 0; this.camY += (up - this.camY) * 0.12; this.dawn += ((p.fs === 120 ? 1 : 0) - this.dawn) * 0.02;
    // 小さい点は本当の羽ばたき、羽根は数えられた羽ばたき
    if (!s.out && !s.wait && !s.win) {
      for (let i = Math.floor(before) + 1; i <= Math.floor(p.phase); i++) this.trail.push({ x: p.x - 14, y: p.y + 7, t: s.t, back }); for (let i = 0; i < s.flaps; i++) this.trail.push({ x: p.x - 14, y: p.y, t: s.t, back, big: 1 }); while (this.trail[0] && s.t - this.trail[0].t > 150) this.trail.shift();
    }
    const puff = (x, y, n, cols, sp, g = 0.05) => { for (let i = 0; i < n; i++) { const a = rnd() * 6.283, v = (0.3 + rnd()) * sp; this.fx.push({ k: 'chip', x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 0.6, g, c: cols[i % cols.length], r: 2 + rnd() * 4, a: rnd() * 6, w: (rnd() - 0.5) * 0.4, life: 30 + rnd() * 40 }); } };
    for (const e of s.ev) {
      if (e.k === 'shoji') { const q = s.lv.shoji[e.i]; for (let i = 0; i < 46; i++) this.fx.push({ k: 'chip', x: q.x + rnd() * 10, y: e.y + (rnd() - 0.5) * 60, vx: 1.5 + rnd() * 4.2, vy: (rnd() - 0.5) * 4, g: 0.045, c: ['#fffaf0', '#fff', '#e6dcc6', '#ffd9a8', '#a8713f'][i % 5], r: 2 + rnd() * 6, a: rnd() * 6, w: (rnd() - 0.5) * 0.5, life: 50 + rnd() * 40 }); this.fx.push({ k: 'ring', x: q.x, y: e.y, life: 20, max: 20, c: C.shu }); this.shake = 8; this.burst[e.i] = e.y; }
      if (e.k === 'star') { const q = s.lv.stars[e.i]; puff(q.x, q.y, 22, [C.gold, C.goldL, '#fff'], 2.4); this.fx.push({ k: 'ring', x: q.x, y: q.y, life: 24, max: 24, c: C.gold }); }
      if (e.k === 'hit') { puff(p.x, p.y, 18, ['#fffaf0', '#d8c49c', C.aiL], 2); this.shake = 10; this.wreck = { x: p.x, y: p.y, vx: 0.4, vy: -2.6, a: 0 }; this.fx.push({ k: 'text', s: t('くしゃっ', 'Crumple!'), x: p.x, y: p.y - 26, life: 46, c: C.ink }); }
      if (e.k === 'fold' && !p.filter && s.t - (this.told ?? -99) > 50) { this.told = s.t; this.fx.push({ k: 'ring', x: p.x, y: p.y, life: 16, max: 16, c: e.back ? C.shu : C.ai }, { k: 'text', s: t('折り返し', 'Fold'), x: p.x + 6, y: p.y - 30, life: 40, c: e.back ? C.shuD : C.aiD }); }
      if (e.k === 'cp') puff(p.x, FLOOR - 50, 16, [C.gold, C.shuL, '#fff'], 1.8);
      if (e.k === 'win') puff(p.x, p.y, 90, [C.ai, C.shu, C.gold, '#fff', C.aiL, C.shuL], 5);
    }
    if (s.out) { const w = this.wreck; w.vy += 0.16; w.x += w.vx; w.y += w.vy; w.a += 0.12; if (w.y > FLOOR - 9) { w.y = FLOOR - 9; w.vy *= -0.4; w.vx *= 0.8; } }
    for (const f of this.fx) { f.life--; if (f.k === 'chip') { f.x += f.vx; f.y += f.vy; f.vy += f.g; f.vx *= 0.97; f.vy *= 0.98; f.a += f.w; } if (f.k === 'text') f.y -= 0.3; } this.fx = this.fx.filter(f => f.life > 0); if (this.shake > 0) this.shake--; if (this.fade > 0) this.fade--;
  }

  draw(s, opt = {}) {
    const { g, W, H } = this; if (!W) return;
    const th = s.lv.theme, sc = scene(th), base = this.base, X = Math.round(this.cam), upto = opt.upto ?? 9, sh = opt.calm ? 0 : this.shake, sx = Math.round(Math.sin(s.t * 2.1) * sh * 0.4), sy = Math.round(Math.cos(s.t * 1.7) * sh * 0.4), cy = Math.round(this.camY), dy = base - FLOOR - cy;
    g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.imageSmoothingEnabled = false; g.fillStyle = sc.top; g.fillRect(0, 0, W, H);
    const tile = (im, off, y) => { for (let x = -mod(Math.round(off), im.width); x < W; x += im.width) g.drawImage(im, x, Math.round(y)); };
    tile(sc.sky, this.cam * 0.02, base - sc.sky.height - cy * 0.12); if (this.dawn > 0.01) { g.globalAlpha = this.dawn; tile(dawn(), 0, base - 460 - cy * 0.05); g.globalAlpha = 1; }
    g.drawImage(sc.sun, Math.round(W * (this.sunAt ?? 0.66) - sc.sun.width / 2), Math.round(base - 196 - sc.sun.height / 2 - cy * 0.1));
    for (const l of sc.layers) tile(l.im, this.cam * l.par + (opt.calm ? 0 : (l.drift ?? 0) * s.t), base - l.im.height - l.up - cy * (l.par + 0.12));
    if (upto < 1) { tile(sc.ground, this.cam, base - 4 - cy); return; }
    g.setTransform(1, 0, 0, 1, sx - X, sy + dy); const seen = (x, m = 60) => x > X - m && x < X + W + m, top = -dy - 6;
    for (const q of this.props) if (seen(q.x)) { if (q.wheel) pinwheel(g, q.x, FLOOR - 62, 17, this.spin + q.k, undefined, 62); else drawProp(g, th, q.k, q.x, FLOOR + 1); }
    this.zones(s, X, top); s.lv.cps.forEach((c, i) => i && seen(c.x) && this.lantern(c.x, i <= s.cp)); if (seen(s.lv.goal, 120)) this.goal(s.lv.goal, s.t);
    if (upto > 1) {
      for (const q of s.lv.pillars) if (seen(q.x)) drawPillar(g, s.lv.kind, q, top, FLOOR + 2);
      s.lv.shoji.forEach((q, i) => seen(q.x) && drawShoji(g, q, s.p.rate > STRONG, s.broken[i] ? s.t - s.broken[i] + 1 : 0, this.burst[i] ?? q.y + q.h / 2, s.t));
      s.lv.stars.forEach((q, i) => seen(q.x) && drawStar(g, q.x, q.y, s.t, s.stars[i]));
    }
    g.setTransform(1, 0, 0, 1, sx, sy); tile(sc.ground, this.cam, base - 4 - cy); g.fillStyle = sc.bottom; g.fillRect(-9, base + 145 - cy, W + 18, H); g.setTransform(1, 0, 0, 1, sx - X, sy + dy);
    if (upto > 2) this.bird(s);
    if (upto > 3) { if (this.guide && !s.out && !s.win) this.path(s, opt.hold ?? 0); this.sparks(); }
    g.setTransform(1, 0, 0, 1, 0, 0); if (this.fade) { g.fillStyle = C.paper; for (let y = 0; y < H; y += 4) for (let x = (y & 4); x < W; x += 8) { const n = Math.ceil(this.fade / 3); g.fillRect(x, y, n * 2, n); } }
  }

  /** 数え方の変わる区間 */
  zones(s, X, top) {
    const g = this.g, W = this.W, h = FLOOR - top;
    for (const z of s.lv.zones) {
      if (z.b < X - 60 || z.a > X + W + 60) continue; const a = Math.max(z.a, X - 10), b = Math.min(z.b, X + W + 10);
      if (z.kind === 'filter') {
        g.fillStyle = 'rgba(255,253,246,.62)'; g.fillRect(a, top, b - a, h); for (let x = Math.floor(a / 26) * 26; x < b; x += 26) { if (x < a) continue; g.fillStyle = 'rgba(255,255,255,.75)'; g.fillRect(x, top, 2, h); g.fillStyle = 'rgba(110,130,170,.17)'; g.fillRect(x + 2, top, 7, h); g.fillRect(x + 9, top, 5, h * 0.7); }
        g.fillStyle = '#7a4a2c'; g.fillRect(a, 4, b - a, 5); g.fillStyle = '#c98f58'; g.fillRect(a, 4, b - a, 2);
      } else if (z.fs === 40) { g.fillStyle = 'rgba(120,40,170,.3)'; g.fillRect(a, top, b - a, h); g.fillStyle = 'rgba(216,160,255,.5)'; for (let i = 0; i < 26; i++) { const x = z.a + mod(i * 97 - s.t * 0.4, z.b - z.a), y = top + mod(i * 61, h); if (x > a && x < b) g.fillRect(x | 0, y, 5, 1); } }
      const c = z.kind === 'filter' ? '#fff' : z.fs === 40 ? '#d89cff' : C.goldL; for (const x of [z.a, z.b]) { g.fillStyle = C.ink; g.fillRect(x - 1, top, 3, h); g.fillStyle = c; for (let y = Math.floor(top / 10) * 10; y < FLOOR; y += 10) g.fillRect(x, y, 1, 6); }
      this.plaque(z.a + 44, 40, z.kind === 'filter' ? t('濾紙', 'FILTER') : z.fs, z.kind === 'filter' ? t('30まで', 'max 30') : t('回/秒', 'reads/s'), z.kind === 'filter' ? C.aiD : z.fs === 40 ? '#7a2fb0' : C.goldD);
    }
  }
  /** 吊り下げた木札 */
  plaque(x, y, a, b, color) { const g = this.g; g.fillStyle = C.ink; g.fillRect(x - 22, y - 60, 1, 40); g.fillRect(x + 22, y - 60, 1, 40); g.fillStyle = 'rgba(27,33,72,.25)'; g.fillRect(x - 28, y - 18, 64, 50); g.fillStyle = C.ink; g.fillRect(x - 32, y - 22, 64, 50); g.fillStyle = C.paper; g.fillRect(x - 31, y - 21, 62, 48); g.fillStyle = color; g.fillRect(x - 31, y - 21, 62, 3); text(g, a, x, y - 5, color, String(a).length < 4 && +a ? 32 : 16, null); text(g, b, x, y + 17, C.ink, 16, null); }
  lantern(x, lit) { const g = this.g; g.fillStyle = C.ink; g.fillRect(x - 2, FLOOR - 74, 4, 74); g.fillRect(x - 2, FLOOR - 74, 24, 3); g.fillStyle = '#a8713f'; g.fillRect(x - 1, FLOOR - 73, 2, 73); if (lit) { g.fillStyle = 'rgba(255,214,120,.28)'; for (let r = 26; r > 12; r -= 6) poly(g, Array.from({ length: 10 }, (_, i) => [x + 18 + Math.cos(i * 0.628) * r, FLOOR - 52 + Math.sin(i * 0.628) * r]), 'rgba(255,214,120,.16)'); } g.fillStyle = C.ink; g.fillRect(x + 9, FLOOR - 68, 19, 32); g.fillStyle = lit ? '#ffcf5a' : '#e6dcc6'; g.fillRect(x + 10, FLOOR - 64, 17, 24); g.fillStyle = lit ? '#fff3c4' : '#fffaf0'; g.fillRect(x + 12, FLOOR - 64, 5, 24); g.fillStyle = lit ? C.shu : '#b9ab8e'; for (let i = 0; i < 5; i++) g.fillRect(x + 10, FLOOR - 61 + i * 5, 17, 1); }
  /** ゴールの鳥居 */
  goal(x, tick) { const g = this.g, y = this.camY < -60 ? this.camY + 150 : FLOOR, h = 176; g.fillStyle = 'rgba(27,33,72,.22)'; g.fillRect(x - 30, y - h + 20, 9, h); g.fillRect(x + 36, y - h + 20, 9, h); for (const [a, b, w, hh, c, l] of [[-38, 14, 9, h - 14, C.shu, C.shuL], [28, 14, 9, h - 14, C.shuD, C.shu], [-46, 34, 92, 8, C.shu, C.shuL], [-58, 6, 116, 11, C.shu, C.shuL], [-62, 0, 124, 6, C.ink, '#3b4580']]) { g.fillStyle = C.ink; g.fillRect(x + a - 1, y - h + b - 1, w + 2, hh + 2); g.fillStyle = c; g.fillRect(x + a, y - h + b, w, hh); g.fillStyle = l; g.fillRect(x + a, y - h + b, w > 20 ? w : 3, w > 20 ? 2 : hh); } for (let i = 0; i < 6; i++) { const u = x - 26 + i * 11, v = y - h + 42 + Math.round(Math.sin(tick * 0.06 + i) * 1.4); g.fillStyle = C.ink; g.fillRect(u - 1, v - 1, 7, 15); g.fillStyle = [C.paper, C.goldL][i & 1]; g.fillRect(u, v, 5, 13); } }

  bird(s) {
    const g = this.g, p = s.p;
    for (const q of this.trail) { const a = s.t - q.t; if (a < 2) continue; g.globalAlpha = Math.max(0, 1 - a / 150); if (q.big) { const x = q.x | 0, y = q.y | 0; poly(g, [[x - 7, y - 5], [x + 5, y - 1], [x + 1, y + 4]], C.ink); poly(g, [[x - 6, y - 4], [x + 4, y - 1], [x + 1, y + 3]], q.back ? C.shu : C.ai); g.fillStyle = '#fff'; g.fillRect(x - 3, y - 2, 4, 1); } else { g.fillStyle = q.back ? C.shuD : C.aiD; g.fillRect(q.x | 0, (q.y | 0) + 4, 2, 2); } } g.globalAlpha = 1;
    if (s.out) { ball(g, Math.round(this.wreck.x), Math.round(this.wreck.y), this.wreck.a); return; }
    const back = isBack(p.rate, p.fs), x = Math.round(p.x + (s.win ? Math.min(200, s.win * 2.4) : 0)), y = Math.round(p.y - (s.win ? s.win * 0.5 : 0));
    // 本当の羽の速さは、扇形の残像で見せる
    if (p.rate > 6) { const n = p.rate / 60; g.fillStyle = back ? 'rgba(255,120,60,.5)' : 'rgba(60,150,230,.5)'; for (let yy = -26; yy < 22; yy++) for (let xx = -24; xx < 4; xx++) { const d = Math.hypot(xx - 2, yy + 4); if (d > 9 && d < 25 && bayer(x + xx, y + yy) < n * (0.75 - Math.abs(d - 19) / 14)) g.fillRect(x + xx, y + yy, 1, 1); } }
    const im = bird({ look: p.look, back, tilt: Math.max(-0.5, Math.min(0.5, p.vy * 0.16)) }); g.drawImage(im, x - ANCHOR[0], y - ANCHOR[1]);
    if (s.wait && s.wait % 16 < 9) { g.fillStyle = C.white; for (const [a, b] of [[-26, -26], [22, -26], [-26, 20], [22, 20]]) g.fillRect(x + a, y + b, 5, 2); }
  }
  /** 今の押し方を続けたときの道すじ。薄い線は逆の押し方 */
  path(s, hold) { const g = this.g; for (const h of [1 - hold, hold]) predict(s, h).forEach((q, i) => { if (i % 4 !== 3) return; const main = h === hold, n = main ? 3 : 2; g.globalAlpha = (main ? 1 : 0.42) * (1 - i / 80); g.fillStyle = C.ink; if (main) g.fillRect((q.x + 14 | 0) - 1, (q.y | 0) - 1, n + 2, n + 2); g.fillStyle = q.back ? C.shu : main ? '#8fd4ff' : C.ai; g.fillRect(q.x + 14 | 0, q.y | 0, n, n); }); g.globalAlpha = 1; }
  sparks() {
    const g = this.g; for (const f of this.fx) {
      if (f.k === 'chip') { const r = f.r, a = f.a, q = Math.abs(Math.cos(a * 1.7)) * 0.7 + 0.3; poly(g, [[f.x + Math.cos(a) * r, f.y + Math.sin(a) * r * q], [f.x + Math.cos(a + 2.2) * r, f.y + Math.sin(a + 2.2) * r * q], [f.x + Math.cos(a + 4) * r, f.y + Math.sin(a + 4) * r * q]], f.life < 10 && f.life & 1 ? C.white : f.c); }
      if (f.k === 'ring') { const u = 1 - f.life / f.max, r = 8 + u * 34; g.fillStyle = f.c; const n = 26; for (let i = 0; i < n; i++) g.fillRect(f.x + Math.cos(i / n * 6.283) * r | 0, f.y + Math.sin(i / n * 6.283) * r | 0, u < 0.5 ? 3 : 2, u < 0.5 ? 3 : 2); }
      if (f.k === 'text') { g.globalAlpha = Math.min(1, f.life / 12); text(g, f.s, f.x, f.y, f.c, 16, C.paper); g.globalAlpha = 1; }
    }
  }
}
export { zoneAt };

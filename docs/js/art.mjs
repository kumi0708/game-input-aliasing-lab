// 紙の世界はすべてコードから作る（画像ファイルは読み込まない）
export const C = { ink: '#1b2148', paper: '#fdf4e0', white: '#ffffff', ai: '#1f7fd6', aiL: '#7cc4f2', aiD: '#12509c', shu: '#f0562b', shuL: '#ffa66b', shuD: '#b02d1c', gold: '#f2b632', goldL: '#ffe596', goldD: '#b87414', grey: '#b9b3a6' };
export function canvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
export function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = Math.imul(a ^ (a >>> 15), a | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
export const mod = (a, b) => ((a % b) + b) % b;
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map(v => (v + 0.5) / 16);
export const bayer = (x, y) => BAYER[(y & 3) * 4 + (x & 3)];
const hash = (x, y = 0) => { let h = Math.imul(x, 374761393) + Math.imul(y, 668265263); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
const u32 = (h, a = 255) => { const n = parseInt(h.slice(1), 16); return (a << 24 | (n & 255) << 16 | (n >> 8 & 255) << 8 | n >> 16) >>> 0; };
const ramp = s => s.split(' ').map(h => u32(h));
const mix = (a, b, t) => '#' + [1, 3, 5].map(i => Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - t) + parseInt(b.slice(i, i + 2), 16) * t).toString(16).padStart(2, '0')).join('');
/** fn(x, y) → 色(u32)、または [階調, 明るさ0〜1]。階調の境目は4×4のディザでつなぐ */
function paint(w, h, fn) {
  const c = canvas(w, h), g = c.getContext('2d'), im = g.createImageData(w, h), d = new Uint32Array(im.data.buffer);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const q = fn(x, y); if (!q) continue;
    if (typeof q === 'number') { d[y * w + x] = q; continue; }
    const r = q[0], v = Math.max(0, Math.min(0.9999, q[1])) * (r.length - 1), i = v | 0; d[y * w + x] = r[i + (v - i > bayer(x, y) ? 1 : 0)];
  }
  g.putImageData(im, 0, 0); return c;
}

// ---------------------------------------------------------------- 折り紙の面
/** にじまない多角形。1行ずつ塗る */
export function poly(g, pts, color) {
  g.fillStyle = color; let lo = Infinity, hi = -Infinity; for (const p of pts) { lo = Math.min(lo, p[1]); hi = Math.max(hi, p[1]); }
  for (let y = Math.floor(lo); y <= hi; y++) {
    const yy = y + 0.5, xs = []; for (let i = 0; i < pts.length; i++) { const a = pts[i], b = pts[(i + 1) % pts.length]; if ((a[1] <= yy) !== (b[1] <= yy)) xs.push(a[0] + (yy - a[1]) / (b[1] - a[1]) * (b[0] - a[0])); }
    xs.sort((a, b) => a - b); for (let i = 0; i + 1 < xs.length; i += 2) { const x = Math.round(xs[i]), w = Math.round(xs[i + 1]) - x; if (w > 0) g.fillRect(x, y, w, 1); }
  }
}
export function silhouette(src, color) { const c = canvas(src.width, src.height), g = c.getContext('2d'); g.drawImage(src, 0, 0); g.globalCompositeOperation = 'source-in'; g.fillStyle = color; g.fillRect(0, 0, c.width, c.height); return c; }
/** 絵のまわりに縁をつける */
function outline(src, color = C.ink) { const c = canvas(src.width, src.height), g = c.getContext('2d'), s = silhouette(src, color); for (const [x, y] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) g.drawImage(s, x, y); g.drawImage(src, 0, 0); return c; }

// ---------------------------------------------------------------- 和柄。値は線の強さ
const PATTERN = {
  seigaiha: (x, y, r = 16) => { for (let row = Math.floor((y + r) / (r / 2)); ; row--) { const cy = row * r / 2, cx = mod(x + (row & 1 ? r : 0), r * 2) - r, d = Math.hypot(cx, y - cy); if (d < r) return d % (r / 3) < 1.15 ? 1 : 0; if (cy < y - r) return 0; } },
  asanoha: (x, y, s = 24) => { const b = y / (s * 0.866), a = x / s - b / 2; let u = mod(a, 1), v = mod(b, 1); if (u + v > 1) { u = 1 - u; v = 1 - v; } const w = 1 - u - v, e = 0.05; return Math.min(u, v, w) < e || (Math.abs(u - v) < e && w >= u) || (Math.abs(v - w) < e && u >= v) || (Math.abs(u - w) < e && v >= u) ? 1 : 0; },
  ichimatsu: (x, y, s = 12) => ((Math.floor(x / s) + Math.floor(y / s)) & 1),
  uroko: (x, y, s = 16) => (mod(x + (Math.floor(y / s) & 1) * s / 2, s) > s / 2 - mod(y, s) / 2 && mod(x + (Math.floor(y / s) & 1) * s / 2, s) < s / 2 + mod(y, s) / 2 ? 1 : 0),
  yagasuri: (x, y) => { const c = Math.floor(x / 12), u = Math.abs(mod(x, 12) - 5.5), k = mod(y + (c & 1 ? 12 : 0) - u, 24); return u < 0.6 ? 0.4 : k < 12 ? 1 : 0; },
};

// ---------------------------------------------------------------- 景色
const W = 480;
const waves = (seed, base, amp) => { const r = rng(seed), k = [1, 2, 3, 5].map((n, i) => [n, amp / (i + 1.3), r() * 6.28]); return x => k.reduce((s, [n, a, p]) => s + a * Math.sin(x / W * 6.2832 * n + p), base); };
/** ちぎった紙を1枚。上端に白い繊維、その後ろに影 */
function torn(h, edge, r, shade, white = '#fff8ea') {
  const P = u32(white), top = Array.from({ length: W }, (_, x) => Math.round(h - edge(x) + (hash(x >> 1, 7) - 0.5) * 2.4 + (hash(x >> 3, 3) - 0.5) * 2)), band = Array.from({ length: W }, (_, x) => 1 + hash(x >> 1, 91) * 2.4);
  return paint(W, h, (x, y) => { const d = y - top[x], s = y - top[mod(x - 3, W)]; if (d < 0) return s > -5 && bayer(x, y) < 0.36 + s * 0.05 ? u32(C.ink, 78) : 0; return d < band[x] ? P : [r, shade(x, y, d)]; });
}
/** 面の折れた山。左は光、右は影 */
function mountains(h, list, r, white) {
  const at = x => { let best = null; for (const p of list) for (const o of [-W, 0, W]) { const u = x - p.x - o, y = p.h - Math.abs(u) * (u < 0 ? p.l : p.r); if (!best || y > best.y) best = { y, u, p }; } return best; };
  const cols = Array.from({ length: W }, (_, x) => at(x));
  return torn(h, x => Math.max(2, cols[x].y), r, (x, y, d) => {
    const { u, p } = cols[x], down = y - (h - p.h), zig = ((down * 0.55 + 14 * Math.abs(mod(down / 34, 2) - 1)) - 6) * 0.5, light = u < zig, sub = light ? (u < zig - down * 0.42 ? 0.6 : 0.86) : (u > zig + down * 0.5 ? 0.12 : 0.34);
    return p.snow && down < p.snow + 7 * Math.abs(mod(u / 9, 2) - 1) ? (light ? 1 : 0.94) : sub * 0.86 + (hash(x, y) - 0.5) * 0.04;
  }, white);
}
/** 絵巻物の「霞」。丸い帯を重ねる */
function kasumi(h, seed, r, n) {
  const q = rng(seed), bars = []; for (let i = 0; i < n; i++) { const x = q() * W, y = 22 + q() * (h - 48); for (let j = 0; j < 3; j++) bars.push([x + (q() - 0.5) * 80, y + j * 11, 36 + q() * 60]); }
  const inside = (x, y) => { let m = 99; for (const [cx, cy, hw] of bars) { let dx = Math.abs(mod(x - cx + W / 2, W) - W / 2); dx = Math.max(0, dx - hw); m = Math.min(m, Math.hypot(dx, y - cy) - 7); } return m; };
  return paint(W, h, (x, y) => { const d = inside(x, y); if (d <= 0) return [r, d > -1.6 ? 1 : 0.62 - y / h * 0.35 + (hash(x, y) > 0.985 ? 0.5 : 0)]; return inside(x - 2, y - 4) <= 0 && bayer(x, y) < 0.42 ? u32(C.ink, 60) : 0; });
}
function disc(rad, r, lines) { const n = rad * 2 + 8; return paint(n, n, (x, y) => { const dx = x - n / 2 + 0.5, dy = y - n / 2 + 0.5, d = Math.hypot(dx, dy) + (hash(Math.atan2(dy, dx) * 26 | 0, 5) - 0.5) * 1.6; if (d > rad) return Math.hypot(dx - 2, dy - 3) < rad + 0.5 && bayer(x, y) < 0.4 ? u32(C.ink, 60) : 0; if (d > rad - 2) return u32('#fff8ea'); return [r, 0.55 - dy / rad * 0.3 + (lines ? PATTERN.asanoha(x, y, 28) * 0.28 : 0)]; }); }

const R = {
  morning: { sky: ramp('#fff3d2 #ffe9c6 #e6f1dc #bfe6e6 #93d3ea #6bbbe2'), sun: ramp('#c9341f #e84a2b #f76f45 #ffa274'), cloud: ramp('#f6ead2 #fffaf0 #ffffff'), a: ramp('#3b78a8 #5a9cc4 #8cc4dc #bfe2e6 #f4fbf4'), b: ramp('#1d7f7c #2a9a8e #46b59d #74cdb0'), c: ramp('#4f9a3c #6fb548 #98cc58 #c4e07a'), d: ramp('#195b6c #22737c #2f8f8c #58b09c'), g: ramp('#8a4a2c #b46a38 #d8924a #f0bd72') },
  maple: { sky: ramp('#fff0c4 #ffe0ae #ffc9a0 #f9a99c #e98ca4 #c77bb0'), sun: ramp('#f2b632 #ffd468 #ffeaa6 #fffbe6'), cloud: ramp('#f3b04a #ffdc8a #fff3c4'), a: ramp('#6b3f86 #8b559c #b077ae #d6a2bc #fbe4d2'), b: ramp('#8e2446 #b0304a #cf4a4e #ea7a60'), c: ramp('#a81f2c #cf3029 #e8562f #f98a48'), d: ramp('#6a1f4a #84294e #a43a52 #c8605e'), g: ramp('#4a2348 #66305a #8a466a #b66a7c') },
  night: { sky: ramp('#a65a9e #6d489c #41388e #282a78 #171c5a #0d1140'), sun: ramp('#e6cf96 #f6e6b6 #fff6d8 #ffffff'), cloud: ramp('#3b3a94 #5550ae #8d7fd0'), a: ramp('#1d2468 #2b3384 #3f489e #6169b8 #a9a6dc'), b: ramp('#2d2270 #40308a #5a42a0 #c9a04a'), c: ramp('#0f3a6a #15507e #1f6d92 #d8b050'), d: ramp('#12184e #1b2262 #293078 #e0b64e'), g: ramp('#10133c #1a1f54 #2a2f70 #dcae48') },
  dawn: { sky: ramp('#fffbe0 #fff0b4 #ffdc8e #ffc08a #f39aa8 #8f8fd6') },
};
const SKY_H = 460, cache = new Map();
const sky = (r, star) => paint(W, SKY_H, (x, y) => { const v = (SKY_H - y) / SKY_H; if (star && v > 0.3 && hash(x, y) > 0.9975) return u32(hash(y, x) > 0.5 ? '#ffe596' : '#c9c4f4'); return [r, v * 1.02 + (hash(x * 3 + (y >> 2), y >> 1) - 0.5) * 0.035]; });
/** 奥から順に並べた背景。par は視差、up は地面からの高さ */
export function scene(th) {
  if (cache.has(th)) return cache.get(th); const r = R[th], n = th === 'night', white = n ? '#a9a6dc' : '#fff8ea';
  const peaks = { morning: [{ x: 300, h: 168, l: 0.95, r: 1.02, snow: 34 }, { x: 90, h: 100, l: 1.1, r: 0.9 }, { x: 420, h: 92, l: 0.9, r: 1.2 }, { x: 190, h: 86, l: 1.2, r: 1 }], maple: [{ x: 120, h: 130, l: 0.8, r: 0.9 }, { x: 250, h: 104, l: 0.9, r: 0.8 }, { x: 400, h: 144, l: 1.1, r: 1 }], night: [{ x: 60, h: 118, l: 1, r: 0.8 }, { x: 220, h: 150, l: 1.2, r: 1.1, snow: 22 }, { x: 370, h: 108, l: 0.8, r: 1 }] }[th];
  const pb = { morning: 'seigaiha', maple: 'yagasuri', night: 'asanoha' }[th], pc = { morning: 'uroko', maple: 'asanoha', night: 'seigaiha' }[th], gold = (v, on) => (n ? (on ? 1 : Math.min(0.62, v)) : v + on * 0.24);
  const out = {
    sky: sky(r.sky, n), sun: disc(n ? 34 : th === 'maple' ? 52 : 44, r.sun, !n), top: '#' + (r.sky.at(-1) & 255).toString(16).padStart(2, '0') + (r.sky.at(-1) >> 8 & 255).toString(16).padStart(2, '0') + (r.sky.at(-1) >> 16 & 255).toString(16).padStart(2, '0'),
    layers: [
      { im: kasumi(150, 11 + th.length, r.cloud, n ? 4 : 5), par: 0.06, up: 150, drift: 0.05 },
      { im: mountains(180, peaks, r.a, white), par: 0.13, up: 0 },
      { im: kasumi(80, 29 + th.length, r.cloud, 2), par: 0.2, up: 56, drift: 0.09 },
      { im: torn(120, waves(5 + th.length, 74, 20), r.b, (x, y, d) => gold(0.66 - d * 0.006, PATTERN[pb](x, y)), white), par: 0.32, up: 0 },
      { im: torn(90, waves(17 + th.length, 40, 15), r.c, (x, y, d) => gold(0.72 - d * 0.01, PATTERN[pc](x, y)), white), par: 0.56, up: 0 },
    ],
    ground: torn(150, () => 146, r.g, (x, y, d) => (d < 12 ? gold(0.78, 0) : d < 14 ? 0 : gold(0.5 - d * 0.003, d < 38 ? PATTERN.ichimatsu(x, y - 18, 12) * (n ? (bayer(x, y) < 0.3 ? 1 : 0) : 0.9) : 0)), white),
    bottom: { morning: '#8a4a2c', maple: '#4a2348', night: '#10133c' }[th],
  };
  cache.set(th, out); return out;
}
let dawnSky; export const dawn = () => (dawnSky ??= sky(R.dawn.sky, false));

// ---------------------------------------------------------------- 小物
const props = new Map();
/** 道ばたの折り紙。k で形と色が変わる */
export function drawProp(g, th, k, x, y) {
  const key = th + k % 9; let im = props.get(key);
  if (!im) {
    const c = canvas(80, 110), q = c.getContext('2d'), cx = 40, by = 108, m = k % 9; const tree = (h, w, a, b, d) => { for (let i = 0; i < 3; i++) { const t = by - 14 - i * h * 0.27, s = w * (1 - i * 0.24), hh = h * 0.42; poly(q, [[cx - s, t], [cx, t - hh], [cx + 3, t + 3]], a); poly(q, [[cx + s, t - 1], [cx, t - hh], [cx + 3, t + 3]], b); poly(q, [[cx + 3, t + 3], [cx, t - hh], [cx + s * 0.4, t]], d); } poly(q, [[cx - 2, by], [cx - 2, by - 14], [cx + 4, by - 12], [cx + 3, by]], '#7a4428'); };
    const flower = (a, b, d, h) => { q.fillStyle = '#2f7d4a'; q.fillRect(cx, by - h, 2, h); poly(q, [[cx, by - 4], [cx - 13, by - 18], [cx - 3, by - 14]], '#4aa05a'); poly(q, [[cx + 1, by - 2], [cx + 14, by - 22], [cx + 5, by - 14]], '#2f7d4a'); const t = by - h; poly(q, [[cx, t + 4], [cx - 11, t - 4], [cx - 9, t - 17], [cx, t - 8]], a); poly(q, [[cx + 1, t + 4], [cx + 12, t - 4], [cx + 10, t - 17], [cx + 1, t - 8]], b); poly(q, [[cx, t + 4], [cx - 6, t - 8], [cx, t - 20], [cx + 7, t - 8]], d); };
    if (th === 'morning') { if (m < 3) tree([84, 66, 54][m], [27, 23, 19][m], '#8fd07a', '#2f8a5a', '#4aa86a'); else if (m < 7) flower(...[['#ff9ab0', '#d8506e', '#f27a94'], ['#ffd95a', '#dc9a1c', '#f7bc34'], ['#ffffff', '#c8d6ea', '#e6eef8'], ['#c79af0', '#7a4cc0', '#a274dc']][m - 3], 28 + m * 3); else bush('#a4d86a', '#4f9a3c', '#74b84c'); }
    if (th === 'maple') { if (m < 4) tree([92, 70, 60, 80][m], [32, 26, 22, 28][m], ...[['#ff9a4a', '#c0302a', '#e85a30'], ['#ffd45a', '#d8861c', '#f2ac32'], ['#f2705a', '#8e2446', '#c03a48'], ['#ffb84a', '#d8562a', '#f08434']][m]); else if (m < 6) flower('#fff3c4', '#e6b85a', '#ffdc8a', 34); else bush('#ffb060', '#b83a2c', '#e0662f'); }
    if (th === 'night') { if (m < 3) tree([84, 66, 58][m], [26, 22, 19][m], '#4a64b4', '#1b2262', '#2d3f8c'); else if (m < 6) { q.fillStyle = '#0d1140'; q.fillRect(cx - 1, by - 62, 3, 62); q.fillRect(cx - 1, by - 62, 15, 2); q.fillRect(cx + 12, by - 62, 1, 6); poly(q, [[cx + 6, by - 54], [cx + 19, by - 54], [cx + 21, by - 38], [cx + 4, by - 38]], ['#ffcf5a', '#ff8a5a', '#ffe9a0'][m - 3]); q.fillStyle = 'rgba(180,70,30,.45)'; for (let i = 0; i < 4; i++) q.fillRect(cx + 5, by - 51 + i * 4, 15, 1); q.fillStyle = '#0d1140'; q.fillRect(cx + 7, by - 56, 11, 2); q.fillRect(cx + 6, by - 38, 13, 2); } else bush('#3a7ab0', '#142a62', '#22508c'); }
    function bush(a, b, d) { poly(q, [[cx - 24, by], [cx - 13, by - 19], [cx - 2, by]], a); poly(q, [[cx - 13, by - 19], [cx - 2, by], [cx - 7, by]], d); poly(q, [[cx - 9, by], [cx + 5, by - 27], [cx + 10, by]], a); poly(q, [[cx + 5, by - 27], [cx + 23, by], [cx + 8, by]], b); }
    im = canvas(86, 112); const o = im.getContext('2d'); o.globalAlpha = 0.24; o.drawImage(silhouette(c, C.ink), 4, 0); o.globalAlpha = 1; o.drawImage(outline(c, th === 'night' ? '#0d1140' : '#fff8ea'), 0, 0); props.set(key, im);
  }
  g.drawImage(im, Math.round(x) - 40, Math.round(y) - 108);
}
/** かざぐるま。羽ばたき1回で羽根1枚ぶん回るので、鳥の羽と同じように折り返して見える */
export function pinwheel(g, x, y, r, phase, cols = [[C.shu, C.shuD], [C.paper, C.grey], [C.ai, C.aiD], [C.gold, C.goldD]], stick = 60) {
  if (stick) { g.fillStyle = C.ink; g.fillRect(x - 2, y, 4, stick); g.fillStyle = '#e8c890'; g.fillRect(x - 1, y, 2, stick); }
  for (let i = 0; i < 4; i++) { const a = (phase + i) * Math.PI / 2, p = (d, rr) => [x + Math.cos(a + d) * rr, y + Math.sin(a + d) * rr]; poly(g, [[x, y], p(-0.06, r + 1), p(0.86, r * 0.8)], C.ink); poly(g, [[x, y], p(0, r), p(0.78, r * 0.72)], cols[i][0]); poly(g, [[x, y], p(0.34, r * 0.8), p(0.78, r * 0.72)], cols[i][1]); }
  g.fillStyle = C.ink; g.fillRect(x - 2, y - 2, 5, 5); g.fillStyle = C.goldL; g.fillRect(x - 1, y - 1, 3, 3);
}

// ---------------------------------------------------------------- 障害物
const PEN = [['#ff8f7a', '#e2412c', '#a3241c'], ['#8fd0ff', '#2f7fd6', '#164f9c'], ['#ffe27a', '#f2ac1e', '#b0700c'], ['#a5e08a', '#3f9e52', '#1f6a3c'], ['#e4a8f4', '#a052c8', '#662c90']];
/** 上下の柱。kind は色鉛筆、竹ものさし、筆 */
export function drawPillar(g, kind, q, top, floor) {
  const x = q.x - q.w / 2 | 0, w = q.w; g.fillStyle = 'rgba(27,33,72,.22)'; g.fillRect(x + 5, top, w, q.top - q.taper - top); g.fillRect(x + 5, q.bottom + q.taper + 3, w, floor - q.bottom - q.taper - 3);
  for (const up of [true, false]) {
    const tip = up ? q.top : q.bottom, s = up ? -1 : 1, a = up ? top : q.bottom + q.taper, h = up ? q.top - q.taper - top : floor - q.bottom - q.taper; if (h < 0) continue;
    g.fillStyle = C.ink; g.fillRect(x - 1, a, w + 2, h);
    if (kind === 'pencil') {
      const c = PEN[q.k % 5], t = tip + s * q.taper; g.fillStyle = c[1]; g.fillRect(x, a, w, h); g.fillStyle = c[0]; g.fillRect(x, a, 6, h); g.fillStyle = c[2]; g.fillRect(x + w - 6, a, 6, h);
      const cone = [[x - 1, t], [q.x, tip - s], [x + w + 1, t]]; poly(g, cone.map((p, i) => [p[0] + (i - 1), p[1] + (i === 1 ? -s : 0)]), C.ink); poly(g, [[x, t], [q.x, tip], [x + w, t]], '#f4d3a0'); poly(g, [[q.x + 2, t], [q.x, tip], [x + w, t]], '#d8a86a'); poly(g, [[q.x - 3, tip + s * 5], [q.x, tip], [q.x + 3, tip + s * 5]], c[2]);
      for (let i = 0; i < 3; i++) { const u = x + 1 + i * 7; g.fillStyle = c[i === 0 ? 0 : i === 2 ? 2 : 1]; g.fillRect(u, up ? t : t - 2, 6, 3); }
      g.fillStyle = C.goldL; const b = up ? tip - 44 : tip + 42; if (h > 40) g.fillRect(x, b, w, 2);
    } else if (kind === 'ruler') {
      g.fillStyle = '#eec378'; g.fillRect(x, a, w, h); g.fillStyle = '#ffe2a2'; g.fillRect(x, a, 3, h); g.fillStyle = '#c98f42'; g.fillRect(x + w - 3, a, 3, h); g.fillStyle = '#ddab5c'; for (let i = 0; i < h; i += 3) if (hash(i, q.k) > 0.6) g.fillRect(x + 6 + (hash(i, 3) * 9 | 0), a + i, 1, 3);
      for (let i = 1; i * 5 < h; i++) { const yy = tip + s * i * 5 - (up ? 0 : 0); g.fillStyle = '#5a2f18'; g.fillRect(x, yy, i % 10 === 0 ? 12 : i % 5 === 0 ? 9 : 5, 1); if (i % 10 === 0) { g.fillStyle = '#d8301f'; g.fillRect(x + 13, yy - 1, 3, 3); } }
      g.fillStyle = C.ink; g.fillRect(x - 1, up ? tip - 1 : tip, w + 2, 1); g.fillStyle = '#fff3cf'; g.fillRect(x, up ? tip - 2 : tip + 1, w, 1);
    } else {
      const t = tip + s * q.taper; g.fillStyle = '#c23a30'; g.fillRect(x, a, w, h); g.fillStyle = '#ff8a6a'; g.fillRect(x + 1, a, 3, h); g.fillStyle = '#7a1a26'; g.fillRect(x + w - 4, a, 4, h);
      const c1 = up ? t - 12 : t; g.fillStyle = C.ink; g.fillRect(x - 2, c1 - 1, w + 4, 14); g.fillStyle = C.gold; g.fillRect(x - 1, c1, w + 2, 12); g.fillStyle = C.goldL; g.fillRect(x - 1, c1, 4, 12); g.fillStyle = C.goldD; g.fillRect(x + w - 3, c1, 4, 12); g.fillRect(x - 1, c1 + 6, w + 2, 1);
      poly(g, [[x - 2, t], [q.x - 5, tip + s * 6], [q.x, tip - s * 2], [q.x + 5, tip + s * 6], [x + w + 2, t]], '#ece4d2'); poly(g, [[x, t], [q.x - 4, tip + s * 6], [q.x, tip], [q.x + 4, tip + s * 6], [x + w, t]], '#2a2350'); poly(g, [[x + 2, t], [q.x - 3, tip + s * 7], [q.x - 1, tip + s * 2], [q.x - 1, t]], '#5a4c94');
      for (let i = 60; i < h; i += 58) { const yy = up ? tip - i : tip + i; g.fillStyle = C.goldL; g.fillRect(x, yy, w, 1); g.fillRect(x, yy + 3, w, 1); }
    }
  }
}
/** 障子。hot は「いまの羽なら破れる」、hole は破れてからのフレーム数 */
export function drawShoji(g, q, hot, hole, holeY, t) {
  const x = q.x - 11, y = q.y, h = q.h; g.save(); g.beginPath(); g.rect(x - 5, y - 2, 34, h + 4); g.clip();
  g.fillStyle = 'rgba(27,33,72,.22)'; g.fillRect(x + 6, y, 22, h);
  const edge = i => hole ? 24 + (hash(i >> 1, q.x) * 9 | 0) : -1;
  for (let i = 0; i < h; i++) { const yy = y + i, gap = edge(i), cut = Math.abs(yy - holeY) < gap; if (cut) { if (Math.abs(yy - holeY) > gap - 3) { g.fillStyle = '#fff'; g.fillRect(x, yy, 22, 1); } continue; } g.fillStyle = hot ? (bayer(0, i) < 0.5 ? '#ffd9a8' : '#ffe6c2') : '#fffaf0'; g.fillRect(x, yy, 22, 1); g.fillStyle = hot ? '#ffc58a' : '#e6dcc6'; g.fillRect(x + 15, yy, 7, 1); }
  const wood = hot ? C.shu : '#7a4a2c', lit = hot ? C.shuL : '#a8713f', bar = (a, b, w2, h2) => { for (let i = 0; i < h2; i++) { const yy = b + i; if (hole && Math.abs(yy - holeY) < edge(yy - y | 0) - 5) continue; g.fillStyle = wood; g.fillRect(a, yy, w2, 1); g.fillStyle = lit; g.fillRect(a, yy, 1, 1); } };
  bar(x - 2, y, 3, h); bar(x + 21, y, 3, h); bar(x + 10, y, 2, h); for (let yy = y; yy < y + h; yy += 18) bar(x - 1, yy, 24, 2); bar(x - 1, y + h - 2, 24, 2);
  if (hot && !hole && t % 20 < 10) { g.fillStyle = C.white; g.fillRect(x - 4, y, 1, h); g.fillRect(x + 25, y, 1, h); }
  g.restore();
}
export function drawStar(g, x, y, t, got) {
  if (got) return; const w = Math.cos(t * 0.06), k = Math.max(0.18, Math.abs(w)), yy = y + Math.sin(t * 0.05 + x) * 2, p = (a, r) => [x + Math.cos(a) * r * k, yy + Math.sin(a) * r];
  const ring = o => Array.from({ length: 10 }, (_, i) => p(i * Math.PI / 5 - Math.PI / 2, i % 2 ? 4.6 + o * 0.7 : 11 + o)); poly(g, ring(2.4), C.ink); poly(g, ring(1.1), '#fffbe6'); const o = ring(0);
  for (let i = 0; i < 10; i++) poly(g, [[x, yy], o[i], o[(i + 1) % 10]], (i % 2 === 0) === (w > 0) ? C.gold : i < 5 ? C.goldD : C.goldL);
}

// ---------------------------------------------------------------- 折り紙のハチドリ
export const ANCHOR = [30, 28];
/** look は「最後に読み取られた瞬間」の羽の位相。画面でも本当に折り返して見える */
export function bird({ look = 0, back = false, tilt = 0, mono }) {
  const c = canvas(64, 56), g = c.getContext('2d'), [ox, oy] = ANCHOR, cs = Math.cos(tilt), sn = Math.sin(tilt), P = (x, y) => [ox + x * cs - y * sn, oy + x * sn + y * cs], f = (pts, col) => poly(g, pts.map(p => P(...p)), col);
  const a = Math.cos(look * 2 * Math.PI), wing = (dx, s, cols) => { const ty = -4 - a * 20 * s, tx = -9 - (1 - Math.abs(a)) * 9 + dx, my = -3 - a * 11 * s; f([[5 + dx, -4], [tx + 4, ty], [tx - 5, ty + 3 * Math.sign(a || 1)], [-7 + dx, 0]], cols[0]); f([[5 + dx, -4], [tx - 5, ty + 3 * Math.sign(a || 1)], [-12 + dx, my], [-7 + dx, 0]], cols[1]); f([[tx + 4, ty], [tx - 5, ty + 3 * Math.sign(a || 1)], [tx + 1, ty + 5 * Math.sign(a || 1)]], cols[2]); };
  const w = back ? [C.shu, C.shuD, C.goldL] : [C.ai, C.aiD, '#d6f0ff'], far = back ? [C.shuD, '#7a1a1c', C.shu] : [C.aiD, '#0b3570', C.ai];
  wing(5, 0.86, far);
  f([[-7, 2], [-22, 9], [-13, 1]], '#f0dcb4'); f([[-7, 3], [-19, 14], [-9, 6]], '#cdb488');
  f([[-10, 1], [4, -6], [10, -3], [2, 9], [-5, 7]], '#fffaf0'); f([[-10, 1], [2, 9], [-5, 7]], '#d8c49c'); f([[10, -3], [2, 9], [3, -1]], '#ecdcb8');
  f([[6, -6], [13, -11], [17, -6], [10, -2]], '#fffaf0'); f([[8, -7], [13, -11], [15, -8]], back ? C.shu : C.ai); f([[10, -2], [17, -6], [11, 2]], C.gold);
  f([[15, -9], [29, -5], [15, -6]], C.ink); const [ex, ey] = P(13, -7); g.fillStyle = C.ink; g.fillRect(Math.round(ex) - 1, Math.round(ey) - 1, 2, 2);
  wing(0, 1, w);
  if (mono) return silhouette(c, mono); return outline(c);
}
/** 紙くず。くしゃっと丸まった鳥 */
export function ball(g, x, y, rot) {
  const n = 9, r = rng(4), pts = Array.from({ length: n }, (_, i) => [i / n * 6.283 + rot, 8 + r() * 4]), p = ([a, d], k = 1) => [x + Math.cos(a) * d * k, y + Math.sin(a) * d * k]; poly(g, pts.map(q => p([q[0], q[1] + 1.4])), C.ink);
  pts.forEach((q, i) => poly(g, [[x + Math.cos(rot) * 2, y - 1], p(q), p(pts[(i + 1) % n])], ['#fffaf0', '#d8c49c', '#f3e6c8', '#8cc0ea', '#ecdcb8', '#c4ae82', '#fffaf0', '#f59a72', '#e0cfa6'][i]));
}

// ---------------------------------------------------------------- 文字
const glyphs = new Map(); document.fonts?.addEventListener?.('loadingdone', () => glyphs.clear());
/** ドットの文字。size は16の倍数がきれい */
export function text(g, str, x, y, color = C.ink, size = 16, edge = C.paper, align = 0.5) {
  str = String(str); const key = [str, color, size, edge].join('|'); let im = glyphs.get(key);
  if (!im) {
    const m = canvas(1, 1).getContext('2d'); m.font = `${size}px DotGothic16, monospace`; const w = Math.ceil(m.measureText(str).width) + 6, h = size + 8, c = canvas(w, h), q = c.getContext('2d'); q.font = m.font; q.textBaseline = 'middle'; q.fillStyle = '#000'; q.fillText(str, 3, h / 2);
    const d = q.getImageData(0, 0, w, h); for (let i = 3; i < d.data.length; i += 4) d.data[i] = d.data[i] > 110 ? 255 : 0; q.putImageData(d, 0, 0); im = canvas(w, h); const o = im.getContext('2d');
    if (edge) { const s = silhouette(c, edge); for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) o.drawImage(s, a, b); } o.drawImage(silhouette(c, color), 0, 0); if (glyphs.size > 400) glyphs.clear(); glyphs.set(key, im);
  }
  g.drawImage(im, Math.round(x - im.width * align), Math.round(y - im.height / 2));
}
/** 題字。30の山で折った紙の帯。左は表（青）、右は裏（朱） */
export function drawLogo(cv, lang, t = 1) {
  const words = lang === 'ja' ? ['オリ', 'ハネ'] : ['FOLD', 'WING'], z = lang === 'ja' ? 5 : 4, cw = lang === 'ja' ? 16 : 9, n = words[0].length, half = n * cw * z + 14, rise = Math.round(34 * t), hh = 16 * z + 18; cv.width = half * 2 + 12; cv.height = hh + rise + 12;
  const g = cv.getContext('2d'); g.imageSmoothingEnabled = false; const flat = canvas(half * 2, hh), q = flat.getContext('2d'); q.imageSmoothingEnabled = false;
  words.forEach((word, k) => {
    for (let x = 0; x < half; x++) for (let y = 0; y < hh; y++) { const v = k ? 0.75 - x / half * 0.6 : 0.2 + x / half * 0.6, pat = PATTERN[k ? 'asanoha' : 'seigaiha'](x + k * 7, y, k ? 28 : 18) * 0.5; q.fillStyle = (k ? [C.shuD, '#d6401f', C.shu, C.shuL] : [C.aiD, '#1a68b8', C.ai, '#58aeea'])[Math.max(0, Math.min(3, Math.floor(v * 2.2 + pat + bayer(x, y))))]; q.fillRect(k * half + x, y, 1, 1); }
    const c = canvas(n * cw + 2, 16), m = c.getContext('2d'); m.font = '16px DotGothic16, monospace'; m.textBaseline = 'middle'; [...word].forEach((ch, i) => { m.fillText(ch, i * cw, 8); if (lang === 'ja') m.fillText(ch, i * cw + 1, 8); }); const d = m.getImageData(0, 0, c.width, 16).data;
    for (const [dx, dy, col] of [[3, 4, C.ink], [0, 0, '#fffaf0']]) for (let y = 0; y < 16; y++) for (let x = 0; x < c.width; x++) if (d[(y * c.width + x) * 4 + 3] > 110) { q.fillStyle = col; q.fillRect(k * half + 7 + x * z + dx - (k ? 2 : 0), 9 + y * z + dy, lang === 'ja' ? z : z + 2, z); }
  });
  for (let x = 0; x < half * 2; x++) { const y = Math.round(rise * Math.abs(x - half) / half); g.fillStyle = 'rgba(27,33,72,.35)'; g.fillRect(x + 8, y + 10, 1, hh); }
  for (let x = 0; x < half * 2; x++) { const y = Math.round(rise * Math.abs(x - half) / half); g.fillStyle = '#fff8ea'; g.fillRect(x + 2, y + 1, 1, hh + 3); g.drawImage(flat, x, 0, 1, hh, x + 2, y + 2, 1, hh); if (Math.abs(x - half) < 2) { g.fillStyle = x < half ? '#bfe4fb' : '#7a1a1c'; g.fillRect(x + 2, y + 2, 1, hh); } }
}
export { mix, PATTERN, hash };

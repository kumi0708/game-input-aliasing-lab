// README 用の画像と GIF を書き出す: node tools/capture.mjs [名前の一部,…]（GIF の組み立てに Python の Pillow を使う）
import { mkdtempSync, writeFileSync, rmSync } from 'node:fs';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { open } from './browser.mjs';
const out = join(import.meta.dirname, '..', 'docs', 'images'), exec = promisify(execFile), EN = { locale: 'en-US' };
const save = (n, url) => writeFileSync(join(out, n + '.png'), Buffer.from(url.split(',')[1], 'base64'));
/** 自動クリアの入力で、cond が真になるまで進めて止める */
const drive = (page, st, cond, extra = 0) => page.evaluate(async ([st, cond, extra]) => { const { demoInput } = await import('./js/demo.mjs'), d = window.ori; document.querySelectorAll('#stages button')[st].click(); d.freeze(); const ok = new Function('s', 'return ' + cond); let left = -1; for (let i = 0; i < 5000; i++) { if (left < 0 && ok(d.s)) left = extra; if (left >= 0 && left-- === 0) break; d.hold = demoInput(st, d.s.t); d.frozenTick(); } }, [st, cond, extra]);
async function gif(name, list, ms = 50) {
  const dir = mkdtempSync(join(tmpdir(), 'ori-')); list.forEach((b, i) => writeFileSync(join(dir, String(i).padStart(4, '0') + '.png'), Buffer.from(b.split(',')[1], 'base64')));
  await exec('python3', ['-c', `import glob,sys
from PIL import Image
f=[Image.open(p).convert('RGB') for p in sorted(glob.glob(sys.argv[1]+'/*.png'))]
w,h=f[0].size; s=Image.new('RGB',(w,h*9+80)); [s.paste(f[len(f)*i//9],(0,h*i)) for i in range(9)]
# 小さく写る鳥の色が減色で消えないよう、見本の帯を足しておく
[s.paste(c,(w*i//8,h*9,w*(i+1)//8,h*9+80)) for i,c in enumerate(['#1f7fd6','#12509c','#f0562b','#b02d1c','#fffaf0','#1b2148','#f2b632','#ffa66b'])]
q=s.quantize(96,dither=Image.Dither.NONE); g=[i.quantize(palette=q,dither=Image.Dither.NONE) for i in f]
g[0].save(sys.argv[2],save_all=True,append_images=g[1:],duration=int(sys.argv[3]),loop=0,optimize=True)`, dir, join(out, name + '.gif'), String(ms)]); rmSync(dir, { recursive: true });
}
/** ゲーム画面の右に、折り返しのグラフと信号の巻物を並べて撮る。weak なら折り返さずに飛ぶ */
const play = (st, cond, frames, weak = false) => async ({ page }, name) => {
  await drive(page, st, cond); const list = await page.evaluate(async ([st, frames, weak]) => {
    const { demoInput } = await import('./js/demo.mjs'), { predict } = await import('./js/core.mjs'), d = window.ori, v = d.view, o = [], c = document.createElement('canvas'), g = c.getContext('2d'), tp = document.createElement('canvas'), H = 306; c.width = v.W + 316; c.height = H; g.imageSmoothingEnabled = false;
    for (let i = 0; i < frames * 3; i++) {
      if (weak) { const q = predict(d.s, 1, 16).at(-1); d.hold = d.s.p.rate < 27 && q.y > 118 ? 1 : 0; } else d.hold = demoInput(st, d.s.t); d.frozenTick(); if (i % 3) continue;
      g.fillStyle = '#fdf4e0'; g.fillRect(0, 0, c.width, H); g.drawImage(v.cv, 0, Math.max(0, v.base - 262), v.W, H, 0, 0, v.W, H); g.fillStyle = '#1b2148'; g.fillRect(v.W, 0, 3, H); g.drawImage(document.querySelector('#gauge'), v.W + 10, 8); d.tape.draw(tp, 300, 128, 12); g.drawImage(tp, v.W + 10, 178, 300, 128); o.push(c.toDataURL());
    } return o;
  }, [st, frames, weak]); await gif(name, list);
};
/** ラボのキャンバスを 20 コマ/秒で撮る */
const film = (frames, act, scale = 1) => async ({ page }, name) => { await page.waitForTimeout(700); if (act) await act(page); const list = await page.evaluate(([n, k]) => new Promise(done => { const v = document.querySelector('#lab-cv'), o = []; let i = 0; (function f() { if (i++ % 3 === 0) { const c = document.createElement('canvas'); c.width = v.width * k; c.height = v.height * k; const g = c.getContext('2d'); g.imageSmoothingEnabled = false; g.drawImage(v, 0, 0, c.width, c.height); o.push(c.toDataURL()); } o.length < n ? requestAnimationFrame(f) : done(o); })(); }), [frames, scale]); await gif(name, list); };
const labShot = (act, wait = 1500) => async ({ page }, name) => { if (act) await act(page); await page.waitForTimeout(wait); await page.locator('#lab-cv').screenshot({ path: join(out, name + '.png') }); };
const shot = async ({ page }, name) => { await page.screenshot({ path: join(out, name + '.png') }); };
const stage = (st, cond, extra) => async (o, name) => { await drive(o.page, st, cond, extra); await shot(o, name); };
const pick = (...sel) => async page => { for (const s of sel) await page.click(s); };

const both = (n, f, h) => [[n, f, {}, h], [n + '-en', f, EN, h]];
const jobs = [
  ...both('hero', async (o, n) => { await o.page.waitForTimeout(6300); await shot(o, n); }),
  ...both('stage1', stage(0, 's.broken[0]', 7)), ...both('stage2', stage(1, 's.p.filter&&s.p.x>2560', 0)), ...both('stage3', stage(2, 's.p.fs===40&&s.broken[2]', 6)),
  ['shoji', play(0, 's.p.x>s.lv.shoji[0].x-330', 62)], ['blocked', play(0, 's.p.x>s.lv.shoji[0].x-350', 76, true)], ['filter', play(1, 's.p.x>s.lv.zones[1].a-150', 60)], ['forty', play(2, 's.p.x>s.lv.zones[0].a-120', 60)], ['dawn', play(2, 's.p.x>s.lv.sky-90', 78)],
  ['lab-pad', film(60), {}, '#/lab/pad'], ['lab-fold', film(80, pick('#flat')), {}, '#/lab/fold'], ['lab-fan-back', film(40, pick('[data-v="18.5"]')), {}, '#/lab/fan'],
  ...['30', '50', '60'].map(v => ['lab-pad-' + v, labShot(pick(`[data-set=rate][data-v="${v}"]`), 5200), {}, '#/lab/pad']), ['lab-pad-120', labShot(pick('[data-set=rate][data-v="40"]', '[data-set=fs][data-v="120"]'), 5200), {}, '#/lab/pad'], ['lab-pad-saved', labShot(pick('[data-set=saved][data-v="1"]', '[data-set=rate][data-v="50"]'), 5200), {}, '#/lab/pad'],
  ['lab-fan', labShot(null), {}, '#/lab/fan'], ['lab-rise', labShot(null), {}, '#/lab/wave'], ['lab-merge', labShot(pick('[data-v=merge]')), {}, '#/lab/wave'],
  ['lab-mash', labShot(async p => { for (let i = 0; i < 26; i++) { await p.keyboard.press('KeyA'); await p.waitForTimeout(100); } }, 0), {}, '#/lab/mash'],
  ...both('clear', async (o, n) => { await drive(o.page, 2, 's.win>1'); await o.page.evaluate(() => window.ori.clear()); await o.page.waitForTimeout(200); await shot(o, n); }),
  ['layers', async ({ page }, n) => { await drive(page, 0, 's.p.x>s.lv.shoji[1].x-150'); save(n, await page.evaluate(() => { const d = ori, v = d.view, c = document.createElement('canvas'), w = 480, h = 290; c.width = w * 2 + 6; c.height = h * 2 + 6; const g = c.getContext('2d'); [0, 1, 2, 4].forEach((u, i) => { v.draw(d.s, { upto: u, hold: 1 }); g.drawImage(v.cv, 0, v.base - 250, w, h, (i & 1) * (w + 6), (i >> 1) * (h + 6), w, h); }); return c.toDataURL(); })); }],
  ['sprites', async ({ page }, n) => save(n, await page.evaluate(async () => {
    const A = await import('./js/art.mjs'), c = A.canvas(1000, 420), g = c.getContext('2d'); g.imageSmoothingEnabled = false; g.fillStyle = '#e6f1dc'; g.fillRect(0, 0, 1000, 420); g.fillStyle = '#ffe9c6'; g.fillRect(0, 180, 1000, 240);
    [0, 0.17, 0.33, 0.5].forEach((look, i) => [false, true].forEach((back, j) => { const im = A.bird({ look, back }); g.drawImage(im, 4 + (i + j * 4) * 110, 20, im.width * 2, im.height * 2); })); g.save(); g.scale(2, 2); A.ball(g, 462, 46, 0.4); 
    ['morning', 'maple', 'night'].forEach((th, i) => [1, [4, 1, 3][i], [8, 5, 8][i]].forEach((k, j) => A.drawProp(g, th, k, 26 + i * 104 + j * 36, 204))); g.save(); g.beginPath(); g.rect(310, 94, 90, 112); g.clip(); ['pencil', 'ruler', 'brush'].forEach((k, i) => A.drawPillar(g, k, { x: 328 + i * 28, w: [22, 20, 16][i], taper: [15, 0, 18][i], top: 80, bottom: 112, k: i }, 90, 206)); g.restore(); A.drawShoji(g, { x: 424, y: 104, h: 98 }, false, 0, 0, 0); A.drawShoji(g, { x: 458, y: 104, h: 98 }, true, 5, 152, 0); A.drawStar(g, 486, 116, 0, 0); g.restore(); return c.toDataURL();
  }))],
  ['routes', async ({ page }, n) => save(n, await page.evaluate(async () => { const { createState, step, isBack } = await import('./js/core.mjs'), { LEVELS } = await import('./js/levels.mjs'), { demoInput } = await import('./js/demo.mjs'), { drawRoute } = await import('./js/game.mjs'), all = LEVELS.map((lv, i) => { const s = createState(lv, i), p = [], c = document.createElement('canvas'); while (!s.win) { step(s, demoInput(i, s.t)); p.push([s.p.x, s.p.y, isBack(s.p.rate, s.p.fs)]); } drawRoute(c, lv, p, 1100); return c; }), o = document.createElement('canvas'); o.width = 1100; o.height = all.reduce((a, c) => a + c.height + 8, -8); let y = 0; for (const c of all) { o.getContext('2d').drawImage(c, 0, y); y += c.height + 8; } return o.toDataURL(); }))],
];
const only = process.argv[2]?.split(','), queue = jobs.filter(j => !only || only.some(q => j[0].startsWith(q)));
await Promise.all(Array.from({ length: 5 }, async () => { while (queue.length) { const [n, f, c, h] = queue.shift(), o = await open(c, h); try { await f(o, n); } catch (e) { console.log(n, e.message); process.exitCode = 1; } if (o.errors.length) { console.log(n, o.errors); process.exitCode = 1; } await o.close(); } }));

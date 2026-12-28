// 表紙と、noteに貼れない SVG などを PNG にする
import { readFileSync, copyFileSync } from 'node:fs'; import { join } from 'node:path'; import { open } from '../tools/browser.mjs';
const D = join(import.meta.dirname, '../docs/images/'), O = join(import.meta.dirname, 'images/');
for (const a of ['shoji.gif', 'blocked.gif', 'forty.gif', 'dawn.gif', 'filter.gif', 'lab-pad.gif', 'lab-fold.gif', 'lab-fan-back.gif', 'lab-rise.png', 'layers.png', 'sprites.png', 'routes.png']) copyFileSync(D + a, O + a);
const cover = async () => {
  const o = await open({ viewport: { width: 1280, height: 670 } }), p = o.page;
  const ring = [[6,0],[-6,0],[0,6],[0,-6],[5,5],[-5,5],[5,-5],[-5,-5],[10,10]].map(([x, y]) => `${x}px ${y}px #1b2148`).join();
  await p.evaluate(async () => {
    const { demoInput } = await import('./js/demo.mjs'), A = await import('./js/art.mjs'), d = ori; document.querySelectorAll('#stages button')[0].click(); d.freeze();
    for (let k = 0; k < 5000 && !(d.s.p.x > d.s.lv.shoji[0].x + 150); k++) { d.hold = demoInput(0, d.s.t); d.frozenTick(); }
    d.view.draw(d.s, { upto: 1, hold: 1 }); const v = d.view.cv, sc = document.createElement('canvas'); sc.width = v.width; sc.height = v.height; sc.getContext('2d').drawImage(v, 0, 0); sc.className = 'cv scene'; document.body.append(sc);
    // 上が本当の40連射、下が毎秒60回の読み取りで見えた20連射
    const t = document.createElement('canvas'), T = t.getContext('2d'), U = 21, on = x => (x / U * 40 / 60 + 0.1) % 1 < 0.5; t.width = 1100; t.height = 118; t.className = 'cv tape';
    const line = (f, y, h, col) => { T.fillStyle = col; let was = f(0); for (let x = 0; x < 1100; x++) { const n = f(x), Y = n ? y : y + h; T.fillRect(x, Y, 1, 5); if (n !== was) T.fillRect(x, y, 5, h + 5); was = n; } };
    line(on, 14, 30, '#1f7fd6'); line(x => on(Math.floor(x / U) * U), 70, 30, '#f0562b'); T.fillStyle = '#1b2148'; for (let x = 0; x < 1100; x += U) T.fillRect(x - 4, (on(x) ? 14 : 44) - 2, 9, 9); document.body.append(t);
    const m = document.createElement('div'); m.className = 'cv lab'; m.innerHTML = '<span>本当は 40</span><span>届くのは 20</span>'; document.body.append(m);
    const b = A.bird({ look: 0.17, back: true }), c = document.createElement('canvas'), k = 9; c.width = b.width * k; c.height = b.height * k; const g = c.getContext('2d'); g.imageSmoothingEnabled = false; g.drawImage(b, 0, 0, c.width, c.height); c.className = 'cv bird'; document.body.append(c);
    const h = document.createElement('h1'), q = document.createElement('p'); h.className = q.className = 'cv'; h.innerHTML = '連射が<b>速すぎる</b>と<br>なぜ<b>遅くなる</b>？'; q.textContent = '40連射が20連射に化けるしくみ'; document.body.append(h, q); await document.fonts.load('88px DotGothic16', h.textContent + q.textContent);
  });
  await p.addStyleTag({ content: `body>*:not(.cv){visibility:hidden!important}.cv{position:fixed;z-index:9;white-space:nowrap;margin:0;font-family:DotGothic16;font-weight:400;image-rendering:pixelated}
.scene{left:0;top:-30px;width:1280px;transform:scale(1.3);transform-origin:50% 0}.bird{right:0;top:112px;filter:drop-shadow(12px 12px 0 rgba(27,33,72,.28))}
.tape{left:206px;top:546px;width:1100px;height:124px;box-sizing:border-box;background:#fffaf0;border-top:5px solid #1b2148}.lab{left:0;top:546px;width:206px;height:124px;background:#fffaf0;border-top:5px solid #1b2148;border-right:5px solid #1b2148;box-sizing:border-box;display:grid;grid-template-rows:1fr 1fr;align-items:center;padding:3px 0 3px 22px;font-size:27px;color:#0f5bab}.lab span+span{color:#c43a18}
h1.cv{left:46px;top:36px;font-size:96px;line-height:1.24;color:#fff;text-shadow:${ring}}h1.cv b{font-weight:400;color:#ffd24a}
p.cv{left:46px;top:330px;background:#fffaf0;color:#1b2148;border:4px solid #1b2148;box-shadow:7px 7px 0 #d9441f;padding:6px 22px;font-size:34px;line-height:1.5}` });
  await p.waitForTimeout(300); await p.screenshot({ path: O + 'cover.png' }); if (o.errors.length) console.log(o.errors); await o.close();
};
const figs = async () => {
  const o = await open(), p = o.page;
  for (const n of ['sample', 'fold', 'loop', 'control', 'zones', 'fan', 'filter']) { const s = readFileSync(`${D}fig-${n}-ja.svg`, 'utf8'), [, w, h] = s.match(/viewBox="0 0 (\d+) (\d+)"/); await p.setViewportSize({ width: 1260, height: Math.round(h * 1260 / w) }); await p.setContent(`<style>body{margin:0}body>svg{display:block;width:1260px;height:auto}</style>${s}`); await p.waitForTimeout(150); await p.screenshot({ path: `${O}${n}.png` }); }
  const b = ['lab-pad-120', 'lab-pad-saved'].map(i => `<img src="data:image/png;base64,${readFileSync(`${D}${i}.png`).toString('base64')}">`).join(''); await p.setViewportSize({ width: 749, height: 880 }); await p.setContent(`<style>body{margin:0;background:#1b2148;display:flex;flex-direction:column;gap:10px}img{display:block}</style>${b}`); await p.waitForTimeout(300); await p.screenshot({ path: O + 'pads.png' });
  await o.close();
};
await Promise.all(process.argv[2] === 'cover' ? [cover()] : [cover(), figs()]);

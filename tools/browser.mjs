// 静的サーバと Chrome を立ち上げる。playwright-core は環境変数 PLAYWRIGHT か node_modules から探す
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';
import { createRequire } from 'node:module';
const root = join(import.meta.dirname, '..', 'docs'), MIME = { '.html': 'text/html', '.mjs': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.svg': 'image/svg+xml' };
export async function open(ctx = {}, hash = '') {
  const srv = createServer(async (q, r) => { try { const p = normalize(new URL(q.url, 'http://x').pathname), b = await readFile(join(root, p === '/' ? 'index.html' : p)); r.writeHead(200, { 'content-type': MIME[extname(p === '/' ? '.html' : p)] ?? 'text/html' }); r.end(b); } catch { r.writeHead(404); r.end(); } });
  await new Promise(r => srv.listen(0, '127.0.0.1', r));
  const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT || 'playwright-core'), browser = await chromium.launch({ channel: 'chrome' });
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 }, locale: 'ja-JP', ...ctx }), errors = [];
  page.on('console', m => m.type() === 'error' && errors.push(m.text())); page.on('pageerror', e => errors.push(e.stack));
  await page.goto(`http://127.0.0.1:${srv.address().port}/?debug${hash}`); await page.evaluate(() => document.fonts.ready); await page.waitForTimeout(400);
  return { page, errors, close: async () => { await browser.close(); srv.close(); } };
}
/** 記録した入力でゲームを cond が真になるまで進め、そこで止める。keys を渡すと以後その入力に切り替える */
export const drive = (page, stage, cond, extra = 0) => page.evaluate(async ([stage, cond, extra]) => {
  const { demoInput } = await import('./js/demo.mjs'), d = window.ori; document.querySelectorAll('#stages button')[stage].click(); d.freeze();
  const ok = new Function('s', 'return ' + cond); let left = -1;
  for (let i = 0; i < 4000; i++) { Object.assign(d.keys, { l: 0, r: 0, j: 0 }, demoInput(stage, d.s.clock)); d.frozenTick(); if (left < 0 && ok(d.s)) left = extra; if (left >= 0 && left-- === 0) break; }
  d.hud();
}, [stage, cond, extra]);

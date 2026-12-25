// 本当の信号と、読み取れた信号を上下に並べて流す巻物
import { C, text } from './art.mjs';
import { t } from './dom.mjs';
import { level, isBack } from './core.mjs';
export class Tape {
  constructor() { this.list = []; }
  /** 1フレームぶんの位相と、そのあいだの読み取りを記録する */
  push(p, from) { this.list.push({ from, d: p.phase - from, reads: p.log ?? [], back: isBack(p.rate, p.fs), rate: p.rate }); if (this.list.length > 400) this.list.shift(); }
  draw(cv, width, height = 128, step = 12) {
    const w = Math.max(1, Math.round(width / 2)), h = height / 2; if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; } step /= 2;
    const g = cv.getContext('2d'); g.fillStyle = C.paper; g.fillRect(0, 0, w, h); g.fillStyle = C.gold; g.fillRect(0, 0, w, 2); g.fillRect(0, h - 2, w, 2); g.fillStyle = C.ink; g.fillRect(0, 2, w, 1); g.fillRect(0, h - 3, w, 1);
    const n = this.list.length, x0 = w - n * step - 8, A = [9, 24], B = [39, 54]; let on = 0;
    this.list.forEach((q, i) => {
      const x = x0 + i * step; if (x < -step) { if (q.reads.length) on = q.reads.at(-1)[1]; return; } const c = q.back ? C.shu : C.ai;
      for (let k = 0; k < step; k++) { const ph = q.from + q.d * k / step, v = level(ph), prev = level(ph - q.d / step); g.fillStyle = c; g.fillRect(x + k, v ? A[0] : A[1] - 1, 1, 2); if (v !== prev) g.fillRect(x + k, A[0], 1, A[1] - A[0]); else if (v) { g.globalAlpha = 0.2; g.fillRect(x + k, A[0], 1, A[1] - A[0]); g.globalAlpha = 1; } }
      // 読み取りの瞬間だけ状態が変わる。次の読み取りまでは前の値のまま
      let cur = x; const hold = to => { g.fillStyle = c; g.fillRect(cur, on ? B[0] : B[1] - 1, to - cur, 2); if (on) { g.globalAlpha = 0.28; g.fillRect(cur, B[0], to - cur, B[1] - B[0]); g.globalAlpha = 1; } cur = to; };
      for (const [at, v, edge] of q.reads) { const xx = Math.round(x + at * step); hold(xx); g.fillStyle = '#cdbf9f'; g.fillRect(xx, A[1] + 3, 1, B[0] - A[1] - 5); g.fillStyle = C.ink; g.fillRect(xx - 1, (v ? A[0] : A[1] - 1) - 1, 3, 3); if (v !== on) { g.fillStyle = c; g.fillRect(xx, B[0], 1, B[1] - B[0]); } on = v; if (edge) { g.fillStyle = C.ink; g.fillRect(xx - 1, B[0] - 4, 3, 3); } }
      hold(x + step);
    });
  }
}

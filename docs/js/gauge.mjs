// 折り返しのグラフを、山折りの紙の帯として描く。読み取り回数が変わると、折り目の位置が動く
import { fold, isBack } from './core.mjs';
import { C, text, bayer } from './art.mjs';
import { t } from './dom.mjs';
export class Gauge {
  constructor(cv, w = 300, h = 172) { this.cv = cv; cv.width = w; cv.height = h; this.g = cv.getContext('2d'); this.fs = 60; this.cut = 0; }
  draw(rate, fs, filter, snap = false) {
    const { g, cv } = this, W = cv.width, H = cv.height; this.fs += (fs - this.fs) * (snap ? 1 : 0.14); if (Math.abs(this.fs - fs) < 0.2) this.fs = fs; this.cut += ((filter ? 1 : 0) - this.cut) * (snap ? 1 : 0.18);
    const F = this.fs, L = 34, B = H - 24, PW = W - L - 16, PH = B - 62, top = Math.max(30, Math.min(60, F / 2)), X = r => L + r / 60 * PW, Y = v => B - v / top * PH, at = r => fold(r, F) * (r > F / 2 ? 1 - this.cut : 1);
    g.clearRect(0, 0, W, H); g.fillStyle = 'rgba(27,33,72,.28)'; g.fillRect(4, 4, W - 4, H - 4); g.fillStyle = C.paper; g.fillRect(0, 0, W - 4, H - 4);
    g.fillStyle = '#e6d9bd'; for (let r = 0; r <= 60; r += 10) g.fillRect(X(r) | 0, 56, 1, B - 56); for (let v = 0; v <= top + 0.1; v += 10) g.fillRect(L, Y(v) | 0, PW, 1);
    g.fillStyle = C.ink; g.fillRect(L - 2, 54, 2, B - 52); g.fillRect(L - 2, B, PW + 6, 2);
    // 帯。2px刻みの列で、折るたびに明るさを変える
    for (let x = 0; x <= PW; x += 2) { const r = x / PW * 60, y = Y(at(r)) & ~1, b = isBack(r, F), lost = filter && r > F / 2, q = Math.min(1, fold(r, F) / (F / 2)); g.fillStyle = 'rgba(27,33,72,.18)'; g.fillRect(L + x + 3, y + 4, 2, 9); g.fillStyle = C.ink; g.fillRect(L + x, y - 6, 2, 12); g.fillStyle = lost ? '#cfc6b2' : b ? (q * 1.2 > bayer(x >> 1, y >> 1) ? C.shu : C.shuD) : (q * 1.4 > bayer(x >> 1, y >> 1) ? C.ai : C.aiD); g.fillRect(L + x, y - 4, 2, 8); }
    const back = isBack(rate, F), lost = filter && rate > F / 2, v = at(rate), x = X(rate) & ~1, y = Y(v) & ~1, col = lost ? '#8d8573' : back ? C.shu : C.ai;
    g.fillStyle = col; for (let i = y + 10; i < B; i += 6) g.fillRect(x - 1, i, 2, 3); for (let i = L; i < x - 10; i += 6) g.fillRect(i, y - 1, 3, 2);
    g.fillStyle = C.ink; g.fillRect(x - 8, y - 8, 16, 16); g.fillStyle = '#fff'; g.fillRect(x - 6, y - 6, 12, 12); g.fillStyle = col; g.fillRect(x - 4, y - 4, 8, 8);
    text(g, 0, L, H - 11, C.ink, 16, null); text(g, Math.round(F / 2) < 60 ? Math.round(F / 2) : '', X(F / 2), H - 11, C.ink, 16, null); if (F / 2 < 50 || F / 2 >= 60) text(g, 60, X(60), H - 11, C.ink, 16, null); text(g, Math.round(top), L - 5, Y(top), C.ink, 16, null, 1);
    const n = Math.round(rate), m = Math.round(lost ? 0 : fold(rate, F));
text(g, t('羽ばたき', 'Flaps'), 6, 28, C.ink, 16, null, 0); text(g, n, 98, 26, C.ink, 32, null); text(g, '→', 136, 28, C.ink, 16, null); text(g, t('数えた', 'Counted'), 152, 28, col, 16, null, 0); text(g, m, W - 34, 26, col, 32, null);
  }
}

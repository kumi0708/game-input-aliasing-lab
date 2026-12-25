// 音の標本化。48,000Hzで作った信号を8,000Hzへ間引き、フィルターの有無で比べる
export const HI = 48000, LO = 8000, STEP = HI / LO, SEC = 3, N = HI * SEC;
/** まっすぐ高くなる音と、合体する2つの星のような音＋測りたくない高い音 */
export const tones = {
  rise: () => { const a = new Float32Array(N); let p = 0; for (let i = 0; i < N; i++) { p += (200 + 7400 * i / N) / HI; a[i] = 0.6 * Math.sin(2 * Math.PI * p); } return a; },
  merge: () => {
    const a = new Float32Array(N), tc = SEC * 0.8; let p = 0, q = 0;
    for (let i = 0; i < N; i++) {
      const s = i / HI, left = Math.max(0.004, tc - s), f = Math.min(1700, 170 * (left / tc) ** -0.375 * 1.0), amp = s < tc ? 0.3 + 0.5 * (1 - left / tc) ** 3 : 0.8 * Math.exp(-(s - tc) * 26); p += f / HI;
      q += (6700 + 500 * Math.sin(s * 5.2)) / HI; a[i] = amp * 0.7 * Math.sin(2 * Math.PI * p) + 0.22 * Math.sin(2 * Math.PI * q);
    } return a;
  },
};
/** 窓つき sinc の低域フィルター。cut より高い成分を取り除く */
export function lowpass(cut, taps = 193) { const h = new Float64Array(taps), m = (taps - 1) / 2; let sum = 0; for (let i = 0; i < taps; i++) { const x = i - m, w = 0.42 - 0.5 * Math.cos(2 * Math.PI * i / (taps - 1)) + 0.08 * Math.cos(4 * Math.PI * i / (taps - 1)); h[i] = (x ? Math.sin(2 * Math.PI * cut / HI * x) / (Math.PI * x) : 2 * cut / HI) * w; sum += h[i]; } return h.map(v => v / sum); }
/** 6個に1個だけ残す。filter を渡すと、その前に高い成分を取り除く */
export function decimate(a, filter) {
  const out = new Float32Array(Math.floor(a.length / STEP)), m = filter ? (filter.length - 1) / 2 : 0;
  for (let i = 0; i < out.length; i++) { const c = i * STEP; if (!filter) { out[i] = a[c]; continue; } let s = 0; for (let k = 0; k < filter.length; k++) s += filter[k] * (a[c + k - m] ?? 0); out[i] = s; } return out;
}
/** 8,000Hzの点列を、余計な成分を足さずに48,000Hzへ戻す（再生用） */
export function restore(a, filter) { const out = new Float32Array(a.length * STEP), m = (filter.length - 1) / 2; for (let i = 0; i < out.length; i++) { let s = 0; for (let k = mod(m - i, STEP); k < filter.length; k += STEP) s += filter[k] * (a[(i + k - m) / STEP] ?? 0); out[i] = s * STEP; } return out; }
const mod = (a, b) => ((a % b) + b) % b;
export function fft(re, im) {
  const n = re.length; for (let i = 1, j = 0; i < n; i++) { let b = n >> 1; for (; j & b; b >>= 1) j ^= b; j ^= b; if (i < j) { [re[i], re[j]] = [re[j], re[i]]; [im[i], im[j]] = [im[j], im[i]]; } }
  for (let L = 2; L <= n; L <<= 1) { const a = -2 * Math.PI / L; for (let i = 0; i < n; i += L) for (let k = 0; k < L / 2; k++) { const c = Math.cos(a * k), s = Math.sin(a * k), p = i + k, q = p + L / 2, x = re[q] * c - im[q] * s, y = re[q] * s + im[q] * c; re[q] = re[p] - x; im[q] = im[p] - y; re[p] += x; im[p] += y; } }
}
/** 時間×高さの強さ。rows 行ぶん、top Hz まで */
export function spectrogram(a, rate, cols, rows, top) {
  const n = rate > 20000 ? 1024 : 256, out = new Float32Array(cols * rows), re = new Float64Array(n), im = new Float64Array(n);
  for (let c = 0; c < cols; c++) { const at = Math.round(c / cols * (a.length - n)); for (let i = 0; i < n; i++) { re[i] = a[at + i] * (0.5 - 0.5 * Math.cos(2 * Math.PI * i / n)); im[i] = 0; } fft(re, im); for (let r = 0; r < rows; r++) { const b = (r + 0.5) / rows * top / rate * n, k = Math.min(n / 2 - 1, Math.floor(b)), u = b - k, e = q => Math.hypot(re[q], im[q]) / n * 4; out[r * cols + c] = Math.max(0, 1 + Math.log10(1e-6 + e(k) * (1 - u) + e(k + 1) * u) / 2.6); } }
  return out;
}

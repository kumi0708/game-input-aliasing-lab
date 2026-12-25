// 連射パッドの信号を、いろいろな読み取り方で数える
import { level } from './core.mjs';
/** sec 秒ぶん実際に読み取って数える。count なら、押した回数を読み取りまでためておく */
export function count(rate, fs, duty = 0.5, saved = false, sec = 10, phase = 0.13) {
  let n = 0, on = level(phase, duty), last = Math.floor(phase); for (let i = 1; i <= fs * sec; i++) { const p = phase + rate * i / fs; if (saved) { n += Math.floor(p) - last; last = Math.floor(p); } else { const v = level(p, duty); if (v && !on) n++; on = v; } } return n / sec;
}
/** 見かけの向きつきの速さ。負なら逆回り */
export const alias = (f, fs) => f - fs * Math.round(f / fs);
/** f と同じに見えてしまう速さの一覧 */
export function twins(f, fs, max) { const a = Math.abs(alias(f, fs)), out = new Set(); for (let k = 0; k * fs - a <= max; k++) for (const v of [k * fs - a, k * fs + a]) if (v >= 0 && v <= max) out.add(Math.round(v * 10) / 10); return [...out].sort((x, y) => x - y); }

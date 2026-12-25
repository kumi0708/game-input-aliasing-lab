// 音はすべてその場で合成する。羽音は「数えられた羽ばたき」のたびに鳴るので、折り返しが耳でも分かる
import { store } from './dom.mjs';
let ac, bus, on = store.get('sound') !== '0', hiss, hum;
export const soundOn = () => on;
export function setSound(v) { on = v; store.set('sound', v ? '1' : '0'); if (bus) bus.gain.value = v ? 0.9 : 0; }
export function wake() {
  if (!on) return null;
  if (!ac) { ac = new AudioContext(); bus = ac.createGain(); bus.gain.value = 0.9; bus.connect(ac.createDynamicsCompressor()).connect(ac.destination); }
  if (ac.state === 'suspended') ac.resume(); return ac;
}
export const output = () => (wake(), { ac, bus });
function tone(f0, f1, d, v = 0.05, type = 'square', at = 0) {
  const t = ac.currentTime + at, o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + d);
  g.gain.setValueAtTime(0.0005, t); g.gain.linearRampToValueAtTime(v, t + 0.004); g.gain.exponentialRampToValueAtTime(0.0005, t + d); o.connect(g).connect(bus); o.start(t); o.stop(t + d);
}
function noise(d, v, f, at = 0, type = 'highpass') {
  if (!hiss) { hiss = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const a = hiss.getChannelData(0); for (let i = 0; i < a.length; i++) a[i] = Math.random() * 2 - 1; }
  const t = ac.currentTime + at, s = ac.createBufferSource(), q = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = hiss; q.type = type; q.frequency.value = f; g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.0005, t + d); s.connect(q).connect(g).connect(bus); s.start(t, Math.random() * 0.8, d);
}
const hz = n => 440 * 2 ** ((n - 69) / 12);
/** 琴のような音。倍音の違う2つを重ね、すぐ減らす */
const koto = (n, v = 0.07, at = 0) => { tone(hz(n), hz(n) * 0.998, 0.7, v, 'triangle', at); tone(hz(n + 12), hz(n + 12), 0.18, v * 0.3, 'sawtooth', at); noise(0.012, v * 0.5, 3000, at); };
const SONG = [ // 0 は休み。1歩は8フレーム
  { lead: [74, 0, 76, 79, 0, 81, 0, 79, 76, 0, 74, 0, 71, 74, 0, 0, 74, 0, 76, 79, 81, 0, 83, 0, 86, 0, 83, 81, 79, 0, 0, 0], bass: [50, 57, 55, 57, 47, 54, 52, 54] },
  { lead: [74, 0, 75, 79, 0, 0, 81, 0, 82, 0, 81, 79, 0, 75, 74, 0, 70, 0, 74, 75, 0, 79, 0, 75, 74, 0, 0, 70, 69, 0, 0, 0], bass: [50, 57, 51, 58, 46, 53, 45, 52] },
  { lead: [69, 0, 0, 70, 74, 0, 76, 0, 77, 0, 76, 74, 0, 70, 0, 0, 81, 0, 82, 0, 81, 0, 77, 76, 74, 0, 70, 0, 69, 0, 0, 0], bass: [45, 52, 46, 53, 43, 50, 45, 52] },
];
export function music(id, clock, back) {
  if (!on || !ac || clock % 8) return; const i = clock / 8, s = SONG[id], n = s.lead[i % 32]; if (n) koto(n, 0.075);
  if (i % 4 === 0) tone(hz(s.bass[(i / 4) % 8]), hz(s.bass[(i / 4) % 8]), 0.4, 0.14, 'triangle');
  if (i % 8 === 0) tone(120, 46, 0.16, 0.22, 'sine'); if (i % 4 === 2) noise(0.05, 0.03, 4200);
  if (back) { koto(s.bass[(i / 4 | 0) % 8] + 24 + [0, 7, 12, 7][i % 4], 0.026); if (i % 2) noise(0.03, 0.03, 6000); if (i % 8 === 6) tone(170, 70, 0.12, 0.14, 'sine'); }
}
export function wing(back) { if (!on || !ac) return; noise(0.022, 0.055, back ? 1500 : 800, 0, 'bandpass'); tone(back ? 150 : 110, back ? 90 : 70, 0.025, 0.05, 'triangle'); }
/** 本当の速さで震える低い音。止めるときは 0 */
export function buzz(rate) {
  if (!ac) return; if (!hum) { const o = ac.createOscillator(), g = ac.createGain(); o.type = 'sawtooth'; const q = ac.createBiquadFilter(); q.type = 'lowpass'; q.frequency.value = 420; g.gain.value = 0; o.connect(q).connect(g).connect(bus); o.start(); hum = { o, g }; }
  hum.o.frequency.setTargetAtTime(40 + rate * 2.6, ac.currentTime, 0.02); hum.g.gain.setTargetAtTime(rate > 0 ? 0.006 + rate / 60 * 0.022 : 0, ac.currentTime, 0.03);
}
const run = (ns, d, v = 0.05) => ns.forEach((n, i) => koto(n, v, i * d));
const SE = {
  fold: e => { noise(0.07, 0.09, 2200, 0, 'bandpass'); run(e.back ? [81, 86] : [86, 81], 0.05, 0.04); },
  shoji: () => { noise(0.09, 0.32, 1700); noise(0.32, 0.2, 700, 0.02, 'bandpass'); tone(240, 60, 0.18, 0.2, 'triangle'); run([86, 90, 93], 0.05, 0.04); },
  star: () => run([86, 91, 95, 98], 0.05, 0.05), cp: () => run([74, 79, 83], 0.08, 0.05),
  hit: () => { for (let i = 0; i < 7; i++) noise(0.05, 0.22 - i * 0.024, 1200 + i * 500, i * 0.035); tone(260, 60, 0.3, 0.14, 'triangle'); },
  zone: () => { noise(0.2, 0.08, 900, 0, 'bandpass'); run([69, 76], 0.07, 0.05); }, win: () => run([74, 76, 79, 81, 83, 86, 88, 91], 0.09, 0.07),
};
export function play(e) { if (on && ac && SE[e.k]) SE[e.k](e); }

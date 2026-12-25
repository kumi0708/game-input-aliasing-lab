import test from 'node:test';
import assert from 'node:assert/strict';
import { HI, LO, lowpass, decimate, restore, fft } from '../docs/js/dsp.mjs';
const tone = f => Float32Array.from({ length: HI / 2 }, (_, i) => Math.sin(2 * Math.PI * f * i / HI));
const peak = (a, rate) => { const n = 2048, re = Float64Array.from(a.subarray(500, 500 + n), (v, i) => v * (0.5 - 0.5 * Math.cos(2 * Math.PI * i / n))), im = new Float64Array(n); fft(re, im); let b = 0, m = 0; for (let i = 1; i < n / 2; i++) { const e = Math.hypot(re[i], im[i]); if (e > m) { m = e; b = i; } } return b * rate / n; };
const rms = a => Math.sqrt(a.subarray(400, -400).reduce((s, v) => s + v * v, 0) / (a.length - 800));
test('5,000Hzの音は、毎秒8,000回の記録で3,000Hzに化ける', () => assert.ok(Math.abs(peak(decimate(tone(5000)), LO) - 3000) < 5));
test('先にフィルターを通すと、化ける音は1000分の1未満になる', () => { const lp = lowpass(3500); assert.ok(rms(decimate(tone(5000), lp)) < 0.0007); assert.ok(Math.abs(rms(decimate(tone(1000), lp)) - Math.SQRT1_2) < 0.01); });
test('再生用に戻した音は、記録した高さのまま', () => assert.ok(Math.abs(peak(restore(decimate(tone(5000)), lowpass(3900)), HI) - 3000) < 25));

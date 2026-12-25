import test from 'node:test';
import assert from 'node:assert/strict';
import { sample, fold, isBack, createState, step, predict } from '../docs/js/core.mjs';
import { LEVELS } from '../docs/js/levels.mjs';
import { DEMOS, demoInput } from '../docs/js/demo.mjs';
import { count, twins } from '../docs/js/pad.mjs';

const run = (rate, fs, filter = false, sec = 20) => { const p = { phase: 0.13, next: 0, on: 1 }; let n = 0; for (let i = 0; i < 60 * sec; i++) n += sample(p, rate, fs, filter); return n / sec; };

test('毎秒60回の読み取りで、30→30、40→20、50→10、60→0 になる', () => { for (const [a, b] of [[30, 30], [40, 20], [50, 10], [60, 0]]) assert.ok(Math.abs(run(a, 60) - b) <= 0.1, `${a} → ${run(a, 60)}`); });
test('実際に数えた結果が、どの読み取り回数でも折り返しの式と一致する', () => { for (const fs of [40, 60, 120]) for (let f = 1; f <= 60; f += 1.5) assert.ok(Math.abs(run(f, fs) - fold(f, fs)) <= 0.11, `${f} @${fs}: ${run(f, fs)} / ${fold(f, fs)}`); });
test('濾紙の中では、折り目より速い羽ばたきは数えられない', () => { assert.ok(run(25, 60, true) > 24.8); assert.ok(run(45, 60, true) <= 0.05); });
test('裏になる区間', () => { assert.equal(isBack(29, 60), false); assert.equal(isBack(31, 60), true); assert.equal(isBack(55, 40), false); });
test('押した回数をためれば、毎秒60回の読み取りでも100連射を数えられる', () => { assert.ok(Math.abs(count(100, 60, 0.5, true) - 100) < 0.2); assert.ok(Math.abs(count(100, 60) - 20) < 0.2); });
test('同じに見える数の一覧', () => assert.deepEqual(twins(40, 60, 120), [20, 40, 80, 100]));
test('記録した入力で、全ステージを星5個・失敗なしでクリアできる', () => { LEVELS.forEach((lv, i) => { const s = createState(lv, i); while (!s.win && s.t < DEMOS[i].length * 5 + 60) step(s, demoInput(i, s.t)); assert.ok(s.win, lv.name[0]); assert.equal(s.got, 5); assert.equal(s.crumples, 0); }); });
test('予測線は、実際の軌道と完全に一致する', () => { const s = createState(LEVELS[0]); for (let i = 0; i < 80; i++) step(s, i % 7 < 3); const path = predict(s, 1, 40); for (const q of path) { step(s, 1); assert.equal(s.p.x, q.x); assert.equal(s.p.y, q.y); } });

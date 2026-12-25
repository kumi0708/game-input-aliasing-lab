import test from 'node:test';
import assert from 'node:assert/strict';
import { LEVELS } from '../docs/js/levels.mjs';
import { solve } from '../tools/solve.mjs';
test('折り返しを使わない（30以下の）羽ばたきでは、どのステージもクリアが見つからない', () => { LEVELS.forEach((lv, i) => assert.equal(solve(lv, i, { max: 30, stars: false }), null, lv.name[0])); });
test('上限を外すと、同じ探索でクリアが見つかる', () => { LEVELS.forEach((lv, i) => assert.ok(solve(lv, i, { stars: false }), lv.name[0])); });

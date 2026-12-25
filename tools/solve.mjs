// 全ステージを自動でクリアし、入力の記録を docs/js/demo.mjs に書き出す（ビームサーチ）
import { writeFileSync } from 'node:fs';
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { createState, clone, step, MAX } from '../docs/js/core.mjs';
import { LEVELS } from '../docs/js/levels.mjs';
const HOLD = 5;
/** 5フレームごとに「押す・離す」を試す。max で羽ばたきの上限を下げられる（折り返しを使わない検証用） */
export function solve(lv, id, { beam = 420, stars = true, max = MAX } = {}) {
  let list = [{ s: createState(lv, id), prev: null, a: 0 }];
  for (let n = 0; n < 1200 && list.length; n++) {
    const seen = new Map();
    for (const node of list) for (const a of [0, 1]) {
      const s = clone(node.s);
      for (let k = 0; k < HOLD && !s.win && !s.out; k++) step(s, a);
      if (s.out || s.p.rate > max) continue;
      const next = { s, prev: node, a };
      if (s.win) { const seq = []; for (let q = next; q.prev; q = q.prev) seq.push(q.a); return { inputs: seq.reverse().join(''), state: s }; }
      if (stars && lv.stars.some((g, i) => !s.stars[i] && s.p.x > g.x + 15)) continue;
      const key = `${s.p.rate | 0},${s.p.y / 5 | 0},${s.p.vy * 2 | 0}`, old = seen.get(key);
      if (!old || s.p.x > old.s.p.x) seen.set(key, next);
    }
    // 次の星（なければ中央）に近く、上下動の小さい状態を優先しつつ、羽ばたきの速さが偏らないように残す
    const goal = s => lv.stars.find((g, i) => !s.stars[i] && g.x - s.p.x < 420)?.y ?? 118;
    const cost = s => Math.abs(s.p.y - goal(s)) + Math.abs(s.p.vy) * 12, rank = [...seen.values()].sort((a, b) => cost(a.s) - cost(b.s)), bucket = new Map(); list = [];
    for (const q of rank) { const k = q.s.p.rate / 3 | 0, c = bucket.get(k) ?? 0; if (c < 40) { bucket.set(k, c + 1); list.push(q); if (list.length >= beam) break; } }
  }
  return null;
}
/** ステージごとに別スレッドで解く */
const solveAll = () => Promise.all(LEVELS.map((_, i) => new Promise((ok, ng) => new Worker(new URL(import.meta.url), { workerData: i }).on('message', ok).on('error', ng))));
if (!isMainThread) { const r = solve(LEVELS[workerData], workerData); parentPort.postMessage(r && { inputs: r.inputs, clock: r.state.clock, got: r.state.got, beats: r.state.beats, counted: r.state.counted }); }
else if (process.argv[1] === import.meta.filename) {
  const all = await solveAll();
  all.forEach((r, i) => { if (!r) { console.log(`ステージ${i + 1}をクリアできない`); process.exitCode = 1; } else console.log(LEVELS[i].name[0], (r.clock / 60).toFixed(2) + '秒', '星', r.got, '/', LEVELS[i].stars.length, '羽ばたき', r.beats, '数えられた', r.counted); });
  if (!process.exitCode) writeFileSync(new URL('../docs/js/demo.mjs', import.meta.url), `// tools/solve.mjs が書き出した自動クリアの入力。1文字が${HOLD}フレーム\nexport const DEMOS = ${JSON.stringify(all.map(r => r.inputs), null, 1)};\nexport const demoInput = (i, t) => (DEMOS[i][t / ${HOLD} | 0] === '1' ? 1 : 0);\n`);
}

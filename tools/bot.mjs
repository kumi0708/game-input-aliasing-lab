// 反応の遅れとむらのある操作で遊ばせ、区間ごとの難しさを見積もる: node tools/bot.mjs [ステージ番号] [遅れフレーム]
import { createState, step, clone, fly, isBack } from '../docs/js/core.mjs';
import { LEVELS } from '../docs/js/levels.mjs';
const ids = process.argv[2] ? [process.argv[2] - 1] : [0, 1, 2], LAG = +(process.argv[3] ?? 9), RUNS = 30;
for (const id of ids) {
  const lv = LEVELS[id], fails = {}, made = []; let r = 1; const rnd = () => (r = (r * 48271) % 2147483647) / 2147483647;
  for (let n = 0; n < RUNS; n++) {
    const s = createState(lv, id), queue = Array(LAG).fill(0); let act = 0;
    for (let f = 0; f < 60 * 200 && !s.win; f++) {
      // 次の柱までに速さと高さの目標へ近づくよう、押す・離すの2案を短く先読みして選ぶ
      if (f % 4 === 0 && !s.out) {
        const p = s.p, next = lv.pillars.find(q => q.x > p.x - 8), sh = lv.shoji.find((q, i) => q.x > p.x - 6 && !s.broken[i]), far = next && next.x - p.x < 420, mid = far ? (next.top + next.bottom) / 2 : 120;
        const soon = lv.zones.find(z => z.kind === 'filter' && z.b > p.x && z.a - p.x < 190), wantBack = sh && sh.x - p.x < 330 && !soon, z40 = p.fs === 40, goal = wantBack ? (z40 ? 55 : 45) : 15;
        const cost = a => { const q = { ...p }; for (let i = 0; i < 26; i++) fly(lv, q, i < 8 ? a : (q.rate < goal ? 1 : 0)); return Math.abs(q.y + q.vy * 12 - mid) + Math.abs(q.rate - goal) * 2.2; };
        act = cost(1) + (rnd() - 0.5) * 14 < cost(0) ? 1 : 0;
      }
      queue.push(act); step(s, queue.shift());
      if (s.out === 1) { const k = `${Math.round(s.p.x / 10) * 10}:${s.why}`; fails[k] = (fails[k] ?? 0) + 1; }
    }
    made.push(s.win ? s.crumples : -1);
  }
  console.log(lv.name[0], '到達', made.filter(v => v >= 0).length, '/', RUNS, '失敗の平均', (made.reduce((a, b) => a + Math.max(0, b), 0) / RUNS).toFixed(1), fails);
}

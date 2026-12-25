// ステージ。x は進む向き、y は下向き（0が上、240が地面）
import { FLOOR } from './core.mjs';
const LOOK = { pencil: { w: 22, taper: 15 }, ruler: { w: 20, taper: 0 }, brush: { w: 16, taper: 18 } };

function build(name, theme, kind, script) {
  const lv = { name, theme, kind, pillars: [], shoji: [], zones: [], stars: [], cps: [{ x: 60, y: 120 }], signs: [], goal: 0 }; let x = 0;
  const q = {
    go: d => (x += d, q),
    /** 上下の柱。mid はすき間の中心、gap はすき間の高さ */
    gate: (mid, gap, k = lv.pillars.length) => (lv.pillars.push({ x, top: mid - gap / 2, bottom: mid + gap / 2, k, ...LOOK[kind] }), q),
    /** すき間を障子でふさいだ柱 */
    shoji: (mid, gap) => { q.gate(mid, gap); lv.shoji.push({ x, y: mid - gap / 2, h: gap }); return q; },
    star: (y, dx = 0) => (lv.stars.push({ x: x + dx, y }), q),
    cp: (y = 120) => (lv.cps.push({ x, y }), q),
    zone: (len, fs, k = 'read') => (lv.zones.push({ a: x, b: x + len, fs, kind: k }), q),
    sign: (ja, en) => (lv.signs.push({ x, ja, en }), q),
    sky: () => (lv.sky = x, q),
    goal: () => (lv.goal = x, q),
  };
  script(q); return lv;
}

export const LEVELS = [
  build(['朝のおりがみ山', 'Origami Morning'], 'morning', 'pencil', q => q
    .sign('押すと羽ばたきが速くなって、上がる。離すと下がる。', 'Hold to flap faster and rise. Let go to sink.')
    .go(560).gate(120, 124).go(230).gate(100, 116).go(230).gate(142, 112).star(142, 0).go(240).gate(104, 108)
    .go(170).cp(120)
    .sign('30をこえると折り返す。押すほど、下がる。', 'Past 30 the count folds back. Now holding makes you sink.')
    .go(470).star(120).go(120)
    .sign('障子は、折り返した速い羽なら破れる。', 'Only folded, faster wings can break the paper screens.')
    .go(240).shoji(112, 150)
    .go(240).cp(120).go(360).shoji(120, 136).go(190).shoji(120, 130).star(120, 80)
    .go(280).cp(120)
    .sign('ゆっくりにもどすときも、30を通る。そのとき、ふわっと上がる。', 'Slowing down passes 30 too, and lifts you on the way.')
    .go(330).gate(128, 104).go(240).gate(92, 104).star(92).go(330).shoji(116, 126).go(210).shoji(132, 120).go(300).star(100).go(120).goal()),

  build(['もみじの濾紙', 'Filter-Paper Maples'], 'maple', 'ruler', q => q
    .sign('白い濾紙の中では、30をこえた羽ばたきは数えられない。', 'Inside the white filter paper, flaps above 30 are not counted at all.')
    .go(520).zone(520, 60, 'filter').go(180).gate(116, 112).go(230).gate(138, 106).star(138).go(320).cp(120)
    .go(360).shoji(120, 132).go(300).zone(420, 60, 'filter').go(190).gate(104, 108).star(104).go(330).cp(120)
    .sign('濾紙に入る前に、30より下へもどす。', 'Drop below 30 before you enter the paper.')
    .go(350).shoji(130, 124).go(180).shoji(112, 120).star(112, 60).go(310).zone(480, 60, 'filter').go(150).gate(132, 102).go(220).gate(96, 104).star(96).go(220).cp(120)
    .go(330).shoji(110, 116).go(180).gate(126, 108).go(200).shoji(110, 112).go(300).zone(260, 60, 'filter').go(130).gate(120, 108).star(120).go(330).goal()),

  build(['四十コマの夜', 'Forty-Frame Night'], 'night', 'brush', q => q
    .sign('紫の空では、1秒に40回しか数えない。折り目は20に下がる。', 'Under violet sky, only 40 reads a second. The fold moves down to 20.')
    .go(480).zone(760, 40).go(330).gate(120, 124).go(300).gate(124, 118).star(124).go(290).cp(120)
    .go(360).shoji(118, 124).go(200).shoji(126, 118).star(126, 70).go(270).cp(120)
    .sign('40コマの空で障子を破るなら、55まで速く。', 'To break a screen at 40 reads, go all the way to 55.')
    .go(240).zone(720, 40).go(420).shoji(130, 150).star(130, 90).go(420).cp(120)
    .go(330).gate(110, 104).go(250).shoji(124, 116).go(190).gate(104, 108).star(104).go(260).cp(120)
    .sign('1秒に120回の空。もう、折り返さない。', '120 reads a second. Nothing folds back any more.')
    .go(160).sky().zone(2400, 120).go(420).star(-120).go(840).goal()),
];
export { FLOOR };

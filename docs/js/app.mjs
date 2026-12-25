import * as game from './game.mjs';
import * as lab from './lab.mjs';
import { $, lang, setLang, translate, t } from './dom.mjs';
import { soundOn, setSound, wake } from './audio.mjs';

let page = '';
function route() {
  const [p, sub] = location.hash.replace(/^#\/?/, '').split('/'), next = p === 'lab' ? p : 'play';
  for (const e of document.querySelectorAll('[data-page]')) e.hidden = e.id !== next;
  for (const a of document.querySelectorAll('[data-nav]')) a.dataset.nav === next ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current');
  if (next === 'play') { game.resize(); if (page !== 'play') game.title(); } else { if (page === 'play') game.leave(); lab.open(sub); scrollTo(0, 0); }
  page = next;
}
function labels() { $('#sound').textContent = soundOn() ? t('音 オン', 'Sound on') : t('音 オフ', 'Sound off'); $('#lang').textContent = t('English', '日本語'); }
$('#sound').onclick = () => { setSound(!soundOn()); wake(); labels(); };
$('#lang').onclick = () => { setLang(lang === 'ja' ? 'en' : 'ja'); labels(); game.stages(); if (page !== 'play') route(); };
$('.brand').onclick = $('[data-nav=play]').onclick = () => { if (page === 'play') game.title(); };
translate(); labels(); route();
addEventListener('hashchange', route); addEventListener('resize', game.resize);
requestAnimationFrame(function loop(now) { (page === 'lab' ? lab : game).frame(now); requestAnimationFrame(loop); });
if (new URLSearchParams(location.search).has('debug')) window.ori = game.debug;

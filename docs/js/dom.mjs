// 言語切替と小さな DOM 補助
export const store = { get(k) { try { return localStorage.getItem('orihane.' + k); } catch { return null; } }, set(k, v) { try { localStorage.setItem('orihane.' + k, v); } catch { /* 保存できなくても遊べる */ } } };
export let lang = store.get('lang') || (navigator.language.startsWith('ja') ? 'ja' : 'en');
export const t = (ja, en) => (lang === 'ja' ? ja : en);
export const $ = (q, el = document) => el.querySelector(q);
export const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
export function setLang(v) { lang = v; store.set('lang', v); translate(); }
export function translate(root = document) {
  document.documentElement.lang = lang; document.title = t('オリハネ', 'FOLDWING');
  for (const e of root.querySelectorAll('[data-ja]')) e.textContent = e.dataset[lang];
  for (const e of root.querySelectorAll('[data-ja-label]')) e.setAttribute('aria-label', e.getAttribute(`data-${lang}-label`));
}

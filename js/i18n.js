// طفّيها — the app speaks Arabic or English.
// Every sentence lives next to its translation: tr('عربي', 'English'). Static text in the HTML
// pages carries its English in data-en (and data-en-aria-label / -placeholder / -title / -alt);
// translateStatic() swaps it in. Arabic stays the default; English is chosen with the switch, or
// by opening a link with ?lang=en (for people reading about the app from abroad). The choice is
// kept on this device, and the page reloads when it changes so every screen is drawn again.
const KEY = 'tafiha.lang';

function pick() {
  if (typeof location === 'undefined') return 'ar'; // tests in Node
  if (/\/admin(\.html)?$/.test(location.pathname)) return 'ar'; // the team's admin area stays Arabic
  try {
    const q = new URLSearchParams(location.search).get('lang');
    if (q === 'en' || q === 'ar') { localStorage.setItem(KEY, q); return q; }
    const saved = localStorage.getItem(KEY);
    if (saved === 'en' || saved === 'ar') return saved;
  } catch { /* private mode: fall back to Arabic */ }
  return 'ar';
}

export const LANG = pick();
export const EN = LANG === 'en';
export const tr = (ar, en) => (EN ? en : ar);

// the locale for dates and times: Arabic month and day names with Latin digits, or British English
export const LOCALE = EN ? 'en-GB' : 'ar-JO-u-nu-latn';

// English plurals: plural(3, 'day') → '3 days'; plural(1, 'craving', 'cravings') → '1 craving'
export const plural = (n, one, many = one + 's') => `${n} ${n === 1 ? one : many}`;

export function setLang(lang) {
  try { localStorage.setItem(KEY, lang); } catch { /* stays as it is */ }
  const u = new URL(location.href);
  u.searchParams.delete('lang');
  location.replace(u.toString());
}

const ATTRS = ['aria-label', 'placeholder', 'title', 'alt', 'content'];
export function translateStatic(root = document) {
  if (!EN) return;
  root.querySelectorAll('[data-en]').forEach((el) => {
    // data-en-html marks the few places whose English keeps simple markup (<b>, <br>) of our own
    if (el.hasAttribute('data-en-html')) el.innerHTML = el.dataset.en;
    else el.textContent = el.dataset.en;
  });
  for (const a of ATTRS) {
    root.querySelectorAll(`[data-en-${a}]`).forEach((el) => el.setAttribute(a, el.getAttribute(`data-en-${a}`)));
  }
}

// direction and language of the page, set before anything is drawn
if (typeof document !== 'undefined') {
document.documentElement.lang = LANG;
document.documentElement.dir = EN ? 'ltr' : 'rtl';
if (EN) {
  const t = document.querySelector('title[data-en]');
  if (t) document.title = t.dataset.en;
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => translateStatic());
  else translateStatic();
}
}

// طفّيها — «حطّ طفّيها على شاشتك»: one tap from the home screen instead of finding the link again.
// Android and desktop Chrome/Edge get the browser's own install prompt; iPhone gets the two
// Safari steps; inside Instagram's (or another app's) browser it first asks to open the site in
// the real browser, because those can't add to the home screen. Hidden in the phone app, once
// installed, and after «لا، شكراً».
const LS = 'tafiha.install-dismissed';
const ua = () => navigator.userAgent || '';
const isIOS = () => /iPhone|iPad|iPod/.test(ua()) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const inApp = () => /Instagram|FBAN|FBAV|FB_IAB|TikTok|musical_ly|Snapchat|Line\//.test(ua());
const installed = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;

let deferred = null;
let onChange = () => {};
if (typeof window !== 'undefined') {
  addEventListener('beforeinstallprompt', (ev) => { ev.preventDefault(); deferred = ev; onChange(); });
  addEventListener('appinstalled', () => { deferred = null; try { localStorage.setItem(LS, '1'); } catch { /* hidden anyway */ } onChange(); });
}

function dismissed() { try { return localStorage.getItem(LS) === '1'; } catch { return false; } }

const SHARE = '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 15V4M8 8l4-4 4 4M6 11v8.5h12V11"/></svg>';
const PLUS = '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><rect x="4" y="4" width="16" height="16" rx="4"/><path d="M12 8.5v7M8.5 12h7"/></svg>';

// what to show, or null for nothing
function mode(native) {
  if (native || installed() || dismissed()) return null;
  if (inApp()) return 'inapp';
  if (isIOS()) return /CriOS|FxiOS|EdgiOS/.test(ua()) ? 'ios-other' : 'ios';
  if (deferred) return 'prompt';
  return null; // Firefox desktop and others: no way to install, so nothing to say
}

import { tr } from './i18n.js';

export function renderInstall(card, { native = false } = {}) {
  if (!card) return;
  onChange = () => renderInstall(card, { native });
  const m = mode(native);
  card.hidden = !m;
  if (!m) return;
  const body = {
    prompt: `<p class="card-sub">${tr('بتفتحه بكبسة متل أي تطبيق، وبيشتغل حتى بدون نت.', 'Open it with one tap like any app, and it works even offline.')}</p>
      <div class="inst-actions"><button class="btn btn-red" type="button" data-inst="go">${tr('ثبّته', 'Install it')}</button><button class="btn btn-soft" type="button" data-inst="no">${tr('لا، شكراً', 'No, thanks')}</button></div>`,
    ios: `<ol class="inst-steps">
        <li><i>1</i><span>${tr(`اكبس زر المشاركة ${SHARE} تحت بسفاري`, `Tap the Share button ${SHARE} at the bottom of Safari`)}</span></li>
        <li><i>2</i><span>${tr(`اختار «إضافة إلى الشاشة الرئيسية» ${PLUS}`, `Choose “Add to Home Screen” ${PLUS}`)}</span></li>
      </ol>
      <div class="inst-actions"><button class="btn btn-soft" type="button" data-inst="no">${tr('تمام، فهمت', 'OK, got it')}</button></div>`,
    'ios-other': `<p class="card-sub">${tr('على الآيفون الإضافة للشاشة بتزبط من سفاري. افتح tafiha.com بسفاري، وسجّل دخول بنفس حسابك.', 'On iPhone, adding to the Home Screen works from Safari. Open tafiha.com in Safari and sign in with the same account.')}</p>
      <div class="inst-actions"><button class="btn btn-soft" type="button" data-inst="no">${tr('تمام', 'OK')}</button></div>`,
    inapp: `<p class="card-sub">${tr('إنت فاتح طفّيها من جوّا تطبيق ثاني. افتحه بالمتصفح (من زر «…» فوق، ثم «فتح بالمتصفح») حتى تقدر تحطه على شاشتك، وسجّل دخول بنفس حسابك.', 'You\u2019ve opened Tafiha inside another app. Open it in your browser (from the “…” button at the top, then “Open in browser”) so you can add it to your screen, and sign in with the same account.')}</p>
      <div class="inst-actions"><button class="btn btn-soft" type="button" data-inst="copy">${tr('انسخ الرابط', 'Copy the link')}</button><button class="btn btn-soft" type="button" data-inst="no">${tr('بعدين', 'Later')}</button></div>`,
  }[m];
  card.innerHTML = `<div class="card-head"><img class="head-ico" src="assets/icon-192.png" alt="" width="192" height="192"><h2 class="card-title">${tr('حطّ طفّيها على شاشتك', 'Put Tafiha on your home screen')}</h2></div>${body}`;
  card.querySelectorAll('[data-inst]').forEach((b) => {
    b.onclick = async () => {
      const what = b.dataset.inst;
      if (what === 'go' && deferred) {
        const ev = deferred;
        deferred = null;
        ev.prompt();
        const choice = await ev.userChoice.catch(() => null);
        if (choice?.outcome === 'accepted') { try { localStorage.setItem(LS, '1'); } catch { /* fine */ } }
      } else if (what === 'copy') {
        try { await navigator.clipboard.writeText('https://tafiha.com/'); b.textContent = tr('انسخ ✓', 'Copied ✓'); } catch { b.textContent = 'tafiha.com'; }
        return;
      } else {
        try { localStorage.setItem(LS, '1'); } catch { /* hidden for this visit */ }
      }
      renderInstall(card, { native });
    };
  });
}

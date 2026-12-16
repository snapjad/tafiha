// طفّيها — the «ما بدي إيميلات التذكير» link in every reminder email (supabase/mail.sql).
// The link carries a signed token; the database checks it, so no sign-in is needed.
import { SUPABASE_URL, SUPABASE_ANON } from './config.js';
import { tr } from './i18n.js';

const title = document.getElementById('unsubTitle');
const text = document.getElementById('unsubText');
const show = (t, p) => { if (title) title.textContent = t; if (text) text.textContent = p; };

async function run() {
  const t = new URLSearchParams(location.search).get('t') || '';
  history.replaceState(null, '', location.pathname); // the token doesn't stay in the address bar
  if (!/^[0-9a-f-]{36}\.[0-9a-f]{32}$/.test(t)) {
    show(tr('الرابط ناقص', 'The link is incomplete'), tr('افتح الرابط من الإيميل كامل، أو وقّف الإيميلات من الإعدادات بالتطبيق.', 'Open the full link from the email, or stop the emails from the settings in the app.'));
    return;
  }
  try {
    const res = await fetch(`${SUPABASE_URL}/rest/v1/rpc/tafiha_mail_unsubscribe`, {
      method: 'POST',
      headers: { apikey: SUPABASE_ANON, Authorization: `Bearer ${SUPABASE_ANON}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ t }),
    });
    const ok = res.ok && (await res.json()) === true;
    if (ok) show(tr('وقّفنا إيميلات التذكير', 'Reminder emails stopped'), tr('ما رح يوصلك منا إيميلات تذكير بعد هيك. بتقدر ترجّعها بأي وقت من الإعدادات بالتطبيق. إيميلات الحساب الضرورية، متل رمز تغيير كلمة السر، بتضل توصل.', 'You won’t get any more reminder emails from us. You can turn them back on at any time from the settings in the app. Essential account emails, such as a password-change code, will still arrive.'));
    else show(tr('الرابط ما اشتغل', 'The link didn’t work'), tr('جرّب الرابط من آخر إيميل وصلك، أو وقّف الإيميلات من الإعدادات بالتطبيق.', 'Try the link from the latest email you received, or stop the emails from the settings in the app.'));
  } catch {
    show(tr('ما قدرنا نوصل', 'We couldn’t connect'), tr('تأكد من النت وافتح الرابط كمان مرة.', 'Check your internet connection and open the link again.'));
  }
}
run();

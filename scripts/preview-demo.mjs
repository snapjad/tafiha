// Local-only preview with made-up journeys, to look at every page without an account: signing in only
// works on tafiha.com (the bot check is tied to it). The account library is swapped for a small
// stand-in that keeps the journey in this browser, so nothing real is read or changed.
//   npm run preview:demo  →  http://127.0.0.1:5187/?demo=week   (prep, first, week, slips, month, station, year; &lang=en)
import http from 'node:http';
import { createPreview } from './preview.mjs';
import * as S from '../js/store.js';
import { buildReport } from '../js/plan.js';

const now = Date.now();
const NAME = 'جاد';
const at = (daysAgo, h, m = 0) => { const d = new Date(now - daysAgo * S.DAY); d.setHours(h, m, 0, 0); return d.getTime(); };

const answers = (more) => ({
  name: NAME, age: '25-34', pregnancy: 'no', products: ['cig'], cig_perDay: 20, cig_packPrice: 2.85, cig_packSize: 20,
  ftnd_ttfc: '5', ftnd_forbidden: true, ftnd_hate: 'first', ftnd_morning: true, ftnd_ill: false, attempts: '1-2',
  withdrawal: ['irritable', 'sleep'], triggers: ['coffee', 'meal', 'stress', 'friends'], places: ['car', 'work'],
  homeSmokers: false, friends: 'most', importance: 9, confidence: 6, reasons: ['health', 'money', 'family'],
  conditions: [], meds: [], rx: 'none', nrt_now: 'none', nrt_pref: 'gum', quitMode: 'done', when: 'custom', ...more,
});
const start = (a) => S.createFromAssessment(a, buildReport(a).tx);

// five days in, off a vape; or forty days in, off cigarettes
function smokeFree(days, more = {}) {
  const quitAt = now - days * S.DAY;
  const s = start(answers({ quitAt, pastDate: quitAt, assessedAt: quitAt + 600000, ...more }));
  s.journeyAt = quitAt;
  const n = Math.floor(days);
  const crave = (d, h, m, trigger, before, after) => {
    const t = at(d, h, m);
    if (t > quitAt && t < now) s.cravings.push({ at: t, dur: 190000, outcome: 'beaten', before, after, trigger, gum: false });
  };
  for (let d = n; d >= 0; d--) {
    crave(d, 9, 10 + (d % 7), 'coffee', Math.max(4, 9 - ((n - d) % 6)), 3);
    if (d % 2) crave(d, 14, 40, 'meal', 6, 2);
    if (d % 3 === 0) crave(d, 21, 15, 'friends', 8, 4);
    if (d % 5 === 0) crave(d, 17, 30, 'stress', 7, 5);
    if (d > 0 && d < n) s.checkins.push(S.startOfDay(now - d * S.DAY));
  }
  return s;
}

const vape = {
  products: ['vape'], vp_kind: 'disposable', vp_price: 8, vp_days: 4, vp_puffs: 6000, vp_nicotine: 50, vp_times: '15-19',
  vp_ttfu: '5', vp_night: false, vp_hard: true, vp_crave: true, vp_urge: 'high', vp_forbidden: true, vp_irritable: true,
  vp_anxious: true, nrt_pref: 'none',
};
const month = smokeFree(40.3);
month.goal = { title: 'سفرة للعقبة', amount: 150 };
month.deposits.push({ id: '3f2504e0-4f89-41d3-9a0c-0305e82c3301', at: at(10, 12), cents: 4000, note: '' });
month.nrtBoxes = [{ at: at(6, 11), kind: 'gum', count: 30, mg: 4, price: 6, free: false }];
const quitDay = at(-4, 8);
const prep = start(answers({ quitMode: 'future', approach: 'abrupt', futureDate: quitDay, quitAt: quitDay, assessedAt: now }));
prep.prep = { notice: true, delay: true };
const slipped = smokeFree(12.4);
slipped.slips.push({ at: at(3, 22), n: 1 }, { at: at(7, 19), n: 2 });
const journeys = { prep, first: smokeFree(0.3), week: smokeFree(5.8, vape), slips: slipped, month, station: smokeFree(45.2), year: smokeFree(412.5) };

const standIn = `(() => {
  const journeys = ${JSON.stringify(journeys)};
  const asked = new URLSearchParams(location.search).get('demo');
  if (journeys[asked]) sessionStorage.setItem('demo', asked);
  const kind = sessionStorage.getItem('demo') || 'week', key = 'demo:' + kind;
  const user = { id: 'demo-' + kind, email: 'demo@example.com', user_metadata: { full_name: ${JSON.stringify(NAME)} } };
  const read = () => JSON.parse(localStorage.getItem(key) || 'null') || { data: journeys[kind], rev: 1 };
  const call = async (name, args) => {
    if (name.endsWith('pull')) return { data: read() };
    if (!name.endsWith('push')) return { error: { message: 'demo' } };
    const row = read();
    if (args.base !== row.rev) return { data: -1 };
    localStorage.setItem(key, JSON.stringify({ data: args.d, rev: row.rev + 1 }));
    return { data: row.rev + 1 };
  };
  const no = async () => ({ error: { message: 'demo' } });
  window.supabase = { createClient: () => ({
    auth: {
      getSession: async () => ({ data: { session: { user } } }), getUser: async () => ({ data: { user } }),
      onAuthStateChange: () => ({ data: { subscription: { unsubscribe() {} } } }), updateUser: async () => ({ data: { user } }),
      signUp: no, signInWithPassword: no, signInWithOAuth: no, resetPasswordForEmail: no, resend: no, verifyOtp: no, signOut: no,
    },
    rpc: (name, args) => { const p = call(name, args); p.abortSignal = () => p; return p; },
    channel: () => { const c = { on: () => c, subscribe: () => c, send() {} }; return c; }, removeChannel() {},
  }) };
})();`;

const app = await createPreview();
const port = Number(process.env.PORT || 5187);
http.createServer((req, res) => {
  const path = new URL(req.url, 'http://127.0.0.1').pathname;
  if (path === '/sw.js') { res.writeHead(404); res.end(); return; } // nothing kept offline here
  if (path !== '/js/vendor/supabase.js') { app.emit('request', req, res); return; }
  res.writeHead(200, { 'Content-Type': 'text/javascript; charset=utf-8', 'Cache-Control': 'no-store' });
  res.end(standIn);
}).listen(port, '127.0.0.1', () => {
  for (const [k, text] of [['prep', 'four days before the quit day'], ['first', 'the first hours'], ['week', 'five days off a vape'], ['slips', 'twelve days with two slips'], ['month', 'forty days off cigarettes'], ['station', 'standing at a station'], ['year', 'past the last step']]) console.log(`http://127.0.0.1:${port}/?demo=${k}  ${text}`);
});

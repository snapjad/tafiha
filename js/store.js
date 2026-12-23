// طفّيها — state, persistence and all the numbers the dashboard shows.
import { assertState } from './security.js';
import { latinDigits } from './validate.js';
import { tr, EN } from './i18n.js';
const KEY = 'tafiha.v1';
let accountId = null;
const storageKey = () => accountId ? `${KEY}:${accountId}` : KEY;

export function selectAccount(id = null) { accountId = id; }
export function guestDismissed() { try { return localStorage.getItem(`tafiha.guest-dismissed:${accountId}`) === '1'; } catch { return false; } }
export function dismissGuest() { try { localStorage.setItem(`tafiha.guest-dismissed:${accountId}`, '1'); } catch { /* optional preference */ } }

export function loadGuest() {
  let raw;
  try { raw = localStorage.getItem(KEY); } catch { return null; }
  return raw ? assertState(JSON.parse(raw)) : null;
}

// Only retire the old copy after the account copy has been written successfully.
export function retireGuest() {
  if (!accountId || !load()) return false;
  try { localStorage.removeItem(KEY); return true; } catch { return false; }
}
export const DAY = 86400000;
const HOUR = 3600000;
const MIN = 60000;

export const HABITS = {
  cig: { label: tr('سجاير', 'Cigarettes') },
  vape: { label: tr('فيب', 'Vape') },
  argileh: { label: tr('أرجيلة', 'Shisha') },
};

export const VAPE_KINDS = {
  disposable: { label: tr('جهاز استعمال مرة', 'Disposable vape'), unit: tr('جهاز', 'device') },
  pod: { label: tr('بودات', 'Pods'), unit: tr('بود', 'pod') },
  liquid: { label: tr('ليكويد', 'E-liquid'), unit: tr('قنينة', 'bottle') },
};

export const TRIGGERS = [
  { id: 'coffee', label: tr('قهوة', 'Coffee') },
  { id: 'stress', label: tr('توتر', 'Stress') },
  { id: 'friends', label: tr('مع الشباب', 'With friends') },
  { id: 'meal', label: tr('بعد الأكل', 'After eating') },
  { id: 'bored', label: tr('ملل', 'Boredom') },
  { id: 'car', label: tr('بالسيارة', 'In the car') },
  { id: 'wake', label: tr('أول ما أصحى', 'Right after waking up') },
  { id: 'other', label: tr('غير هيك', 'Something else') },
];

// General guidance from WHO ("health benefits of smoking cessation") and the NHS
// quit timeline, filtered per habit. `smoke` = only for burnt tobacco
// (cigarettes, argileh); `vapeOnly` = shown when nothing burnt was used.
export const MILESTONES = [
  { id: '20m', at: 20 * MIN, name: tr('20 دقيقة', '20 minutes'), text: tr('نبض قلبك وضغطك بلّشوا يرجعوا لطبيعتهم.', 'Your heart rate and blood pressure have started to return to normal.') },
  { id: '12h', at: 12 * HOUR, name: tr('12 ساعة', '12 hours'), text: tr('أول أكسيد الكربون بدمّك رجع لمستواه الطبيعي.', 'The carbon monoxide in your blood is back to a normal level.'), smoke: true },
  { id: '2d', at: 48 * HOUR, name: tr('يومين', '2 days'), text: tr('حاسّة الشم والطعم بلّشت تتحسن.', 'Your senses of smell and taste have started to improve.'), smoke: true },
  { id: '3d', at: 72 * HOUR, name: tr('3 أيام', '3 days'), text: tr('أعراض الانسحاب عادةً بتكون بأعلى حالاتها، ومن هون بتبلّش تخف.', 'Withdrawal symptoms are usually at their strongest now, and from here they start to ease.') },
  { id: '1w', at: 7 * DAY, name: tr('أسبوع', '1 week'), text: tr('عدّيت أصعب أسبوع. الرغبات بتصير أقصر وأبعد عن بعض.', 'You\'ve made it through the hardest week. Cravings get shorter and further apart.') },
  { id: '2w-smoke', at: 14 * DAY, name: tr('أسبوعين', '2 weeks'), text: tr('دورتك الدموية ورئتك بيبلّشوا يتحسنوا، والمشي والدرج بيصيروا أسهل.', 'Your circulation and lungs start to improve, and walking and climbing stairs get easier.'), smoke: true },
  { id: '2w-vape', at: 14 * DAY, name: tr('أسبوعين', '2 weeks'), text: tr('نومك وتركيزك بيبلّشوا يرجعوا لطبيعتهم.', 'Your sleep and concentration start to return to normal.'), vapeOnly: true },
  { id: '1m', at: 30 * DAY, name: tr('شهر', '1 month'), text: tr('أغلب أعراض الانسحاب بتكون خفّت كتير أو راحت.', 'Most withdrawal symptoms have eased a lot or gone.') },
  { id: '3m-smoke', at: 90 * DAY, name: tr('3 شهور', '3 months'), text: tr('السعال وضيق النفس بيبلّشوا يخفّوا ورئتك بتشتغل أحسن.', 'Coughing and shortness of breath start to ease, and your lungs work better.'), smoke: true },
  { id: '3m-vape', at: 90 * DAY, name: tr('3 شهور', '3 months'), text: tr('العادة صارت أضعف بكتير والرغبات صارت نادرة.', 'The habit is much weaker now, and cravings have become rare.'), vapeOnly: true },
  { id: '1y-smoke', at: 365 * DAY, name: tr('سنة', '1 year'), text: tr('خطر أمراض القلب التاجية صار تقريباً نص خطر المدخّن.', 'Your risk of coronary heart disease is now about half that of a smoker.'), smoke: true },
  { id: '1y-vape', at: 365 * DAY, name: tr('سنة', '1 year'), text: tr('سنة كاملة بلا فيب. إنت حارس من زمان.', 'A whole year without vaping. You\'ve been a Guardian for a long time.'), vapeOnly: true },
  { id: '5y', at: 5 * 365 * DAY, name: tr('5 سنين', '5 years'), text: tr('خطر الجلطة الدماغية بينزل وبيقرب من خطر اللي عمره ما دخّن.', 'Your risk of stroke falls and gets close to that of someone who has never smoked.'), smoke: true },
  { id: '10y', at: 10 * 365 * DAY, name: tr('10 سنين', '10 years'), text: tr('خطر سرطان الرئة صار تقريباً نص خطر المدخّن.', 'Your risk of lung cancer is now about half that of a smoker.'), smoke: true },
];

// Builds a profile from the onboarding answers (and fills anything missing).
export function createState(a = {}) {
  const on = a.habits || ['cig'];
  return {
    v: 1,
    name: (a.name || '').trim(),
    quitAt: Math.min(a.quitAt || Date.now(), Date.now()),
    journeyAt: Math.min(a.journeyAt || a.quitAt || Date.now(), Date.now()),
    habits: {
      cig: { active: on.includes('cig'), perDay: 20, packSize: 20, packPrice: 2.85, ...a.cig },
      vape: { active: on.includes('vape'), kind: 'disposable', unitPrice: 8, daysPerUnit: 4, puffs: 6000, ...a.vape },
      argileh: { active: on.includes('argileh'), perWeek: 3, price: 3.5, ...a.argileh },
    },
    nrt: {
      active: !!a.nrt, mg: 4, packPrice: 6, packCount: 30, dailyMax: 15,
      packs: a.nrt ? [Date.now()] : [], logs: [], ...(a.nrt || {}),
    },
    cravings: [],
    slips: [],
    checkins: [],
    deposits: [],
    tobaccoExpenses: [],
    savingsCarryCents: 0,
    goal: null,
  };
}

// patch step-down from the strength someone already uses (product labels)
export function stepsFrom(mg) {
  const table = {
    21: [{ mg: 21, weeks: 6 }, { mg: 14, weeks: 2 }, { mg: 7, weeks: 2 }],
    14: [{ mg: 14, weeks: 6 }, { mg: 7, weeks: 2 }],
    7: [{ mg: 7, weeks: 2 }],
    25: [{ mg: 25, weeks: 8 }, { mg: 15, weeks: 2 }, { mg: 10, weeks: 2 }],
    15: [{ mg: 15, weeks: 2 }, { mg: 10, weeks: 2 }],
    10: [{ mg: 10, weeks: 2 }],
  };
  return table[mg] || table[21];
}

// Profile from the intake interview. `prev` keeps history (logs, cravings, goal) on a re-take.
export function createFromAssessment(a, tx, prev = null) {
  const now = Date.now();
  const usingGum = a.nrt_now === 'gum' || a.nrt_now === 'both';
  const usingPatch = a.nrt_now === 'patch' || a.nrt_now === 'both';
  const gumOn = usingGum || tx.form === 'gum' || tx.form === 'both';
  const patchOn = usingPatch || tx.form === 'patch' || tx.form === 'both';
  const s = createState({
    name: a.name,
    habits: a.products,
    quitAt: a.quitAt,
    cig: { perDay: a.cig_perDay, packPrice: a.cig_packPrice, packSize: a.cig_packSize },
    vape: { kind: a.vp_kind, unitPrice: a.vp_price, daysPerUnit: a.vp_days, puffs: a.vp_puffs || 6000 },
    argileh: { perWeek: a.ar_perWeek, price: a.ar_price },
    nrt: gumOn ? {
      mg: usingGum ? a.gum_mg : tx.gumMg,
      dailyMax: usingGum ? a.gum_max : 15,
      packPrice: usingGum ? a.gum_price : 6,
      packCount: usingGum ? a.gum_count : 30,
      packs: usingGum ? [now] : [],
      logs: [],
    } : null,
  });
  // times in the future are allowed here: a planned quit day
  s.quitAt = a.quitAt;
  s.journeyAt = Math.min(a.quitAt, a.assessedAt || now, now);
  s.assessment = a;
  s.patch = {
    active: patchOn,
    steps: usingPatch ? stepsFrom(a.patch_mg) : tx.patchSteps,
    hours: [25, 15, 10].includes(a.patch_mg) ? 16 : 24,
    packPrice: usingPatch ? a.patch_price : 12,
    packCount: usingPatch ? a.patch_count : 7,
    packs: usingPatch ? [now] : [],
    logs: [],
  };
  s.prep = {};
  s.smokes = [];
  if (prev) {
    s.smokes = prev.smokes || [];
    s.nrt.logs = prev.nrt?.logs || [];
    s.nrt.packs = prev.nrt?.packs?.length ? prev.nrt.packs : s.nrt.packs;
    s.patch.logs = prev.patch?.logs || [];
    s.patch.packs = prev.patch?.packs?.length ? prev.patch.packs : s.patch.packs;
    s.nrtBoxes = prev.nrtBoxes || [];
    s.cravings = prev.cravings || [];
    s.slips = prev.slips || [];
    s.goal = prev.goal || null;
    s.prep = prev.prep || {};
    // a later quit day is a new start: the money starts from zero, like restartJourney
    const fresh = a.quitAt > prev.quitAt;
    s.deposits = fresh ? [] : prev.deposits || [];
    s.tobaccoExpenses = fresh ? [] : prev.tobaccoExpenses || [];
    s.journeyAt = fresh ? s.journeyAt : journeyStart(prev);
    s.savingsCarryCents = fresh ? 0 : prev.savingsCarryCents || 0;
    s._t = { ...prev._t };
    s._del = { ...prev._del };
  }
  return s;
}

// null means "no profile yet" → the app shows the intake interview
export function load() {
  let raw;
  try { raw = localStorage.getItem(storageKey()); } catch { return null; }
  return raw ? assertState(JSON.parse(raw)) : null;
}

export function save(s) {
  assertState(s);
  try { localStorage.setItem(storageKey(), JSON.stringify(s)); return true; } catch { return false; }
}

export function reset() {
  try { localStorage.removeItem(storageKey()); localStorage.removeItem(`tafiha.guest-dismissed:${accountId}`); } catch (e) { /* ignore */ }
  return null;
}

// ---------------------------------------------------------------- numbers
export const elapsed = (s, now = Date.now()) => Math.max(0, now - s.quitAt);
export const daysFloat = (s, now) => elapsed(s, now) / DAY;
export const journeyStart = (s) => s.journeyAt || Math.min(s.quitAt, s.assessment?.assessedAt || s.quitAt);

// Money starts on the quit day, as the savings card says: before it he's still paying for smoking,
// so nothing is saved yet. Gum and patches count from the interview, because they're often bought
// while getting ready.
export function journeyMoney(s, now = Date.now()) {
  const start = s.quitAt;
  const inRange = (t) => t >= start && t <= now;
  const gross = dailyCost(s) * elapsed(s, now) / DAY;
  const type = primaryHabit(s), h = s.habits[type];
  const unitCost = type === 'cig' ? h.packPrice / h.packSize : type === 'argileh' ? h.price : 0;
  const units = (s.smokes || []).filter(inRange).length
    + s.slips.filter((x) => !x.reset && inRange(x.at)).reduce((sum, x) => sum + (x.n || 1), 0);
  const tobacco = units * unitCost + (s.tobaccoExpenses || []).filter((x) => inRange(x.at)).reduce((sum, x) => sum + x.cents / 100, 0);
  const boughtFrom = Math.min(journeyStart(s), start);
  const nrt = boxSpent(s, 'gum', boughtFrom, now) + boxSpent(s, 'patch', boughtFrom, now);
  return { gross, tobacco, nrt, net: gross - tobacco - nrt };
}

export function activeHabits(s) {
  return Object.keys(HABITS).filter((k) => s.habits[k]?.active);
}

export function primaryHabit(s) {
  return activeHabits(s)[0] || 'cig';
}

export function costPerDay(type, h) {
  if (type === 'cig') return (h.perDay / h.packSize) * h.packPrice;
  if (type === 'vape') return h.unitPrice / Math.max(0.1, h.daysPerUnit);
  if (type === 'argileh') return (h.perWeek * h.price) / 7;
  return 0;
}

export function dailyCost(s) {
  return activeHabits(s).reduce((a, k) => a + costPerDay(k, s.habits[k]), 0);
}

export const gumPrice = (s) => s.nrt.packPrice / Math.max(1, s.nrt.packCount);

export const patchPrice = (s) => (s.patch ? s.patch.packPrice / Math.max(1, s.patch.packCount) : 0);

// ---------------------------------------------------------------- boxes of gum and patches
// Every box bought (or given free by a quit clinic) is one entry: when, how many pieces, what
// strength, what it cost. Its price comes off the savings on the day it was bought; pieces
// taken afterwards only count down the stock. Boxes from before this list existed are bare
// timestamps in nrt.packs / patch.packs and read with that treatment's price and count.
export const BOX_KINDS = ['gum', 'patch'];
const treatmentOf = (s, kind) => (kind === 'patch' ? s.patch : s.nrt);

export function boxes(s, kind) {
  const t = treatmentOf(s, kind);
  const own = (s.nrtBoxes || []).filter((b) => b.kind === kind);
  const seen = new Set(own.map((b) => b.at));
  const legacy = (t?.packs || []).filter((at) => !seen.has(at)).map((at) => ({
    at, kind, count: t.packCount, mg: kind === 'gum' ? t.mg : null, price: t.packPrice, free: !(t.packPrice > 0), legacy: true,
  }));
  return [...legacy, ...own].sort((a, b) => a.at - b.at);
}

export function addBox(s, { kind, count, mg = null, price = 0, free = false }, now = Date.now()) {
  if (!BOX_KINDS.includes(kind) || !Number.isFinite(count) || count < 1 || count > 1000) throw new Error('Invalid box');
  const cost = free ? 0 : Math.max(0, Math.round((Number(price) || 0) * 100) / 100);
  let at = now;
  // the time is the box's id when two phones merge, so no two boxes share one
  while ((s.nrtBoxes || []).some((b) => b.at === at) || boxes(s, kind).some((b) => b.at === at)) at += 1;
  const box = { at, kind, count: Math.round(count), mg: Number.isFinite(mg) ? mg : null, price: cost, free: !!free || cost === 0 };
  (s.nrtBoxes ||= []).push(box);
  const t = treatmentOf(s, kind);
  if (t) {
    // the latest box sets what the cards show and what the next box starts from
    t.packCount = box.count;
    t.packPrice = box.price;
    if (kind === 'gum' && box.mg) t.mg = box.mg;
  }
  return box;
}

export function removeBox(s, kind, at) {
  const i = (s.nrtBoxes || []).findIndex((b) => b.kind === kind && b.at === at);
  if (i > -1) { s.nrtBoxes.splice(i, 1); return true; }
  const t = treatmentOf(s, kind);
  const j = t?.packs?.indexOf(at) ?? -1;
  if (j > -1) { t.packs.splice(j, 1); return true; }
  return false;
}

// what the boxes bought in a stretch of time cost (free ones cost nothing)
export function boxSpent(s, kind, from, to = Date.now()) {
  if (!treatmentOf(s, kind)) return 0;
  return boxes(s, kind).filter((b) => b.at >= from && b.at <= to && !b.free).reduce((sum, b) => sum + (b.price || 0), 0);
}

export const boxPieces = (s, kind) => boxes(s, kind).reduce((sum, b) => sum + (b.count || 0), 0);

// gum and patches bought since the current quit date (a restart starts the count again)
export function nrtSpent(s, now = Date.now()) {
  const gum = s.nrt.active ? boxSpent(s, 'gum', s.quitAt, now) : 0;
  const patch = s.patch?.active ? boxSpent(s, 'patch', s.quitAt, now) : 0;
  return gum + patch;
}

export function patchedToday(s, now = Date.now()) {
  const sod = startOfDay(now);
  return (s.patch?.logs || []).some((t) => t >= sod);
}

export function patchStock(s) {
  if (!s.patch) return 0;
  return Math.max(0, boxPieces(s, 'patch') - s.patch.logs.length);
}

// slips since the current quit date; each one is a cigarette (or a session) smoked
export const slipsNow = (s) => s.slips.filter((x) => !x.reset && x.at >= s.quitAt);
export const slipUnits = (s) => slipsNow(s).reduce((a, x) => a + (x.n || 1), 0);

// what one slip costs, for the main habit
export function slipCost(s) {
  const type = primaryHabit(s);
  const h = s.habits[type];
  if (type === 'cig') return slipUnits(s) * (h.packPrice / h.packSize);
  if (type === 'argileh') return slipUnits(s) * h.price;
  return 0;
}

export function money(s, now) {
  const gross = Math.max(0, dailyCost(s) * daysFloat(s, now) - slipCost(s));
  const nrt = nrtSpent(s, now);
  return { gross, nrt, net: gross - nrt };
}

export const MAX_DEPOSIT_CENTS = 99999999;
export function parseMoneyCents(value) {
  const valueText = latinDigits(String(value)).trim().replace(/\u066b|,/g, '.');
  if (!/^(?:\d{1,7}(?:\.\d{1,2})?|\.\d{1,2})$/.test(valueText)) return null;
  const [whole, fraction = ''] = valueText.split('.');
  const cents = Number(whole || 0) * 100 + Number(fraction.padEnd(2, '0'));
  return cents > 0 && cents <= MAX_DEPOSIT_CENTS ? cents : null;
}

export function savings(s, now = Date.now()) {
  const amounts = journeyMoney(s, now);
  // what's due is the net saving: gum and patches were paid from the same money
  const earnedCents = (s.savingsCarryCents || 0) + Math.round(amounts.net * 100);
  const depositedCents = (s.deposits || []).reduce((sum, entry) => sum + entry.cents, 0);
  return { earnedCents, depositedCents, dueCents: Math.max(0, earnedCents - depositedCents), aheadCents: Math.max(0, depositedCents - earnedCents) };
}

export function addDeposit(s, { cents, at = Date.now(), note = '' }, now = Date.now()) {
  if (!Number.isSafeInteger(cents) || cents <= 0 || cents > MAX_DEPOSIT_CENTS || !Number.isSafeInteger(at) || at <= 0 || at > now + 60000 || typeof note !== 'string' || note.trim().length > 80) throw new Error('Invalid deposit');
  const entry = { id: crypto.randomUUID(), at, cents, note: note.trim() };
  (s.deposits ||= []).push(entry);
  return entry;
}

// a restart starts everything again from zero: the counter, the savings and the deposits
export function restartJourney(s, now = Date.now()) {
  s.journeyAt = now;
  s.savingsCarryCents = 0;
  s.deposits = [];
  s.tobaccoExpenses = [];
  s.slips.push({ at: now, reset: true });
  s.quitAt = now;
  if (s.assessment) s.assessment = { ...s.assessment, quitAt: now, quitMode: 'done', approach: 'abrupt' };
}

// What the dashboard counts as "not consumed" for the main habit.
export function avoided(s, now) {
  const type = primaryHabit(s);
  const h = s.habits[type];
  const d = daysFloat(s, now);
  if (type === 'cig') {
    const units = Math.max(0, h.perDay * d - slipUnits(s));
    return {
      units, unitLabel: tr('سيجارة ما دخّنتها', 'cigarettes not smoked'),
      packs: units / h.packSize, packLabel: tr('باكيت ما اشتريتها', 'packs not bought'),
    };
  }
  if (type === 'vape') {
    const kind = VAPE_KINDS[h.kind] || VAPE_KINDS.disposable;
    const units = d / Math.max(0.1, h.daysPerUnit);
    const puffs = h.kind === 'disposable' && h.puffs ? units * h.puffs : null;
    return puffs != null
      ? { units: puffs, unitLabel: tr('سحبة ما سحبتها', 'puffs not taken'), packs: units, packLabel: tr(`${kind.unit} ما اشتريته`, `${kind.unit}s not bought`) }
      : { units, unitLabel: tr(`${kind.unit} ما اشتريته`, `${kind.unit}s not bought`), packs: d * 24, packLabel: tr('ساعة بلا فيب', 'hours without vaping') };
  }
  const heads = Math.max(0, (h.perWeek / 7) * d - slipUnits(s));
  return { units: heads, unitLabel: tr('راس ما شربته', 'shisha sessions skipped'), packs: d / 7, packLabel: tr('أسبوع بلا أرجيلة', 'weeks without shisha') };
}

export function milestonesFor(s) {
  const types = activeHabits(s);
  const smoke = types.includes('cig') || types.includes('argileh');
  return MILESTONES.filter((m) => (m.smoke ? smoke : m.vapeOnly ? !smoke : true));
}

export function nextMilestone(s, now) {
  const e = elapsed(s, now);
  const list = milestonesFor(s);
  const i = list.findIndex((m) => m.at > e);
  if (i === -1) return null;
  const prev = i > 0 ? list[i - 1].at : 0;
  return { ...list[i], left: list[i].at - e, progress: (e - prev) / (list[i].at - prev) };
}

export function startOfDay(t) {
  const d = new Date(t);
  d.setHours(0, 0, 0, 0);
  return d.getTime();
}

export function gumToday(s, now = Date.now()) {
  const sod = startOfDay(now);
  return s.nrt.logs.filter((t) => t >= sod).length;
}

export function gumStock(s) {
  return Math.max(0, boxPieces(s, 'gum') - s.nrt.logs.length);
}

export function perDayCounts(list, now = Date.now(), days = 7, pick = (x) => x) {
  const sod = startOfDay(now);
  const out = [];
  for (let i = days - 1; i >= 0; i--) {
    const from = sod - i * DAY;
    const to = from + DAY;
    out.push({ day: from, n: list.filter((x) => pick(x) >= from && pick(x) < to).length });
  }
  return out;
}

export function triggerCounts(s) {
  const c = {};
  s.cravings.forEach((x) => { if (x.trigger) c[x.trigger] = (c[x.trigger] || 0) + 1; });
  return TRIGGERS.map((t) => ({ ...t, n: c[t.id] || 0 }))
    .filter((t) => t.n > 0).sort((a, b) => b.n - a.n);
}

export const beaten = (s) => s.cravings.filter((c) => c.outcome === 'beaten').length;

// ---------------------------------------------------------------- words
const few = (n) => n >= 3 && n <= 10;
// Arabic counts its nouns one way, English another: word(n, 'يوم', 'أيام', 'day') → 'days' for 3 in English
export function word(n, one, many, enOne, enMany = enOne && `${enOne}s`) {
  if (EN && enOne) return n === 1 ? enOne : enMany;
  return few(n) ? many : one;
}

function count(n, one, two, many, rest) {
  if (n === 1) return one;
  if (n === 2) return two;
  return `${n} ${few(n) ? many : rest}`;
}

const en = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;
function durationEn(ms) {
  const m = Math.max(1, Math.ceil(ms / MIN));
  if (m < 60) return en(m, 'minute');
  const h = Math.floor(m / 60);
  const rm = m % 60;
  if (h < 24) return rm && h < 6 ? `${en(h, 'hour')} and ${en(rm, 'minute')}` : en(h, 'hour');
  const d = Math.floor(h / 24);
  const rh = h % 24;
  return rh && d < 7 ? `${en(d, 'day')} and ${en(rh, 'hour')}` : en(d, 'day');
}

export function duration(ms) {
  if (EN) return durationEn(ms);
  const m = Math.max(1, Math.ceil(ms / MIN));
  if (m < 60) return count(m, 'دقيقة', 'دقيقتين', 'دقايق', 'دقيقة');
  const h = Math.floor(m / 60);
  const rm = m % 60;
  if (h < 24) {
    const hs = count(h, 'ساعة', 'ساعتين', 'ساعات', 'ساعة');
    return rm && h < 6 ? `${hs} و${count(rm, 'دقيقة', 'دقيقتين', 'دقايق', 'دقيقة')}` : hs;
  }
  const d = Math.floor(h / 24);
  const rh = h % 24;
  const ds = count(d, 'يوم', 'يومين', 'أيام', 'يوم');
  return rh && d < 7 ? `${ds} و${count(rh, 'ساعة', 'ساعتين', 'ساعات', 'ساعة')}` : ds;
}

export const DAY_NAMES = EN ? ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'] : ['أحد', 'اثنين', 'ثلاثاء', 'أربعاء', 'خميس', 'جمعة', 'سبت'];

export function fmtMoney(v) {
  return v.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

export function fmtInt(v) {
  return Math.floor(v).toLocaleString('en-US');
}

// ---------------------------------------------------------------- daily check-in
// checkins: the start of each day the person said «ما دخّنت». A day with a slip doesn't count.
export const checkins = (s) => (Array.isArray(s.checkins) ? s.checkins : []);
export const checkedToday = (s, now = Date.now()) => checkins(s).includes(startOfDay(now));
export function slipOn(s, day) {
  const end = day + DAY;
  return slipsNow(s).some((x) => x.at >= day && x.at < end);
}
export function checkIn(s, now = Date.now()) {
  const day = startOfDay(now);
  s.checkins = checkins(s).filter((d) => d !== day).concat(day).sort((x, y) => x - y);
}
export function undoCheckIn(s, now = Date.now()) {
  const day = startOfDay(now);
  s.checkins = checkins(s).filter((d) => d !== day);
}
// days in a row ending today (or yesterday, before today's is in), since the quit day
export function checkinStreak(s, now = Date.now()) {
  const set = new Set(checkins(s));
  const first = startOfDay(s.quitAt);
  let day = startOfDay(now);
  if (!set.has(day)) day = startOfDay(day - DAY / 2);
  let n = 0;
  while (day >= first && set.has(day) && !slipOn(s, day)) { n++; day = startOfDay(day - DAY / 2); }
  return n;
}

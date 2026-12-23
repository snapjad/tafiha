// طفّيها — dashboard
import { tr, EN, LOCALE, setLang, LANG } from './i18n.js';
import './smoky.js';
import * as S from './store.js';
import { initCraving, openCraving } from './craving.js';
import { makeStory, makeReel, reelFormat, STYLES as STORY_STYLES, canShareFile, canDownload, shareFile } from './share.js';
import { initStairs, renderStairs, newDay, stairsBusy, stairsPage, holdStairs, restStairs, breathe, goToStep, climbAhead, albumHtml, albumDone } from './home-stairs.js';
import { runAssessment } from './assessment.js';
import { runMentorInterview, mentorEnabled } from './mentor-interview.js';
import { openReport, downloadPDF } from './report.js';
import { buildReport, planWeek, patchStepFor, gumStageFor, stepAt, APPROACHES, unitOf, targetText, planReviewReason } from './plan.js';
import * as Sync from './sync.js';
import * as Auth from './account.js';
import { merge } from './merge.js';
import { assertAssessment } from './security.js';
import * as Content from './content.js';
import * as Onboarding from './onboarding.js';
import * as Notify from './notify.js';
import { CLINICS, SOURCE as CLINICS_SOURCE, clinicCount, mapLink, clinicName } from './clinics.js';
import { GUIDE, SOURCES as GUIDE_SOURCES } from './guide.js';
import { CLINIC_NOTES, SOURCE as CLINIC_NOTES_SOURCE } from './clinic-notes.js';
import { sparkAt, loadSpark, saveSpark } from './sparks.js';
import * as Track from './track.js';
import { client as sbClient } from './sb.js';
import { renderInstall } from './install.js';

const $ = (sel, root = document) => root.querySelector(sel);
const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
const RING_C = 2 * Math.PI * 52;

// The 3D mark on the loading screen plays only while the loading screen is up (it comes back on sign-out).
{
  const bootVideo = $('.boot-3d');
  Onboarding.liveMark(bootVideo);
  if (bootVideo && !RM) {
    new MutationObserver(() => {
      if (document.body.classList.contains('booting')) bootVideo.play().catch(() => {});
      else bootVideo.pause();
    }).observe(document.body, { attributes: true, attributeFilter: ['class'] });
  }
}

let state = null;
let currentUser = null;
let booted = false;
let accountBound = false;
let leavingAccount = false;
// every local change: stamp it for sync, save it, and queue it for the other devices
// every change is saved, synced, and the phone's reminders follow it (a moment later)
let remindTimer = 0;
const persist = () => {
  Sync.changed(state);
  S.save(state);
  clearTimeout(remindTimer);
  remindTimer = setTimeout(() => Notify.reschedule(state), 1500);
};

// a newer copy arrived from another device
function applyRemote(next) {
  state = next;
  S.save(state);
  if (clockEls.d) renderAll();
}

const SYNC_LABEL = {
  ok: tr('متزامن مع أجهزتك', 'Synced with your devices'),
  syncing: tr('عم يتزامن…', 'Syncing…'),
  offline: tr('بدون نت. رح يتزامن لما يرجع', 'Offline. It will sync when you\'re back online'),
  error: tr('تعذّرت المزامنة، رح نحاول كمان مرة', 'Couldn\'t sync. We\'ll try again'),
  off: tr('المزامنة لسّا مش مفعّلة', 'Sync isn\'t turned on yet'),
};
function showSync(s) {
  const dot = document.getElementById('syncDot');
  if (!dot) return;
  dot.dataset.s = s;
  dot.setAttribute('aria-label', SYNC_LABEL[s] || '');
  dot.title = SYNC_LABEL[s] || '';
  const line = document.getElementById('syncLine');
  if (line) {
    line.lastChild.textContent = SYNC_LABEL[s] || '';
    line.querySelector('.sync-dot').dataset.s = s;
  }
}

// what the shared story draws: a cigarette, a vape or an argileh
const heroMode = () => ({ vape: 'vape', argileh: 'argileh' }[S.primaryHabit(state)] || 'cig');

// money and milligrams, written the way each language writes them
const JOD = tr('د.أ', 'JOD');
const MG = tr('ملغ', 'mg');
const OK = tr('تمام', 'OK');
const CLOSE = tr('سكّر', 'Close');
const REMOVE = tr('شيلها', 'Remove');
const TODAY = tr('اليوم', 'Today');
const CANCEL = tr('إلغاء', 'Cancel');
const TRY_AGAIN = tr('حاول كمان مرة', 'Try again');
const NET_FAIL = tr('ما زبط. تأكد من النت وجرّب كمان مرة.', 'That didn\'t work. Check your internet connection and try again.');

// the language switch: two buttons, the page reloads in the chosen language
function langSwitch() {
  return `<div class="seg lang-switch" role="radiogroup" aria-label="${tr('اللغة', 'Language')}">
    <button type="button" role="radio" data-lang="ar" lang="ar" dir="rtl" aria-checked="${LANG === 'ar'}">العربية</button>
    <button type="button" role="radio" data-lang="en" lang="en" dir="ltr" aria-checked="${LANG === 'en'}">English</button>
  </div>`;
}
function wireLangSwitch(root) {
  root.querySelectorAll('[data-lang]').forEach((b) => { b.onclick = () => { if (b.dataset.lang !== LANG) setLang(b.dataset.lang); }; });
}
const UNDO = tr('تراجع', 'Undo');

const esc = (v) => String(v).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

// ---------------------------------------------------------------- numbers that count
function fmt(v, dec) {
  if (!dec) return S.fmtInt(v);
  return v.toLocaleString('en-US', { minimumFractionDigits: dec, maximumFractionDigits: dec });
}

function animateNum(el, from, to, dec, dur) {
  el._v = to;
  cancelAnimationFrame(el._raf);
  if (RM || Math.abs(to - from) < (dec ? 0.005 : 1)) { el.textContent = fmt(to, dec); return; }
  const t0 = performance.now();
  const step = (t) => {
    const k = Math.min(1, (t - t0) / dur);
    const e = 1 - Math.pow(1 - k, 4);
    el.textContent = fmt(from + (to - from) * e, dec);
    if (k < 1) el._raf = requestAnimationFrame(step);
  };
  el._raf = requestAnimationFrame(step);
}

function setNum(el, to, dec = 0) {
  if (el._to === to && el._dec === dec) return;
  el._to = to;
  el._dec = dec;
  el.dataset.num = '';
  const card = el.closest('.card');
  if (card && !card.classList.contains('in')) return;
  animateNum(el, el._v ?? 0, to, dec, el._v == null ? 1400 : 700);
}

// ---------------------------------------------------------------- reveal on scroll
function reveal(card) {
  if (card.classList.contains('in')) return;
  card.classList.add('in');
  revealer.unobserve(card);
  const delay = RM ? 0 : (Number(getComputedStyle(card).getPropertyValue('--i')) || 0) * 70 + 200;
  setTimeout(() => {
    card.querySelectorAll('[data-num]').forEach((el) => animateNum(el, 0, el._to ?? 0, el._dec ?? 0, 1400));
  }, delay);
}

const revealer = new IntersectionObserver((entries) => {
  entries.forEach((en) => { if (en.isIntersecting) reveal(en.target); });
}, { threshold: 0.12 });

// ---------------------------------------------------------------- hero
const clockEls = {};
let daysAnimating = false;

function renderHero() {
  $('#storyDays').textContent = Math.floor(S.daysFloat(state));
  $('#storyLbl').textContent = S.word(Math.floor(S.daysFloat(state)), 'يوم', 'أيام', 'day');
}

function setUnit(k, text, label) {
  const { num, lbl } = clockEls[k];
  if (num.textContent !== text) {
    num.textContent = text;
    if (!RM && k !== 'd') {
      num.classList.remove('tick');
      void num.offsetWidth;
      num.classList.add('tick');
    }
  }
  if (lbl.textContent !== label) lbl.textContent = label;
}

const FORM_LABEL = { both: tr('لزقة + علكة', 'Patch + gum'), patch: tr('لزقة', 'Patch'), gum: tr('علكة', 'Gum'), none: tr('بدون علاج بديل', 'No nicotine replacement') };
const isPrep = () => state.quitAt > Date.now();

function dateAr(t) {
  return new Date(t).toLocaleDateString(LOCALE, { weekday: 'long', day: 'numeric', month: 'long' });
}

function tickClock() {
  const left = state.quitAt - Date.now();
  const review = state.assessment && planReviewReason(state.assessment);
  const eyebrow = left > 0 ? (review ? tr('موعد محفوظ بحاجة مراجعة', 'Your saved date needs a review') : tr('باقي لتطفّيها', 'Time until you quit')) : tr('صارلك طافيها', 'Smoke-free for');
  const busy = stairsBusy(); // the card is showing another step
  if (!busy && $('#heroEyebrow').textContent !== eyebrow) $('#heroEyebrow').textContent = eyebrow;
  const e = left > 0 ? left : S.elapsed(state);
  const d = Math.floor(e / S.DAY);
  const h = Math.floor((e % S.DAY) / 3600000);
  const m = Math.floor((e % 3600000) / 60000);
  const s = Math.floor((e % 60000) / 1000);
  const pad = (n) => String(n).padStart(2, '0');
  if (busy) { /* leave its number alone */ }
  else if (!daysAnimating) setUnit('d', String(d), S.word(d, 'يوم', 'أيام', 'day'));
  else clockEls.d.lbl.textContent = S.word(d, 'يوم', 'أيام', 'day');
  setUnit('h', pad(h), S.word(h, 'ساعة', 'ساعات', 'hour'));
  setUnit('m', pad(m), S.word(m, 'دقيقة', 'دقايق', 'minute'));
  setUnit('s', pad(s), S.word(s, 'ثانية', 'ثواني', 'second'));
}

function renderNext() {
  if (isPrep()) {
    const from = state.assessment?.assessedAt || state.quitAt - 7 * S.DAY;
    $('#nextName').textContent = tr('يوم الإقلاع', 'Quit day');
    $('#nextLeft').textContent = dateAr(state.quitAt);
    $('#nextBar').style.setProperty('--p', Math.min(1, Math.max(0, (Date.now() - from) / (state.quitAt - from))).toFixed(4));
    return;
  }
  const nm = S.nextMilestone(state);
  if (!nm) {
    $('#nextName').textContent = tr('جسمك وصل كل الخطوات', 'Your body has reached every milestone');
    $('#nextLeft').textContent = '';
    $('#nextBar').style.setProperty('--p', 1);
    return;
  }
  $('#nextName').textContent = tr(`جسمك بعد ${nm.name}`, `Your body at ${nm.name}`);
  $('#nextLeft').textContent = tr(`باقي ${S.duration(nm.left)}`, `${S.duration(nm.left)} to go`);
  $('#nextBar').style.setProperty('--p', nm.progress.toFixed(4));
}

// ---------------------------------------------------------------- stats
function renderStats() {
  renderSavings();
  const av = S.avoided(state);
  setNum($('#stUnits'), av.units);
  $('#stUnitsK').textContent = av.unitLabel;
  setNum($('#stBeaten'), S.beaten(state));
}

function renderSavings() {
  const balance = S.savings(state);
  const prep = isPrep();
  const net = S.money(state);
  const status = prep
    ? tr(`التوفير بيبدأ من يوم الإقلاع المسجّل: ${dateAr(state.quitAt)}. أي إيداع قبله بينحسب مقدّم.`, `Your savings start on your registered quit day: ${dateAr(state.quitAt)}. Anything you deposit before then counts as paid in advance.`)
    : S.dailyCost(state) <= 0 ? tr('مصروف التدخين المسجّل صفر؛ راجع الكمية والسعر بالإعدادات.', 'Your logged smoking spend is zero; check the amount and the price in Settings.')
    : net.net < 0 ? tr('تكلفة البدائل المسجّلة أعلى من التوفير الحالي؛ الصافي بيظهر لما يغطيها التوفير.', 'The logged cost of your replacements is higher than what you\'ve saved so far; the net shows once your savings cover it.')
    : tr('صافي التوفير بيتراكم مع الوقت بعد خصم البدائل، وبيظهر لأقرب قرش. الإيداع منفصل عنه.', 'Your net savings grow over time after the replacements are taken off, shown to the nearest piastre. Deposits are kept separately.');
  if ($('#savingsStatus').textContent !== status) $('#savingsStatus').textContent = status;
  $('#savingsDate').hidden = !prep;
  setNum($('#stMoney'), balance.earnedCents / 100, 2);
  setNum($('#depositDue'), balance.dueCents / 100, 2);
  setNum($('#depositPaid'), balance.depositedCents / 100, 2);
  $('#depositAhead').hidden = balance.aheadCents === 0;
  $('#depositAhead').textContent = balance.aheadCents ? tr(`إيداعك متقدّم بـ ${S.fmtMoney(balance.aheadCents / 100)} د.أ`, `Your deposits are ${S.fmtMoney(balance.aheadCents / 100)} JOD ahead`) : '';
}

function commitSavings(next) {
  if (!S.save(next)) { toast(tr('ما قدرنا نحفظ الإيداع على هالجهاز. جرّب كمان مرة.', 'We couldn\'t save the deposit on this device. Please try again.')); return false; }
  state = next;
  persist();
  renderSavings();
  renderGoal();
  return true;
}

function openDeposit() {
  const due = S.savings(state).dueCents;
  openSheet(`
    <h2>${tr('سجّل إيداع', 'Log a deposit')}</h2>
    <div class="deposit-summary"><span>${tr('المستحق للإيداع', 'Due to deposit')}</span><strong><bdi>${S.fmtMoney(due / 100)}</bdi> ${JOD}</strong></div>
    <form class="form" id="depositForm" novalidate>
      <label class="field">${tr('المبلغ المودَع (د.أ)', 'Amount deposited (JOD)')}<input name="amount" type="text" dir="ltr" inputmode="decimal" autocomplete="off" maxlength="12" value="${due > 0 ? (due / 100).toFixed(2) : ''}" placeholder="0.00" aria-describedby="depositError" required></label>
      <label class="field">${tr('تاريخ الإيداع', 'Deposit date')}<input name="at" type="datetime-local" value="${toLocalInput(Date.now())}" max="${toLocalInput(Date.now())}" required></label>
      <label class="field">${tr('ملاحظة (اختياري)', 'Note (optional)')}<input name="note" maxlength="80" autocomplete="off"></label>
      <p class="deposit-error" id="depositError" role="alert"></p>
      <div class="sheet-actions"><button class="btn btn-red" type="submit"><svg class="ico" aria-hidden="true"><use href="#i-check"/></svg>${tr('احفظ الإيداع', 'Save deposit')}</button><button class="btn btn-soft" type="button" data-close>${tr('إلغاء', 'Cancel')}</button></div>
    </form>`, (sheet) => {
    const form = $('#depositForm', sheet);
    let saved = false;
    form.onsubmit = (ev) => {
      ev.preventDefault();
      if (saved) return;
      const cents = S.parseMoneyCents(form.elements.amount.value);
      const at = new Date(form.elements.at.value).getTime();
      const error = $('#depositError', sheet);
      if (cents === null) { error.textContent = tr('اكتب مبلغ أكبر من صفر، بحد أقصى منزلتين بعد الفاصلة.', 'Enter an amount above zero, with no more than two decimal places.'); form.elements.amount.setAttribute('aria-invalid', 'true'); form.elements.amount.focus(); return; }
      if (!Number.isSafeInteger(at) || at <= 0 || at > Date.now()) { error.textContent = tr('اختار تاريخ إيداع صحيح، مش بالمستقبل.', 'Choose a valid deposit date, not one in the future.'); form.elements.at.focus(); return; }
      const next = structuredClone(state);
      const entry = S.addDeposit(next, { cents, at, note: form.elements.note.value });
      if (!commitSavings(next)) return;
      saved = true;
      closeSheet();
      toast(tr('انسجل إيداعك', 'Deposit logged'), tr('تراجع', 'Undo'), () => {
        const copy = structuredClone(state);
        copy.deposits = (copy.deposits || []).filter((x) => x.id !== entry.id);
        commitSavings(copy);
      });
    };
  });
}

function openDepositHistory() {
  const entries = [...(state.deposits || [])].sort((a, b) => b.at - a.at || a.id.localeCompare(b.id));
  const deposited = S.savings(state).depositedCents;
  openSheet(`<h2>${tr('سجل الإيداعات', 'Deposit history')}</h2>
    <div class="deposit-summary"><span>${tr('مجموع الإيداعات', 'Total deposited')}</span><strong><bdi>${S.fmtMoney(deposited / 100)}</bdi> ${JOD}</strong></div>
    ${entries.length ? `<ul class="deposit-list">${entries.map((entry) => `<li class="deposit-entry">
      <div><time datetime="${new Date(entry.at).toISOString()}">${esc(new Date(entry.at).toLocaleString(LOCALE, { dateStyle: 'medium', timeStyle: 'short' }))}</time>${entry.note ? `<p>${esc(entry.note)}</p>` : ''}</div>
      <strong><bdi>${S.fmtMoney(entry.cents / 100)}</bdi> ${JOD}</strong>
      <button class="icon-btn" data-deposit-remove="${entry.id}" aria-label="${tr(`حذف سجل إيداع ${S.fmtMoney(entry.cents / 100)} دينار`, `Delete the ${S.fmtMoney(entry.cents / 100)} JOD deposit`)}" title="${tr('حذف سجل الإيداع', 'Delete this deposit')}"><svg class="ico" aria-hidden="true"><use href="#i-close"/></svg></button>
    </li>`).join('')}</ul>` : `<p class="lead">${tr('لسّه ما سجّلت إيداعات.', 'You haven\'t logged any deposits yet.')}</p>`}
    <div class="sheet-actions"><button class="btn btn-red" id="historyAdd"><svg class="ico" aria-hidden="true"><use href="#i-plus"/></svg>${tr('سجّل إيداع', 'Log a deposit')}</button><button class="btn btn-soft" data-close>${tr('سكّر', 'Close')}</button></div>`, (sheet) => {
    $('#historyAdd', sheet).onclick = openDeposit;
    sheet.querySelectorAll('[data-deposit-remove]').forEach((button) => {
      button.onclick = async () => {
        if (!await accountChoice(tr('تحذف سجل الإيداع؟', 'Delete this deposit?'), tr('بينحذف السجل من الحصّالة، وبيتحدّث المستحق للإيداع. صافي التوفير ما بيتغيّر.', 'The entry is removed from the savings jar and the amount due to deposit is updated. Your net savings don\'t change.'), tr('احذف السجل', 'Delete it'), tr('احتفظ فيه', 'Keep it'))) return;
        const next = structuredClone(state);
        next.deposits = (next.deposits || []).filter((entry) => entry.id !== button.dataset.depositRemove);
        if (commitSavings(next)) { openDepositHistory(); toast(tr('انحذف سجل الإيداع', 'Deposit deleted')); }
      };
    });
  });
}

// Show both registered replacements, including before the quit date: a small dashboard each.
const moneyTxt = (v) => S.fmtMoney(v);
function rxSpent(kind) {
  const list = S.boxes(state, kind).filter((x) => x.at >= S.journeyStart(state));
  const spent = S.boxSpent(state, kind, S.journeyStart(state));
  if (list.length && !spent) return { v: tr('ببلاش', 'Free'), lbl: tr('من العيادة', 'from the clinic'), free: true };
  return { v: moneyTxt(spent), lbl: tr('دينار صرفت', 'JOD spent'), free: false };
}
const LOG_BOX = tr('سجّل العلبة اللي معك حتى نعدّلك الباقي.', 'Log the box you have so we can count what\'s left for you.');
const BOX_LOW = tr('العلبة قرّبت تخلص.', 'The box is nearly finished.');
function renderToday() {
  const n = state.nrt;
  const p = state.patch;
  $('#homeGum').hidden = !n?.active;
  $('#homePatch').hidden = !p?.active;
  $('#todayNotice').textContent = !n?.active && !p?.active
    ? tr('ما في بدائل مسجّلة حالياً. إذا بتستعمل علكة أو لزقات، شغّلها من زر الإعدادات.', 'No replacements are logged right now. If you use gum or patches, turn them on with the settings button.')
    : tr('سعر العلبة بينخصم من توفيرك يوم ما تشتريها، والعلبة اللي من العيادة ببلاش. التسجيل مش توصية بجرعة؛ اتبع نشرة منتجك.', 'A box\'s price comes off your savings on the day you buy it, and a box from the clinic is free. Logging isn\'t a dose recommendation; follow your product\'s leaflet.');
  if (n?.active) {
    const today = S.gumToday(state);
    const left = S.gumStock(state);
    const sp = rxSpent('gum');
    $('#homeGumMg').textContent = `${n.mg} ${MG}`;
    setNum($('#homeGumToday'), today);
    $('#homeGumTodayLbl').textContent = tr(`اليوم من ${n.dailyMax}`, `Today, out of ${n.dailyMax}`);
    setNum($('#homeGumLeft'), left);
    $('#homeGumLeftLbl').textContent = tr(`${S.word(left, 'حبة', 'حبات')} باقية`, `${left === 1 ? 'piece' : 'pieces'} left`);
    $('#homeGumSpent').textContent = sp.v;
    $('#homeGumSpent').classList.toggle('word', sp.free);
    $('#homeGumSpentLbl').textContent = sp.lbl;
    $('#homeGumBar').style.setProperty('--p', Math.min(1, today / Math.max(1, n.dailyMax)).toFixed(3));
    $('#homeGumBar').parentElement.classList.toggle('over', today >= n.dailyMax);
    $('#homeGumStock').textContent = !S.boxes(state, 'gum').length ? LOG_BOX
      : today >= n.dailyMax ? tr('وصلت الحد اليومي المسجّل. راجع نشرة منتجك.', 'You\'ve reached the daily limit you logged. Check your product\'s leaflet.') : left <= 5 ? BOX_LOW : '';
  }
  if (p?.active) {
    const done = S.patchedToday(state);
    const left = S.patchStock(state);
    const sp = rxSpent('patch');
    const last = S.boxes(state, 'patch').filter((x) => x.mg).pop();
    $('#homePatchMg').textContent = last ? `${last.mg} ${MG}` : tr(`${p.hours} ساعة`, `${p.hours} hours`);
    $('#homePatchToday').textContent = done ? tr('حطيتها ✓', 'Done ✓') : tr('لسّا', 'Not yet');
    setNum($('#homePatchLeft'), left);
    $('#homePatchLeftLbl').textContent = tr(`${S.word(left, 'لزقة', 'لزقات')} باقية`, `${left === 1 ? 'patch' : 'patches'} left`);
    $('#homePatchSpent').textContent = sp.v;
    $('#homePatchSpent').classList.toggle('word', sp.free);
    $('#homePatchSpentLbl').textContent = sp.lbl;
    $('#homePatchStock').textContent = !S.boxes(state, 'patch').length ? LOG_BOX : left <= 2 ? BOX_LOW : '';
    $('#homePatchLog').disabled = done;
    $('#homePatchLog').textContent = done ? tr('حطيتها اليوم ✓', 'Put on today ✓') : tr('حطيت لزقة', 'I put on a patch');
  }
}

// the home card that turns over: a tip, then a gain, a new one every few seconds
const SPARK_MS = 11000;
let sparkN = 0, sparkTimer = null;
function showSpark(animate = true) {
  const card = $('#nudge');
  const s = sparkAt(sparkN);
  const put = () => {
    card.dataset.kind = s.kind;
    $('#nudgeLabel').textContent = s.label;
    $('#nudgeText').textContent = s.text;
    card.classList.remove('is-out');
    const bar = $('#nudgeBar');       // restart the progress line
    bar.style.animation = 'none';
    void bar.offsetWidth;
    bar.style.animation = '';
  };
  if (animate && !RM) { card.classList.add('is-out'); setTimeout(put, 260); } else put();
}
function nextSpark() {
  sparkN += 1;
  saveSpark(sparkN + 1);              // the next visit opens on a new one
  showSpark();
}
function runSparks() {
  clearInterval(sparkTimer);
  sparkTimer = setInterval(() => {
    const home = document.querySelector('.page[data-page="home"]').classList.contains('is-active');
    if (!document.hidden && home && $('#sheet').hidden) nextSpark();
  }, SPARK_MS);
}
function initSparks() {
  if (!$('#nudge')) return; // an older page without the card (an update still arriving)
  sparkN = loadSpark();
  saveSpark(sparkN + 1);
  $('#nudge').style.setProperty('--nudge-ms', `${SPARK_MS}ms`);
  showSpark(false);
  $('#nudgeNext').onclick = () => { nextSpark(); runSparks(); };
  $('#nudgeAll').onclick = () => openGuide(sparkAt(sparkN).kind === 'gain' ? 'myths' : 'urge');
  runSparks();
}

// the quit guide: pick a topic, open any tip
function openGuide(topic = 'ready') {
  openTopics({ list: GUIDE, topic, title: tr('دليل الترك', 'Quitting guide'), sources: tr(`المصادر: ${GUIDE_SOURCES}`, `Sources: ${GUIDE_SOURCES}`) });
}

// «من عيادة الإقلاع»: what the quit clinic hands out, in the same topic sheet
function openClinicNotes(topic = 'visit') {
  openTopics({ list: CLINIC_NOTES, topic, title: tr('من عيادة الإقلاع', 'From the quit clinic'), sources: tr(`المصدر: ${CLINIC_NOTES_SOURCE}`, `Source: ${CLINIC_NOTES_SOURCE}`) });
}

function openTopics({ list, topic, title, sources }) {
  const chips = list.map((g) => `<button type="button" data-topic="${g.id}">${esc(g.title)}</button>`).join('');
  openSheet(`<h2>${esc(title)}</h2>
    <p class="sheet-sub">${tr('اختار الموضوع اللي بيهمّك هلّق:', 'Choose the topic that matters to you right now:')}</p>
    <div class="chips-row clinic-areas" role="group" aria-label="${tr('الموضوع', 'Topic')}">${chips}</div>
    <div class="guide-body" id="guideBody" aria-live="polite"></div>
    <p class="clinic-note">${tr('معلومات عامة مش بديل عن الدكتور. قبل أي دوا أو علاج بديل، اسأل دكتور أو صيدلي.', 'General information, not a substitute for a doctor. Before any medicine or nicotine replacement, ask a doctor or pharmacist.')}</p>
    <p class="clinic-src">${esc(sources)}</p>
    <button class="btn btn-ink" data-close>${OK}</button>`, (sheet) => {
    const body = sheet.querySelector('#guideBody');
    const show = (id) => {
      const g = list.find((x) => x.id === id) || list[0];
      sheet.querySelectorAll('[data-topic]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.topic === g.id)));
      body.innerHTML = (g.intro ? `<p class="guide-intro">${esc(g.intro)}</p>` : '')
        + g.items.map(([t, d], i) => `<details class="guide-item"${i === 0 ? ' open' : ''}><summary>${esc(t)}</summary><p>${esc(d)}</p></details>`).join('');
    };
    sheet.querySelectorAll('[data-topic]').forEach((b) => { b.onclick = () => show(b.dataset.topic); });
    show(topic);
  });
}

// the Ministry's quit clinics: pick a governorate, open a place in the maps app
function openClinics() {
  const chips = CLINICS.map((g, i) => `<button type="button" data-area="${i}" aria-pressed="${i === 0}">${esc(clinicName(g.area))}</button>`).join('');
  openSheet(`<h2>${tr('عيادات الإقلاع المعتمدة', 'Official quit clinics')}</h2>
    <p class="sheet-sub">${tr(`${clinicCount()} مركز صحي معتمد من وزارة الصحة لخدمة الإقلاع عن التدخين. اختار محافظتك:`, `${clinicCount()} health centres approved by the Ministry of Health for stop-smoking services. Choose your governorate:`)}</p>
    <div class="chips-row clinic-areas" role="group" aria-label="${tr('المحافظة', 'Governorate')}">${chips}</div>
    <ul class="clinic-list" id="clinicList" aria-live="polite"></ul>
    <p class="clinic-note">${tr('اتصل بالمركز قبل ما تروح عشان تتأكد من أيام العيادة ومواعيدها. وخذ معك تقرير طفّيها، بيساعد الدكتور يعرف وضعك.', 'Call the centre before you go to check the clinic\'s days and hours. Take your Tafiha report with you; it helps the doctor understand your situation.')}</p>
    <p class="clinic-src">${tr('المصدر', 'Source')}: ${esc(CLINICS_SOURCE)}</p>
    <button class="btn btn-ink" data-close>${OK}</button>`, (sheet) => {
    const list = sheet.querySelector('#clinicList');
    const show = (i) => {
      const g = CLINICS[i];
      sheet.querySelectorAll('[data-area]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.area === String(i))));
      list.innerHTML = g.places.map((p) => `<li><span>${esc(clinicName(p))}</span>
        <a href="${mapLink(p, g.area)}" target="_blank" rel="noopener noreferrer"><svg class="ico" aria-hidden="true"><use href="#i-pin"/></svg>${tr('الخريطة', 'Map')}</a></li>`).join('');
    };
    sheet.querySelectorAll('[data-area]').forEach((b) => { b.onclick = () => show(Number(b.dataset.area)); });
    show(0);
  });
}

function openReplacementHelp(type) {
  const card = $(type === 'gum' ? '#nrtCard' : '#patchCard');
  const content = card.querySelector('.howto').cloneNode(true);
  content.querySelector('summary').remove();
  openSheet(`<h2>${type === 'gum' ? tr('طريقة استخدام العلكة', 'How to use the gum') : tr('طريقة استخدام اللزقة', 'How to use the patch')}</h2>
    <div class="replacement-help">${content.innerHTML}</div>
    <button class="btn btn-ink" data-close>${OK}</button>`);
}

// ---------------------------------------------------------------- nicotine gum
function renderNRT() {
  const card = $('#nrtCard');
  const n = state.nrt;
  card.hidden = !n.active;
  if (!n.active) return;
  $('#nrtMg').textContent = `${n.mg} ${MG}`;
  const today = S.gumToday(state);
  setNum($('#nrtToday'), today);
  $('#nrtOf').textContent = tr(`الحد المسجّل ${n.dailyMax}`, `logged limit ${n.dailyMax}`);
  const prog = $('#nrtRing .prog');
  prog.style.strokeDasharray = RING_C.toFixed(2);
  prog.style.strokeDashoffset = (RING_C * (1 - Math.min(1, today / n.dailyMax))).toFixed(2);
  $('#nrtRing').classList.toggle('over', today >= n.dailyMax);

  const last = n.logs.length ? Math.max(...n.logs) : null;
  $('#nrtLast').innerHTML = today >= n.dailyMax
    ? `<strong style="color:var(--ember-deep)">${tr('وصلت الحد المسجّل؛ راجع نشرة منتجك', 'You\'ve reached your logged limit; check your product\'s leaflet')}</strong>`
    : last ? tr(`آخر حبة: <strong>قبل ${S.duration(Date.now() - last)}</strong>`, `Last piece: <strong>${S.duration(Date.now() - last)} ago</strong>`) : tr('لسّا ما سجّلت ولا حبة', 'You haven\'t logged a piece yet');
  const stock = S.gumStock(state);
  $('#nrtStock').innerHTML = tr(`المتبقي عندك: <strong>${stock} ${S.word(stock, 'حبة', 'حبات')}</strong>`, `Left: <strong>${stock} ${stock === 1 ? 'piece' : 'pieces'}</strong>`);

  const tx = state.assessment ? buildReport(state.assessment).tx : null;
  const wk = planWeek(state.quitAt);
  let plan = '';
  if (tx?.form === 'gum' && tx.gumSchedule?.length > 1) {
    const st = gumStageFor(wk);
    plan = wk === 0 ? tr(`بتبلّش يوم الإقلاع: ${gumStageFor(1).text}.`, `Starts on quit day: ${gumStageFor(1).text}.`) : st ? tr(`خطة الأسبوع ${wk}: ${st.text}.`, `Week ${wk} plan: ${st.text}.`) : tr('خلصت خطة العلكة. وقّفها إذا ما عدت محتاجها.', 'Your gum plan is finished. Stop it if you no longer need it.');
  } else if (tx?.form === 'both') plan = tr('مع اللزقة: حبة وقت الرغبة القوية بس.', 'With the patch: a piece only when a craving is strong.');
  $('#nrtPlan').hidden = !plan;
  $('#nrtPlan').textContent = plan;

  const week = S.perDayCounts(n.logs);
  const max = Math.max(n.dailyMax * 0.6, ...week.map((w) => w.n), 1);
  $('#nrtWeek').innerHTML = week.map((w, i) =>
    `<i class="${i === 6 ? 'today' : ''}" style="--h:${(w.n / max).toFixed(3)}" title="${w.n}"></i>`).join('');
}

const currentPlan = () => (state.assessment ? buildReport(state.assessment) : null);

// starting the patch up to two weeks before the quit day, while still smoking (Cochrane 2023)
function patchPreload() {
  const r = currentPlan();
  return !!(state.patch?.active && isPrep() && r?.meds.some((m) => /تحميل مسبق|pre-load/i.test(m))
    && state.quitAt - Date.now() <= 14 * S.DAY);
}

function renderPatch() {
  const p = state.patch;
  const card = $('#patchCard');
  card.hidden = !p?.active;
  if (!p?.active) return;
  const wk = planWeek(state.quitAt);
  const preload = patchPreload();
  const st = wk ? patchStepFor(p.steps, wk) : preload ? { ...p.steps[0], index: 0 } : null;
  const total = p.steps.reduce((a, x) => a + x.weeks, 0);
  $('#patchBadge').textContent = tr(`${p.hours} ساعة`, `${p.hours} hours`);
  $('#patchSteps').innerHTML = p.steps.map((x, i) => {
    const cls = wk === 0 ? (i === 0 ? 'now' : '') : !st ? 'done' : i < st.index ? 'done' : i === st.index ? 'now' : '';
    return `<span class="${cls}">${x.mg}<small>${MG} · ${EN ? `${x.weeks} ${x.weeks === 1 ? 'week' : 'weeks'}` : x.weeks === 1 ? 'أسبوع' : x.weeks === 2 ? 'أسبوعين' : `${x.weeks} ${S.word(x.weeks, 'أسبوع', 'أسابيع')}`}</small></span>`;
  }).join('');
  const stock = S.patchStock(state);
  const stockTxt = stock ? tr(` باقي عندك ${stock} ${S.word(stock, 'لزقة', 'لزقات')}.`, ` You have ${stock} ${stock === 1 ? 'patch' : 'patches'} left.`) : tr(' لما تشتري علبة اضغط «اشتريت علبة».', ' When you buy a box, tap “I bought a box”.');
  $('#patchNote').textContent = preload
    ? tr(`تحميل مسبق: لزقة ${p.steps[0].mg} ملغ كل يوم لحد يوم الإقلاع، وإنت لسّا عم تخفّف.${stockTxt}`, `Pre-loading: a ${p.steps[0].mg} mg patch every day until quit day, while you\'re still cutting down.${stockTxt}`)
    : wk === 0
    ? tr(`بتبلّش يوم الإقلاع بلزقة ${p.steps[0].mg} ملغ.${stockTxt}`, `You start on quit day with a ${p.steps[0].mg} mg patch.${stockTxt}`)
    : st ? tr(`الأسبوع ${wk} من ${total}: لزقة ${st.mg} ملغ لآخر الأسبوع ${st.endsWeek}.${stockTxt}`, `Week ${wk} of ${total}: a ${st.mg} mg patch until the end of week ${st.endsWeek}.${stockTxt}`) : tr('خلصت خطة اللزقات. مبروك!', 'Your patch plan is finished. Congratulations!');
  const btn = $('#patchBtn');
  const done = S.patchedToday(state);
  btn.disabled = !st;
  btn.setAttribute('aria-pressed', String(done));
  btn.textContent = !st ? (wk === 0 ? tr('بتبلّش يوم الإقلاع', 'Starts on quit day') : tr('خلصت الخطة', 'Plan finished')) : done ? tr('حطيتها اليوم ✓', 'Put on today ✓') : tr('حطيت لزقة اليوم', 'I put on today\'s patch');
}

function logPatch() {
  if (S.patchedToday(state)) return;
  const t = Date.now();
  state.patch.logs.push(t);
  persist();
  renderPatch();
  renderStats();
  renderToday();
  toast(tr('سجّلت لزقة اليوم', 'Today\'s patch logged'), UNDO, () => {
    const i = state.patch.logs.lastIndexOf(t);
    if (i > -1) state.patch.logs.splice(i, 1);
    persist();
    renderPatch();
    renderStats();
    renderToday();
  });
}

// ---------------------------------------------------------------- cutting down to the quit day
const CUT_TIPS = [
  tr('أجّل أول وحدة الصبح كل يوم شوي عن اليوم اللي قبله.', 'Each morning, put off your first one a little longer than the day before.'),
  tr('ابدأ بشيل الوحدات المرتبطة بلحظة معينة، متل اللي بعد القهوة.', 'Start by dropping the ones tied to a particular moment, like the one after coffee.'),
  tr('خلّي الباكيت أو الجهاز بغرفة تانية، مش بجيبتك.', 'Keep the pack or the device in another room, not in your pocket.'),
  tr('قبل كل وحدة استنى 10 دقايق. كتير مرات الرغبة بتروح لحالها.', 'Wait 10 minutes before each one. Often the craving goes away on its own.'),
  tr('لا تدخّن نصها وتحسبها أقل: يا كاملة يا لا.', 'Don\'t smoke half of one and count it as less: it\'s a whole one or none.'),
];

function cutWindow(step) {
  const t = step.targets[0];
  return t.per === 'week' ? [step.fromAt, step.toAt] : [S.startOfDay(Date.now()), S.startOfDay(Date.now()) + S.DAY];
}

function renderCut() {
  const card = $('#cutCard');
  const r = currentPlan();
  $('#planReview').hidden = !r?.reviewReason;
  $('#planReviewReason').textContent = r?.reviewReason || '';
  const step = r && r.approach !== 'abrupt' && isPrep() ? stepAt(r.schedule) : null;
  card.hidden = !step;
  if (!step) return;
  const t = step.targets[0];
  const [from, to] = cutWindow(step);
  const used = (state.smokes || []).filter((x) => x >= from && x < to).length;
  const left = t.value - used;
  $('#cutTitle').textContent = t.per === 'week' ? tr('مسموحلك هالأسبوع', 'Allowed this week') : tr('مسموحلك اليوم', 'Allowed today');
  $('#cutWeek').textContent = tr(`${step.label} من ${r.schedule.length}`, `${step.label} of ${r.schedule.length}`);
  setNum($('#cutUsed'), used);
  $('#cutOf').textContent = tr(`من ${t.value} ${unitOf(t)}`, `of ${t.value} ${unitOf(t)}`);
  const n = Math.max(t.value, used);
  $('#cutDots').innerHTML = Array.from({ length: Math.min(n, 40) }, (_, i) =>
    `<i class="${i < used ? (i < t.value ? 'used' : 'over') : ''}"></i>`).join('');
  const tip = CUT_TIPS[Math.floor(Date.now() / S.DAY) % CUT_TIPS.length];
  const nic = step.nic != null ? tr(` هالأسبوع: ليكويد ${step.nic} ملغ/مل.`, ` This week: ${step.nic} mg/ml e-liquid.`) : '';
  $('#cutTip').textContent = left > 0 ? tr(`باقيلك ${left}. ${tip}${nic}`, `${left} left. ${tip}${nic}`)
    : left === 0 ? tr(`خلص المسموح. إذا إجتك رغبة، اضغط «عندي رغبة».${nic}`, `That\'s your allowance used up. If a craving comes, tap “Craving”.${nic}`)
    : tr(`تعدّيت المسموح، عادي. ارجع عالجدول من الوحدة الجاية.${nic}`, `You went over the allowance, and that\'s okay. Get back on schedule from the next one.${nic}`);
  $('#cutBtn').textContent = t.type === 'cig' ? tr('دخّنت وحدة', 'I smoked one') : t.type === 'vape' ? tr('سحبت مرة', 'I vaped once') : tr('شربت راس', 'I had a shisha');
}

function logCut() {
  const t = Date.now();
  state.smokes = state.smokes || [];
  state.smokes.push(t);
  persist();
  renderCut();
  toast(tr('انسجلت', 'Logged'), UNDO, () => {
    const i = state.smokes.lastIndexOf(t);
    if (i > -1) state.smokes.splice(i, 1);
    persist();
    renderCut();
  });
}

function renderApproach() {
  const card = $('#approachCard');
  const r = currentPlan();
  card.hidden = !r;
  if (!r) return;
  const ap = APPROACHES[r.approach];
  $('#approachTitle').textContent = r.reviewReason ? tr('راجع موعد الإقلاع', 'Review your quit date') : ap.t;
  $('#approachDesc').textContent = r.reviewReason || ap.d;
  const now = Date.now();
  const rows = r.schedule.map((s) => {
    const cls = now >= s.toAt ? 'done' : now >= s.fromAt ? 'now' : '';
    const what = s.targets.map(targetText).join(' · ');
    return `<div class="${cls}"><span>${s.label}</span><b>${what}</b>${s.nic != null ? `<small>${tr(`ليكويد ${s.nic} ملغ/مل`, `${s.nic} mg/ml e-liquid`)}</small>` : ''}</div>`;
  });
  rows.push(`<div class="quit ${now >= state.quitAt ? 'done' : ''}"><span>${r.future ? tr('يوم الإقلاع', 'Quit day') : tr('تركت', 'Quit')}</span><b>${dateAr(state.quitAt)}</b></div>`);
  $('#approachSched').innerHTML = rows.join('');
  $('#approachMeds').innerHTML = r.meds.map((m) => `<li>${m}</li>`).join('');
}

function renderPlan() {
  if (!state.assessment) {
    $('#planSub').textContent = tr('جاوب على مقابلة الإقلاع، وخذ تقرير وخطة كاملة إلك.', 'Answer the quit interview and get a full report and plan made for you.');
    $('#planBtn').textContent = tr('ابدأ المقابلة', 'Start the interview');
    return;
  }
  const r = buildReport(state.assessment);
  const wk = planWeek(state.quitAt);
  const form = r.safe.stop.length ? tr('استشير دكتور أولاً', 'See a doctor first') : FORM_LABEL[r.tx.form];
  const stage = r.reviewReason ? tr('موعد الإقلاع بحاجة مراجعة', 'Quit date needs a review') : wk === 0 ? tr('قبل يوم الإقلاع', 'Before quit day') : tr(`الأسبوع ${wk} بعد الإقلاع`, `Week ${wk} after quitting`);
  $('#planSub').textContent = tr(`${stage} · اعتماد ${['منخفض', 'منخفض', 'متوسط', 'عالي'][r.dep.level]} · ${form}`, `${stage} · ${['Low', 'Low', 'Moderate', 'High'][r.dep.level]} dependence · ${form}`);
  $('#planBtn').textContent = tr('افتح التقرير', 'Open the report');
}

// the steps before the quit day; the number is how many days before it each one is due
const PREP = [
  ['notice', tr('لاحظ سجايرك اليوم: إيمتى بتدخّن ومع شو', 'Notice your smoking today: when you smoke, and alongside what'), 5],
  ['delay', tr('أجّل أول سيجارة الصبح ربع ساعة', 'Put off your first cigarette of the morning by 15 minutes'), 4],
  ['buy', tr('اشتري العلاج البديل وخلّيه جاهز', 'Buy your nicotine replacement and have it ready'), 3],
  ['tell', tr('خبّر 2–3 ناس قريبين منك إنك رح تترك', 'Tell 2–3 people close to you that you\'re going to quit'), 2],
  ['plan', tr('اقرأ خطتك للحظات الصعبة بالتقرير', 'Read your plan for the hard moments in the report'), 2],
  ['clean', tr('ليلة الترك: شيل السجاير والولاعات والطفّايات والفيب', 'The night before: get rid of cigarettes, lighters, ashtrays and vapes'), 1],
  ['first', tr('قرر شو رح تعمل أول ساعة بيوم الإقلاع', 'Decide what you\'ll do in the first hour of quit day'), 1],
];

// «يومين ورا بعض», «3 أيام ورا بعض», «11 يوم ورا بعض»
const runText = (n) => (EN ? `${n} days in a row` : n === 2 ? 'يومين ورا بعض' : `${n} ${S.word(n, 'يوم', 'أيام')} ورا بعض`);

// after the quit day: one tap a day, a run of days, the last week at a glance
function renderCheckin() {
  const card = $('#checkinCard');
  if (!card) return;
  const now = Date.now();
  card.hidden = isPrep();
  if (isPrep()) return;
  const today = S.startOfDay(now);
  const done = S.checkedToday(state, now);
  const slipped = S.slipOn(state, today);
  const streak = S.checkinStreak(state, now);
  const set = new Set(S.checkins(state));
  const first = S.startOfDay(state.quitAt);
  const days = Array.from({ length: 7 }, (_, i) => S.startOfDay(today - (6 - i) * S.DAY + S.DAY / 2));
  $('#checkinWeek').innerHTML = days.map((d) => {
    const before = d < first;
    const st = before ? 'off' : S.slipOn(state, d) ? 'slip' : set.has(d) ? 'ok' : d === today ? 'now' : 'gap';
    const name = S.DAY_NAMES[new Date(d).getDay()];
    const label = { off: tr('قبل الإقلاع', 'Before quitting'), slip: tr('دخّنت', 'Smoked'), ok: tr('ما دخّنت', 'Smoke-free'), now: TODAY, gap: tr('ما سجّلت', 'Not logged') }[st];
    return `<li class="ck-${st}" aria-label="${name}: ${label}"><i>${st === 'ok' ? '<svg class="ico"><use href="#i-check"/></svg>' : ''}</i><span>${d === today ? TODAY : name}</span></li>`;
  }).join('');
  const badge = $('#checkinStreak');
  badge.hidden = streak < 2;
  badge.textContent = runText(streak);
  const actions = $('#checkinActions');
  if (slipped) {
    actions.innerHTML = '';
    $('#checkinNote').textContent = tr('سجّلت زلّة اليوم. عادي، المهم ما توقف. بكرا يوم جديد.', 'You logged a slip today. That\'s okay; what matters is that you don\'t give up. Tomorrow is a new day.');
  } else if (done) {
    actions.innerHTML = `<button type="button" class="btn btn-soft" data-ck="smoked">${tr('دخّنت بعدها', 'I smoked after all')}</button>`;
    $('#checkinNote').textContent = streak >= 2 ? tr(`برافو. ${runText(streak)} بدون دخان، ارجع سجّل بكرا.`, `Well done. ${runText(streak)} smoke-free; come back and log tomorrow.`) : tr('برافو. ارجع سجّل بكرا، وخلّي السلسلة تكبر.', 'Well done. Come back and log tomorrow, and keep your streak growing.');
  } else {
    actions.innerHTML = `<button type="button" class="btn btn-red" data-ck="clean"><svg class="ico" aria-hidden="true"><use href="#i-check"/></svg>${tr('ما دخّنت اليوم', 'Smoke-free today')}</button><button type="button" class="btn btn-soft" data-ck="smoked">${tr('دخّنت', 'I smoked')}</button>`;
    $('#checkinNote').textContent = tr('كبسة وحدة كل يوم، وبتشوف أيامك بتتجمّع.', 'One tap a day, and you\'ll watch your days add up.');
  }
}

function renderPrep() {
  const card = $('#prepCard');
  card.hidden = !isPrep();
  if (!isPrep()) return;
  const r = state.assessment ? buildReport(state.assessment) : null;
  const items = PREP.filter(([id]) => id !== 'buy' || (r && r.tx.form !== 'none' && !r.safe.stop.length));
  state.prep = state.prep || {};
  const done = items.filter(([id]) => state.prep[id]).length;
  $('#prepCount').textContent = tr(`${done} من ${items.length}`, `${done} of ${items.length}`);
  // the countdown, and the one thing to do today: the first open step that's due (or the next one)
  // calendar days to the quit day (tomorrow = 1), so the task changes in the morning, not at a random hour
  const left = Math.max(0, Math.round((S.startOfDay(state.quitAt) - S.startOfDay(Date.now())) / S.DAY));
  const open = items.filter(([id]) => !state.prep[id]);
  const today = open.find(([, , due]) => due >= left) || open[0];
  const box = $('#prepToday');
  if (box) {
    box.hidden = !today;
    if (today) box.innerHTML = `<span class="pt-k">${left <= 1 ? (left === 1 ? tr('مهمة اليوم · يوم الإقلاع بكرا', 'Today\'s task · Quit day is tomorrow') : tr('مهمة اليوم · اليوم يومك', 'Today\'s task · Today is the day')) : tr('مهمة اليوم', 'Today\'s task')}</span><p>${today[1]}</p><button type="button" class="btn btn-red" data-prep="${today[0]}"><svg class="ico" aria-hidden="true"><use href="#i-check"/></svg>${tr('عملتها', 'Done')}</button>`;
  }
  $('#prepList').innerHTML = items.map(([id, label]) =>
    `<button type="button" data-prep="${id}" aria-pressed="${!!state.prep[id]}"><span class="box"><svg class="ico"><use href="#i-check"/></svg></span><span>${label}</span></button>`).join('');
}

function answersFromState(s) {
  return {
    name: s.name,
    products: S.activeHabits(s),
    cig_perDay: s.habits.cig.perDay, cig_packPrice: s.habits.cig.packPrice, cig_packSize: s.habits.cig.packSize,
    vp_kind: s.habits.vape.kind, vp_price: s.habits.vape.unitPrice, vp_days: s.habits.vape.daysPerUnit, vp_puffs: s.habits.vape.puffs,
    ar_perWeek: s.habits.argileh.perWeek, ar_price: s.habits.argileh.price,
    nrt_now: s.nrt.active ? 'gum' : 'none',
    gum_mg: s.nrt.mg, gum_max: s.nrt.dailyMax, gum_price: s.nrt.packPrice, gum_count: s.nrt.packCount,
    quitMode: s.quitAt > Date.now() ? 'future' : 'done', when: 'custom', pastDate: s.quitAt, futureDate: s.quitAt,
  };
}

// the intake interview, then the report; keeps history when retaken
async function intake(prev = null) {
  if (!prev) Track.count('start');
  const a = await runAssessment(prev ? (prev.assessment || answersFromState(prev)) : { name: Auth.firstName(currentUser) });
  if (!prev) Track.count('done');
  state = S.createFromAssessment(a, buildReport(a).tx, prev);
  persist();
  if (clockEls.d) renderAll();
  await openReport(a, { first: true });
}

function logGum(btn) {
  const t = Date.now();
  state.nrt.logs.push(t);
  persist();
  renderNRT();
  renderStats();
  renderToday();
  const host = btn?.closest('.card');
  if (!RM && host) {
    const r = btn.getBoundingClientRect();
    const c = host.getBoundingClientRect();
    const plus = document.createElement('span');
    plus.className = 'plus-one';
    plus.textContent = '+1';
    plus.style.left = `${r.left - c.left + r.width / 2 - 14}px`;
    plus.style.top = `${r.top - c.top - 10}px`;
    host.appendChild(plus);
    setTimeout(() => plus.remove(), 950);
  }
  if (!btn) return;
  toast(tr('سجّلت حبة', 'Piece logged'), UNDO, () => {
    const i = state.nrt.logs.lastIndexOf(t);
    if (i > -1) state.nrt.logs.splice(i, 1);
    persist();
    renderNRT();
    renderStats();
    renderToday();
  });
}

const PATCH_MG = [21, 14, 7, 25, 15, 10];
const dayAr = (t) => new Date(t).toLocaleDateString(LOCALE, { day: 'numeric', month: 'long' });
const timeAr = (t) => new Date(t).toLocaleTimeString(LOCALE, { hour: 'numeric', minute: '2-digit' });
const refreshNrt = () => { persist(); renderNRT(); renderPatch(); renderStats(); renderToday(); };

// a new box: from the pharmacy (its price comes off the savings today) or free from a quit clinic
function openBox(kind, after) {
  const gum = kind === 'gum';
  const t = gum ? state.nrt : state.patch;
  const prev = S.boxes(state, kind).pop();
  const free0 = prev ? prev.free : false;
  const mg0 = prev?.mg || (gum ? t.mg : t.steps?.[0]?.mg) || (gum ? 4 : 21);
  const mgs = gum ? [2, 4] : PATCH_MG;
  openSheet(`
    <h2>${gum ? tr('علبة علكة جديدة', 'New box of gum') : tr('علبة لزقات جديدة', 'New box of patches')}</h2>
    <form class="form box-form" id="boxForm" novalidate>
      <div class="seg" role="radiogroup" aria-label="${tr('من وين جبتها', 'Where you got it')}">
        <button type="button" role="radio" data-src="buy" aria-checked="${!free0}">${tr('من الصيدلية', 'From a pharmacy')}</button>
        <button type="button" role="radio" data-src="free" aria-checked="${free0}">${tr('من عيادة الإقلاع', 'From a quit clinic')}</button>
      </div>
      <label class="field" id="boxPriceF">${tr('قديش دفعت؟ (دينار)', 'How much did you pay? (JOD)')}<input type="number" inputmode="decimal" min="0" step="0.25" name="price" value="${esc(prev && !prev.free ? prev.price : t.packPrice || '')}"></label>
      <div class="row2">
        <label class="field">${gum ? tr('كم حبة بالعلبة؟', 'How many pieces in the box?') : tr('كم لزقة بالعلبة؟', 'How many patches in the box?')}<input type="number" inputmode="numeric" min="1" step="1" name="count" value="${esc(prev?.count || t.packCount || (gum ? 30 : 7))}"></label>
        <label class="field">${tr('التركيز', 'Strength')}<select name="mg">${mgs.map((v) => `<option value="${v}" ${v == mg0 ? 'selected' : ''}>${v} ${MG}</option>`).join('')}</select></label>
      </div>
      <p class="box-hint" id="boxHint"></p>
      <div class="sheet-actions">
        <button class="btn btn-red" type="submit">${tr('أضف العلبة', 'Add the box')}</button>
        <button class="btn btn-soft" type="button" data-close>${CLOSE}</button>
      </div>
    </form>`, (sheet) => {
    const f = $('#boxForm', sheet);
    let free = free0;
    const show = () => {
      sheet.querySelectorAll('[data-src]').forEach((b) => b.setAttribute('aria-checked', String((b.dataset.src === 'free') === free)));
      $('#boxPriceF', sheet).hidden = free;
      $('#boxHint', sheet).textContent = free ? tr('ببلاش، فما رح تأثر على توفيرك.', 'It\'s free, so it won\'t affect your savings.') : tr('سعرها بينخصم من توفيرك اليوم، والحبات بعدها بتنعدّ من الباقي بس.', 'Its price comes off your savings today; after that, each piece just counts down what\'s left.');
    };
    sheet.querySelectorAll('[data-src]').forEach((b) => { b.onclick = () => { free = b.dataset.src === 'free'; show(); }; });
    f.addEventListener('submit', (ev) => {
      ev.preventDefault();
      const count = Math.round(parseFloat(f.elements.count.value));
      const cost = free ? 0 : price(f, 'price', NaN);
      if (!(count >= 1 && count <= 1000)) { toast(gum ? tr('اكتب كم حبة بالعلبة', 'Enter how many pieces are in the box') : tr('اكتب كم لزقة بالعلبة', 'Enter how many patches are in the box')); return; }
      if (!free && !Number.isFinite(cost)) { toast(tr('اكتب قديش دفعت، أو اختار «من عيادة الإقلاع»', 'Enter how much you paid, or choose “From a quit clinic”')); return; }
      S.addBox(state, { kind, count, mg: Number(f.elements.mg.value), price: cost, free: free || cost === 0 });
      refreshNrt();
      closeSheet();
      const left = gum ? S.gumStock(state) : S.patchStock(state);
      toast(tr(`انضافت العلبة. صار عندك ${left} ${gum ? S.word(left, 'حبة', 'حبات') : S.word(left, 'لزقة', 'لزقات')}`, `Box added. You now have ${left} ${gum ? (left === 1 ? 'piece' : 'pieces') : (left === 1 ? 'patch' : 'patches')}`));
      after?.();
    });
    show();
  });
}

// gum and patches in one place: switch each on or off, see and remove the boxes and what was
// logged, and the gum's daily limit. Nothing in it opens the keyboard by itself.
function openNrt(kind = state.nrt.active || !state.patch?.active ? 'gum' : 'patch') {
  const gum = kind === 'gum';
  const t = gum ? state.nrt : state.patch;
  if (!t) return;
  openSheet(`
    <h2>${tr('العلكة واللزقات', 'Gum and patches')}</h2>
    <div class="seg" role="tablist" aria-label="${tr('النوع', 'Type')}">
      <button type="button" role="tab" data-kind="gum" aria-selected="${gum}">${tr('علكة', 'Gum')}</button>
      <button type="button" role="tab" data-kind="patch" aria-selected="${!gum}" ${state.patch ? '' : 'disabled'}>${tr('لزقات', 'Patches')}</button>
    </div>
    <form class="form gum-form" id="nrtForm" novalidate>
      <div class="toggles"><label><input type="checkbox" name="active" ${t.active ? 'checked' : ''}><span>${gum ? tr('بستعمل علكة', 'I use gum') : tr('بستعمل لزقات', 'I use patches')}</span></label></div>
      <div class="habit-fields" data-h="nrt" ${t.active ? '' : 'data-off'}>
        <fieldset class="fs"><legend>${tr('العلب', 'Boxes')}</legend>
          <ul class="box-list" id="boxList"></ul>
          <button type="button" class="btn btn-soft" id="boxAdd"><svg class="ico" aria-hidden="true"><use href="#i-plus"/></svg>${tr('أضف علبة', 'Add a box')}</button>
        </fieldset>
        <fieldset class="fs"><legend>${gum ? tr('حبات اليوم', 'Today\'s pieces') : tr('آخر اللزقات', 'Recent patches')}</legend><ul class="gum-logs" id="gumLogs"></ul></fieldset>
        ${gum ? `<fieldset class="fs"><legend>${tr('الحد اليومي', 'Daily limit')}</legend><label class="field">${tr('أكثر إشي باليوم (من نشرة العلبة)', 'Most in a day (from the box\'s leaflet)')}<input type="number" inputmode="numeric" min="1" step="1" name="dailyMax" value="${esc(t.dailyMax)}"></label></fieldset>` : ''}
      </div>
      <div class="sheet-actions">
        <button class="btn btn-red" type="submit">${tr('احفظ', 'Save')}</button>
        <button class="btn btn-soft" type="button" data-close>${CLOSE}</button>
      </div>
    </form>`, (sheet) => {
    const f = $('#nrtForm', sheet);
    const unit = gum ? tr('حبة', 'Piece') : tr('لزقة', 'Patch');
    const fill = () => {
      const list = S.boxes(state, kind).slice().reverse();
      $('#boxList', sheet).innerHTML = list.length
        ? list.map((x) => `<li><span><b>${x.count} ${gum ? S.word(x.count, 'حبة', 'حبات', 'piece') : S.word(x.count, 'لزقة', 'لزقات', 'patch', 'patches')}${x.mg ? ` · ${x.mg} ${MG}` : ''}</b><small>${dayAr(x.at)} · ${x.free ? tr('ببلاش من العيادة', 'Free from the clinic') : `${moneyTxt(x.price)} ${tr('دينار', 'JOD')}`}</small></span><button type="button" class="gum-del" data-box="${x.at}">${REMOVE}</button></li>`).join('')
        : `<li class="gum-empty">${tr('ما في علب مسجّلة.', 'No boxes logged.')}</li>`;
      const since = gum ? S.startOfDay(Date.now()) : Date.now() - 7 * S.DAY;
      const logs = t.logs.filter((x) => x >= since).slice().reverse();
      $('#gumLogs', sheet).innerHTML = logs.length
        ? logs.map((x) => `<li><span>${unit} ${gum ? tr('الساعة', 'at') : ''} <bdi>${gum ? timeAr(x) : `${dayAr(x)} ${timeAr(x)}`}</bdi></span><button type="button" class="gum-del" data-t="${x}">${REMOVE}</button></li>`).join('')
        : `<li class="gum-empty">${gum ? tr('ما سجّلت ولا حبة اليوم.', 'You haven\'t logged a piece today.') : tr('ما سجّلت لزقات بآخر أسبوع.', 'You haven\'t logged a patch in the last week.')}</li>`;
    };
    sheet.querySelectorAll('[data-kind]').forEach((b) => { b.onclick = () => { if (b.dataset.kind !== kind) openNrt(b.dataset.kind); }; });
    sheet.addEventListener('click', (ev) => {
      const del = ev.target.closest('.gum-del');
      if (!del) return;
      if (del.dataset.box) { S.removeBox(state, kind, Number(del.dataset.box)); toast(tr('انشالت العلبة', 'Box removed')); }
      else { const i = t.logs.lastIndexOf(Number(del.dataset.t)); if (i > -1) t.logs.splice(i, 1); toast(tr(`انشالت ال${unit}`, `${unit} removed`)); }
      refreshNrt();
      fill();
    });
    $('#boxAdd', sheet).onclick = () => openBox(kind, () => openNrt(kind));
    f.elements.active.onchange = () => sheet.querySelector('[data-h="nrt"]').toggleAttribute('data-off', !f.elements.active.checked);
    f.addEventListener('submit', (ev) => {
      ev.preventDefault();
      t.active = f.elements.active.checked;
      if (gum) t.dailyMax = Math.round(num(f, 'dailyMax', t.dailyMax));
      persist();
      closeSheet();
      renderAll();
      toast(gum ? tr('انحفظت إعدادات العلكة', 'Gum settings saved') : tr('انحفظت إعدادات اللزقات', 'Patch settings saved'));
    });
    fill();
  });
}

// ---------------------------------------------------------------- health
function renderHealth() {
  const list = S.milestonesFor(state);
  const e = S.elapsed(state);
  const doneN = list.filter((m) => m.at <= e).length;
  const next = S.nextMilestone(state);
  setNum($('#bodyDone'), doneN);
  $('#bodyTotal').textContent = tr(`من ${list.length}`, `of ${list.length}`);
  $('#bodyNext').textContent = next ? next.name : tr('خلّصت كل الخطوات', 'You\'ve reached every milestone');
  $('#bodyLeft').textContent = next ? (isPrep() ? tr('بتبلّش من يوم الإقلاع', 'Starts on quit day') : tr(`باقي ${S.duration(next.left)}`, `${S.duration(next.left)} to go`)) : '';
  $('#miles').innerHTML = list.map((m) => {
    const done = m.at <= e;
    const now = !done && next && m === list.find((x) => x.at === next.at && x.text === next.text);
    const cls = done ? 'done' : now ? 'now' : 'later';
    const dot = done ? '<svg class="ico"><use href="#i-check"/></svg>' : '';
    const bar = now ? `<div class="bar"><i style="--p:${next.progress.toFixed(4)}"></i></div>` : '';
    return `<li class="mile ${cls}"><span class="dot">${dot}</span><div><span class="t">${m.name}${now ? tr(` · باقي ${S.duration(next.left)}`, ` · ${S.duration(next.left)} to go`) : ''}</span><p>${Content.text('milestone', m.id, m.text)}</p>${bar}</div></li>`;
  }).join('');
}

// ---------------------------------------------------------------- cravings
function renderCravings() {
  const body = $('#cravBody');
  if (!state.cravings.length) {
    body.innerHTML = `<div class="empty"><b>${tr('لسّا ما في رغبات', 'No cravings yet')}</b>${tr('كل ما تضغط «عندي رغبة» بتنحسب هون.', 'Every time you tap “Craving”, it\'s counted here.')}</div>`;
    return;
  }
  const days = S.perDayCounts(state.cravings, Date.now(), 7, (c) => c.at);
  const max = Math.max(3, ...days.map((d) => d.n));
  const cols = days.map((d, i) => {
    const today = i === 6;
    const name = today ? TODAY : S.DAY_NAMES[new Date(d.day).getDay()];
    return `<div class="col ${today ? 'today' : ''}"><span class="n">${d.n}</span><i class="b" style="--h:${(d.n / max).toFixed(3)}"></i><span class="dn">${name}</span></div>`;
  }).join('');
  const trig = S.triggerCounts(state).slice(0, 4);
  const tmax = Math.max(1, ...trig.map((t) => t.n));
  const trows = trig.length
    ? `<div class="trig">${trig.map((t) => `<div class="trig-row"><span>${t.label}</span><div class="bar"><i style="--p:${(t.n / tmax).toFixed(3)}"></i></div><span class="n">${t.n}</span></div>`).join('')}</div>`
    : '';
  const rated = state.cravings.filter((c) => c.before && c.after);
  const avg = (k) => rated.reduce((x, c) => x + c[k], 0) / rated.length;
  const drop = rated.length
    ? `<div class="drop-stat"><span>${tr('القوة بالمعدّل', 'Average strength')}</span><b style="--v:${avg('before')}">${avg('before').toFixed(1)}</b><i aria-hidden="true"></i><b style="--v:${avg('after')}">${avg('after').toFixed(1)}</b><span>${tr('بعد ما تعدّيها', 'after you ride it out')}</span></div>`
    : '';
  body.innerHTML = `${drop}<div class="chart">${cols}</div>${trows}`;
}

// ---------------------------------------------------------------- goal
function renderGoal() {
  const body = $('#goalBody');
  const g = state.goal;
  if (!g) {
    body.innerHTML = `<div class="empty"><b>${tr('شو بدك تشتري من التوفير؟', 'What do you want to buy with your savings?')}</b><button class="btn btn-ink" id="goalSet">${tr('حط هدف', 'Set a goal')}</button></div>`;
    $('#goalSet').onclick = openGoal;
    return;
  }
  const net = S.savings(state).depositedCents / 100;
  const p = Math.min(1, net / g.amount);
  const left = g.amount - net;
  body.innerHTML = `
    <p class="card-sub" style="margin:-6px 0 6px">${esc(g.title)}</p>
    <div class="goal-amt"><span class="n" id="goalN">0</span><span class="of">${tr(`من ${S.fmtMoney(g.amount)} د.أ`, `of ${S.fmtMoney(g.amount)} JOD`)}</span></div>
    <div class="bar red"><i style="--p:${p.toFixed(4)}"></i></div>
    <p class="eta">${left <= 0 ? tr('وصلت هدفك. كافئ حالك، بتستاهل.', 'You\'ve reached your goal. Treat yourself; you\'ve earned it.') : tr(`باقي إيداع ${S.fmtMoney(left)} د.أ لهدفك`, `${S.fmtMoney(left)} JOD more to deposit to reach your goal`)}</p>
    <button class="btn btn-soft" id="goalEdit" style="margin-top:12px">${tr('عدّل الهدف', 'Edit the goal')}</button>`;
  setNum($('#goalN'), net, 2);
  $('#goalEdit').onclick = openGoal;
}

// ---------------------------------------------------------------- guardian + buddy
function renderGuardian() {
  const e = S.elapsed(state);
  const d = e / S.DAY;
  $('#guardBar').style.setProperty('--p', Math.min(1, d / 30).toFixed(4));
  $('#guardBadge').textContent = tr(`${Math.min(30, Math.floor(d))} من 30`, `${Math.min(30, Math.floor(d))} of 30`);
  $('#guardTxt').textContent = d >= 30 ? tr('صرت حارس. بتقدر تساعد غيرك وقت رغبتهم.', 'You\'re a Guardian now. You can help others through their cravings.') : tr(`بعد ${S.duration(30 * S.DAY - e)} بتصير حارس وبتساعد غيرك.`, `In ${S.duration(30 * S.DAY - e)} you\'ll become a Guardian and can help others.`);
}

function renderSlips() {
  const n = S.slipUnits(state);
  const el = $('#slipNote');
  el.hidden = !n;
  if (n) {
    const what = EN ? `${n} ${n === 1 ? 'slip' : 'slips'}` : n === 1 ? 'زلّة وحدة' : n === 2 ? 'زلّتين' : `${n} ${S.word(n, 'زلّة', 'زلّات')}`;
    el.textContent = S.primaryHabit(state) === 'vape'
      ? tr(`سجّلت ${what} بهالمحاولة.`, `You\'ve logged ${what} in this attempt.`)
      : tr(`سجّلت ${what} بهالمحاولة، وانخصمت من التوفير والعدّ.`, `You\'ve logged ${what} in this attempt; they\'re taken off your savings and your count.`);
  }
}

function renderBuddy() {
}

// ---------------------------------------------------------------- the stations album
function renderAlbum() {
  $('#albumBody').innerHTML = albumHtml();
  $('#albumDone').textContent = albumDone();
}
// a tapped station: the home page, walking to that step
const visitStation = (ev) => {
  const b = ev.target.closest('[data-step]');
  if (!b) return;
  closeSheet();
  showPage('home');
  goToStep(Number(b.dataset.step));
};
function openStations() {
  openSheet(`<h2>${tr('محطات الوطن العربي', 'Stations of the Arab world')}</h2><p class="lead">${tr('كل يوم بدون دخان درجة، وكل محطة بلد.', 'Every smoke-free day is a step, and every station is a country.')}</p>${albumHtml(true)}<div class="sheet-actions"><button class="btn btn-soft" data-close>${CLOSE}</button></div>`, (sheet) => {
    sheet.querySelector('.stns').onclick = visitStation;
  });
}

function renderHeader() {
  const h = new Date().getHours();
  $('#greet').textContent = h >= 4 && h < 12 ? tr('صباح الخير', 'Good morning') : tr('مسا الخير', 'Good evening');
  $('#name').textContent = state.name || tr('بطل', 'champ');
  $('#openAccount').textContent = currentUser ? (Auth.firstName(currentUser) || state.name || tr('ح', 'A')).slice(0, 1) : tr('حسابي', 'My account');
  $('#openAccount').setAttribute('aria-label', currentUser ? tr('حسابي', 'My account') : tr('تسجيل الدخول', 'Sign in'));
}

// ---------------------------------------------------------------- team content
// The announcement (closable) and the day's message come from the admin area.
function renderContent() {
  const box = $('#announce');
  const a = Content.announcement();
  if (a) {
    if (box.dataset.id !== a.id) {
      box.dataset.id = a.id;
      box.innerHTML = `<div class="announce-body">${a.title ? `<b>${a.title}</b>` : ''}<p>${a.body}</p>
        ${a.link ? `<a class="announce-link" href="${a.link}" target="_blank" rel="noopener">${a.label}</a>` : ''}</div>
        <button class="icon-btn" type="button" aria-label="${tr('سكّر الإعلان', 'Close the announcement')}"><svg class="ico"><use href="#i-close"/></svg></button>`;
      box.querySelector('button').onclick = () => { Content.dismiss(a.id); box.hidden = true; delete box.dataset.id; };
    }
    box.hidden = false;
  } else {
    box.hidden = true;
    delete box.dataset.id;
  }
  const msg = $('#heroMsg');
  const day = isPrep() ? 0 : Math.floor(S.elapsed(state) / S.DAY) + 1;
  const line = Content.daily(day);
  if (msg.innerHTML !== line) msg.innerHTML = line;
  msg.hidden = !line;
}

function renderAll() {
  renderHeader();
  renderContent();
  renderHero();
  newDay();
  renderStairs();
  renderAlbum();
  tickClock();
  renderNext();
  renderStats();
  renderNRT();
  renderHealth();
  renderCravings();
  renderGoal();
  renderGuardian();
  renderBuddy();
  renderSlips();
  renderPlan();
  renderPatch();
  renderPrep();
  renderCheckin();
  renderInstall($('#installCard'), { native: Notify.native() });
  renderToday();
  renderCut();
  renderApproach();
}

// ---------------------------------------------------------------- toast
let toastTimer = 0;
function toast(msg, actLabel, act) {
  const t = $('#toast');
  $('#toastMsg').textContent = msg;
  const b = $('#toastAct');
  b.hidden = !actLabel;
  if (actLabel) {
    b.textContent = actLabel;
    b.onclick = () => { act(); t.classList.remove('show'); };
  }
  t.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove('show'), actLabel ? 5000 : 3200);
}

// ---------------------------------------------------------------- sheets
let sheetOpener = null;
let sheetCloseTimer = 0;
let sheetOverflow = '';
function openSheet(html, mount) {
  const sheet = $('#sheet');
  const bd = $('#backdrop');
  sheetOpener = document.activeElement;
  clearTimeout(sheetCloseTimer);
  if (sheet.hidden) sheetOverflow = document.body.style.overflow;
  document.body.style.overflow = 'hidden';
  document.querySelector('.app').inert = true;
  document.querySelector('.tabbar').inert = true;
  holdStairs(true);
  sheet.innerHTML = `<div class="grab"></div>${html}`;
  sheet.hidden = false;
  bd.hidden = false;
  requestAnimationFrame(() => requestAnimationFrame(() => {
    sheet.classList.add('open');
    bd.classList.add('open');
  }));
  sheet.querySelectorAll('[data-close]').forEach((b) => { b.onclick = closeSheet; });
  mount?.(sheet);
  sheet.onkeydown = (ev) => {
    if (ev.key !== 'Tab') return;
    const items = [...sheet.querySelectorAll('input, button, select, summary, a[href]')].filter((el) => !el.disabled && el.getClientRects().length);
    if (ev.shiftKey && document.activeElement === items[0]) { ev.preventDefault(); items.at(-1)?.focus(); }
    else if (!ev.shiftKey && document.activeElement === items.at(-1)) { ev.preventDefault(); items[0]?.focus(); }
  };
  // on a phone, focusing a field opens the keyboard over the sheet; focus the sheet itself there
  const touch = matchMedia('(pointer: coarse)').matches;
  setTimeout(() => (touch ? sheet : sheet.querySelector('input, button:not(.danger), select'))?.focus({ preventScroll: true }), 60);
}

function closeSheet() {
  const sheet = $('#sheet');
  const bd = $('#backdrop');
  if (sheet.hidden) return;
  sheet.classList.remove('open');
  bd.classList.remove('open');
  document.querySelector('.app').inert = false;
  document.querySelector('.tabbar').inert = false;
  holdStairs(false);
  document.body.style.overflow = sheetOverflow;
  sheetCloseTimer = setTimeout(() => { sheet.hidden = true; bd.hidden = true; sheet.innerHTML = ''; }, 450);
  sheetOpener?.focus?.({ preventScroll: true });
}

function toLocalInput(t) {
  const d = new Date(t);
  const p = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`;
}

function num(form, name, fallback) {
  const v = parseFloat(form.elements[name]?.value);
  return Number.isFinite(v) && v > 0 ? v : fallback;
}

// a price can be zero (gum given free by a quit-smoking clinic)
function price(form, name, fallback) {
  const v = parseFloat(form.elements[name]?.value);
  return Number.isFinite(v) && v >= 0 ? v : fallback;
}

// ---------------------------------------------------------------- reminders (the phone app)
const REMIND_KINDS = [
  ['danger', tr('أوقات الخطر', 'Risky moments'), tr('حسب اللي حكيتلنا عنه: القهوة، بعد الأكل، السهر…', 'Based on what you told us: coffee, after meals, late nights…')],
  ['milestones', tr('الإنجازات', 'Milestones'), tr('كل محطة بتوصلها، ويوم الطفي', 'Every milestone you reach, and your quit day')],
  ['daily', tr('تذكير يومي', 'Daily reminder'), tr('رسالة اليوم، واللزقة الصبح', 'The message of the day, and your morning patch')],
  ['news', tr('أخبار طفّيها', 'Tafiha news'), tr('إعلانات قليلة من فريق طفّيها', 'Occasional announcements from the Tafiha team')],
];

// reminder emails on the days that matter (supabase/mail.sql); the server keeps the choice
async function renderMailSwitch(box) {
  box.insertAdjacentHTML('beforeend', `<div class="remind-list"><label class="remind"><span><b>${tr('إيميلات التذكير', 'Reminder emails')}</b><small>${tr('قبل يوم الإقلاع بيوم، ويومها، وبعد 3 أيام وأسبوع وشهر', 'The day before your quit day, on the day, then after 3 days, a week and a month')}</small></span>
    <input type="checkbox" data-mail disabled><i aria-hidden="true"></i></label></div>`);
  const input = box.querySelector('[data-mail]');
  const call = async (want) => {
    const c = await sbClient();
    const { data, error } = await c.rpc('tafiha_me_mail', { want });
    if (error) throw error;
    return data === true;
  };
  try { input.checked = await call(null); input.disabled = false; } catch { input.closest('.remind').hidden = true; return; }
  input.onchange = async () => {
    input.disabled = true;
    try { input.checked = await call(input.checked); toast(input.checked ? tr('رح نذكّرك بالإيميل بالأيام المهمة.', 'We\'ll email you a reminder on the days that matter.') : tr('وقّفنا إيميلات التذكير.', 'Reminder emails are off.')); }
    catch { input.checked = !input.checked; toast(NET_FAIL); }
    input.disabled = false;
  };
}

async function renderReminders(box) {
  if (currentUser) renderMailSwitch(box);
  if (!Notify.native()) {
    box.insertAdjacentHTML('beforeend', `<p class="card-sub">${tr('تذكيرات أوقات الخطر والإنجازات بتشتغل بتطبيق طفّيها على الموبايل.', 'Reminders for risky moments and milestones work in the Tafiha mobile app.')}</p>`);
    return;
  }
  const allowed = await Notify.permission() === 'granted';
  const p = Notify.prefs();
  box.insertAdjacentHTML('beforeend', allowed
    ? `<div class="remind-list">${REMIND_KINDS.map(([k, t, d]) => `
        <label class="remind"><span><b>${t}</b><small>${d}</small></span>
          <input type="checkbox" data-remind="${k}" ${p[k] ? 'checked' : ''}><i aria-hidden="true"></i></label>`).join('')}</div>`
    : `<p class="card-sub">${tr('التذكيرات مطفية. بنذكّرك بأوقات الخطر وبكل إنجاز، وبتقدر توقف أي نوع منها.', 'Reminders are off. We remind you at risky moments and at every milestone, and you can turn off any kind.')}</p>
       <button class="btn btn-soft" type="button" data-remind-on>${tr('شغّل التذكيرات', 'Turn on reminders')}</button>`);
  box.querySelectorAll('[data-remind]').forEach((input) => {
    input.onchange = () => { Notify.setPrefs({ [input.dataset.remind]: input.checked }); Notify.reschedule(state); };
  });
  const on = box.querySelector('[data-remind-on]');
  if (on) on.onclick = async () => {
    const r = await Notify.ask();
    if (r === 'granted') { Notify.reschedule(state); box.querySelectorAll(':scope > :not(legend)').forEach((el) => el.remove()); renderReminders(box); }
    else toast(tr('التذكيرات مطفية من إعدادات التلفون. شغّلها من هناك لطفّيها.', 'Notifications are turned off in your phone\'s settings. Turn them on there for Tafiha.'));
  };
}

// After the plan opens for the first time: ask once, in our own words, before the system asks.
async function startReminders() {
  Notify.onOpen((extra) => { if (extra.open === 'craving') openCraving(); });
  if (!Notify.native()) return;
  const permission = await Notify.permission();
  if (permission === 'granted') { Notify.reschedule(state); return; }
  if (permission !== 'prompt' || Notify.prefs().asked || !state) return;
  setTimeout(async () => {
    const yes = await accountChoice(tr('خلّي طفّيها يذكّرك', 'Let Tafiha remind you'),
      tr('بنذكّرك بأوقات الخطر اللي حكيتلنا عنها، وبكل إنجاز بتوصله. بتقدر توقف أي نوع من الإعدادات.', 'We\'ll remind you at the risky moments you told us about, and at every milestone you reach. You can turn off any kind in Settings.'),
      tr('شغّل التذكيرات', 'Turn on reminders'), tr('بعدين', 'Later'));
    if (!yes) { Notify.setPrefs({ asked: true }); return; }
    if (await Notify.ask() === 'granted') { Notify.reschedule(state); toast(tr('تمام، رح نذكّرك', 'Done, we\'ll remind you')); }
  }, 1200);
}

// Android's back button: close what's open, step back, or leave the app from the home page.
function wireBackButton() {
  const App = globalThis.Capacitor?.Plugins?.App;
  if (!Notify.native() || !App) return;
  App.addListener('backButton', () => {
    const dialog = document.querySelector('dialog[open]');
    if (dialog) { dialog.dispatchEvent(new Event('cancel', { cancelable: true })); return; }
    const intro = document.querySelector('.intro');
    if (intro) { const b = intro.querySelector('.intro-page:not([inert]) [data-back]'); if (b) b.click(); else App.minimizeApp(); return; }
    const overlays = [...document.querySelectorAll('.onb')];
    const top = overlays.at(-1);
    if (top) { const b = top.querySelector('.onb-back'); if (b && getComputedStyle(b).visibility !== 'hidden') b.click(); else App.minimizeApp(); return; }
    if (!$('#sheet').hidden) { closeSheet(); return; }
    const craving = $('#craving');
    if (craving && !craving.hidden) { $('#cvClose').click(); return; }
    const report = document.querySelector('.report');
    if (report) { report.querySelector('.rp-done')?.click(); return; }
    if (!document.querySelector('.page[data-page="home"]').classList.contains('is-active')) { showPage('home'); return; }
    App.minimizeApp();
  });
}

function openSettings() {
  const s = state;
  const defaults = S.createState().habits;
  const h = Object.fromEntries(Object.entries(s.habits).map(([kind, values]) => [kind, { ...defaults[kind], ...Object.fromEntries(Object.entries(values).filter(([, value]) => value != null)) }]));
  const field = (label, name, value, step = 'any', extra = '') =>
    `<label class="field" ${extra}>${label}<input type="number" inputmode="decimal" min="0" step="${step}" name="${name}" value="${esc(value)}"></label>`;
  const kinds = Object.entries(S.VAPE_KINDS)
    .map(([k, v]) => `<option value="${k}" ${h.vape.kind === k ? 'selected' : ''}>${v.label}</option>`).join('');
  openSheet(`
    <h2>${tr('إعداداتك', 'Your settings')}</h2>
    <p class="lead">${tr('من هالأرقام بنحسب توفيرك ومحطاتك. عدّلها براحتك.', 'We use these numbers to work out your savings and milestones. Change them any time.')}</p>
    <form class="form" id="setForm" novalidate>
      <fieldset class="fs"><legend>${tr('اللغة', 'Language')}</legend>${langSwitch()}</fieldset>
      <fieldset class="fs"><legend>${tr('أجهزتك', 'Your devices')}</legend>
        <p class="sync-line" id="syncLine"><span class="sync-dot" data-s="${Sync.getStatus()}"></span><span>${SYNC_LABEL[Sync.getStatus()] || ''}</span></p>
        <p class="card-sub">${currentUser ? tr('سجّل دخول بنفس الحساب على جهازك التاني.', 'Sign in with the same account on your other device.') : tr('بدون حساب، رحلتك بتضل على هالجهاز بس. اعمل حساب من «حسابي» حتى تنحفظ وتتزامن.', 'Without an account, your journey stays on this device only. Create one from “My account” to save and sync it.')}</p>
      </fieldset>
      <fieldset class="fs" id="remindSet"><legend>${tr('التذكيرات', 'Reminders')}</legend></fieldset>
      <fieldset class="fs"><legend>${tr('إنت', 'You')}</legend>
        <label class="field">${tr('اسمك', 'Your name')}<input name="name" value="${esc(s.name)}" maxlength="24" autocomplete="given-name"></label>
        <label class="field">${tr('يوم الإقلاع', 'Quit day')}<input type="datetime-local" name="quitAt" value="${toLocalInput(s.quitAt)}" required></label>
      </fieldset>
      <fieldset class="fs"><legend>${tr('شو كنت تستعمل؟', 'What did you use?')}</legend>
        <div class="toggles">
          ${Object.keys(S.HABITS).map((k) => `<label><input type="checkbox" name="h_${k}" ${h[k].active ? 'checked' : ''}><span>${S.HABITS[k].label}</span></label>`).join('')}
        </div>
        <div class="habit-fields" data-h="cig" ${h.cig.active ? '' : 'data-off'}>
          <div class="row2">${field(tr('كم سيجارة باليوم', 'Cigarettes a day'), 'cig_perDay', h.cig.perDay, 1)}${field(tr('سعر الباكيت (د.أ)', 'Price of a pack (JOD)'), 'cig_packPrice', h.cig.packPrice, 0.05)}</div>
          ${field(tr('كم سيجارة بالباكيت', 'Cigarettes in a pack'), 'cig_packSize', h.cig.packSize, 1)}
        </div>
        <div class="habit-fields" data-h="vape" ${h.vape.active ? '' : 'data-off'}>
          <label class="field">${tr('نوع الفيب', 'Type of vape')}<select name="vape_kind">${kinds}</select></label>
          <div class="row2">${field(tr('السعر (د.أ)', 'Price (JOD)'), 'vape_unitPrice', h.vape.unitPrice, 0.25)}${field(tr('كم يوم بيخلص معك', 'How many days one lasts you'), 'vape_daysPerUnit', h.vape.daysPerUnit, 0.5)}</div>
          ${field(tr('كم سحبة مكتوب عليه', 'Puffs written on it'), 'vape_puffs', h.vape.puffs, 100, `data-puffs ${h.vape.kind === 'disposable' ? '' : 'hidden'}`)}
        </div>
        <div class="habit-fields" data-h="argileh" ${h.argileh.active ? '' : 'data-off'}>
          <div class="row2">${field(tr('كم راس بالأسبوع', 'Shisha sessions a week'), 'argileh_perWeek', h.argileh.perWeek, 1)}${field(tr('سعر الراس (د.أ)', 'Price of a session (JOD)'), 'argileh_price', h.argileh.price, 0.25)}</div>
        </div>
      </fieldset>
      <fieldset class="fs"><legend>${tr('البدائل', 'Nicotine replacement')}</legend>
        <button type="button" class="btn btn-soft" id="openGum">${tr('العلكة واللزقات', 'Gum and patches')}</button>
      </fieldset>
      <div class="sheet-actions">
        <button class="btn btn-red" type="submit">${tr('احفظ', 'Save')}</button>
        <button class="btn btn-soft" type="button" data-close>${CANCEL}</button>
        <button class="btn btn-line" type="button" id="retake">${tr('أعد مقابلة الإقلاع', 'Retake the quit interview')}</button>
        ${!currentUser ? `<button class="danger" type="button" id="resetAll">${tr('امسح كل بياناتي وابدأ من جديد', 'Erase all my data and start over')}</button>` : ''}
      </div>
    </form>`, (sheet) => {
    const f = $('#setForm', sheet);
    renderReminders($('#remindSet', sheet));
    wireLangSwitch(sheet);
    f.addEventListener('change', (ev) => {
      const m = ev.target.name?.match(/^h_(\w+)$/);
      if (m) sheet.querySelector(`[data-h="${m[1]}"]`)?.toggleAttribute('data-off', !ev.target.checked);
      if (ev.target.name === 'vape_kind') sheet.querySelector('[data-puffs]').hidden = ev.target.value !== 'disposable';
    });
    $('#openGum', sheet).onclick = () => openNrt();
    $('#retake', sheet).onclick = () => { closeSheet(); setTimeout(() => intake(state), 350); };
    const reset = $('#resetAll', sheet);
    if (reset) reset.onclick = () => {
      if (!reset.dataset.armed) {
        reset.dataset.armed = '1';
        reset.textContent = tr('متأكد؟ اضغط كمان مرة للمسح', 'Are you sure? Tap again to erase');
        return;
      }
      state = S.reset();
      Sync.forget();
      Sync.initSync(syncOptions());
      closeSheet();
      setTimeout(() => intake(null), 350);
    };
    f.addEventListener('submit', (ev) => {
      ev.preventDefault();
      const active = Object.keys(S.HABITS).filter((k) => f.elements[`h_${k}`].checked);
      if (!active.length) { toast(tr('اختار شي واحد على الأقل كنت تستعمله', 'Choose at least one thing you used')); return; }
      const q = new Date(f.elements.quitAt.value).getTime();
      state.name = f.elements.name.value.trim() || state.name;
      if (!Number.isFinite(q) || q <= 0) { toast(tr('اختار يوم إقلاع صحيح', 'Choose a valid quit day')); return; }
      state.quitAt = q;
      if (state.assessment) state.assessment = { ...state.assessment, quitAt: q, quitMode: q > Date.now() ? 'future' : 'done' };
      Object.keys(S.HABITS).forEach((k) => { state.habits[k].active = active.includes(k); });
      Object.assign(state.habits.cig, {
        perDay: num(f, 'cig_perDay', h.cig.perDay), packPrice: num(f, 'cig_packPrice', h.cig.packPrice),
        packSize: num(f, 'cig_packSize', h.cig.packSize),
      });
      Object.assign(state.habits.vape, {
        kind: f.elements.vape_kind.value, unitPrice: num(f, 'vape_unitPrice', h.vape.unitPrice),
        daysPerUnit: num(f, 'vape_daysPerUnit', h.vape.daysPerUnit), puffs: num(f, 'vape_puffs', h.vape.puffs),
      });
      Object.assign(state.habits.argileh, {
        perWeek: num(f, 'argileh_perWeek', h.argileh.perWeek), price: num(f, 'argileh_price', h.argileh.price),
      });
      persist();
      closeSheet();
      renderAll();
      toast(tr('انحفظت إعداداتك', 'Your settings are saved'));
    });
  });
}

function openGoal() {
  const g = state.goal || { title: '', amount: '' };
  openSheet(`
    <h2>${tr('هدفك من التوفير', 'Your savings goal')}</h2>
    <p class="lead">${tr('شو بدك تشتري من المصاري اللي كانت تروح عالدخان؟', 'What do you want to buy with the money that used to go on smoking?')}</p>
    <form class="form" id="goalForm" novalidate>
      <label class="field">${tr('الهدف', 'Goal')}<input name="title" value="${esc(g.title)}" maxlength="40" placeholder="${tr('مثلاً: سفرة للعقبة', 'For example: a trip to Aqaba')}"></label>
      <label class="field">${tr('المبلغ (د.أ)', 'Amount (JOD)')}<input name="amount" type="number" inputmode="decimal" min="1" step="1" value="${esc(g.amount)}"></label>
      <div class="sheet-actions">
        <button class="btn btn-red" type="submit">${tr('احفظ الهدف', 'Save the goal')}</button>
        ${state.goal ? `<button class="btn btn-soft" type="button" id="goalDel">${tr('شيل الهدف', 'Remove the goal')}</button>` : `<button class="btn btn-soft" type="button" data-close>${CANCEL}</button>`}
      </div>
    </form>`, (sheet) => {
    const f = $('#goalForm', sheet);
    f.addEventListener('submit', (ev) => {
      ev.preventDefault();
      const title = f.elements.title.value.trim();
      const amount = parseFloat(f.elements.amount.value);
      if (!title || !(amount > 0)) { toast(tr('اكتب الهدف والمبلغ', 'Enter the goal and the amount')); return; }
      state.goal = { title, amount };
      persist();
      closeSheet();
      renderGoal();
      toast(tr('انحفظ هدفك', 'Your goal is saved'));
    });
    const del = $('#goalDel', sheet);
    if (del) del.onclick = () => { state.goal = null; persist(); closeSheet(); renderGoal(); };
  });
}

function openSlip() {
  openSheet(`
    <h2>${tr('زلّيت؟ عادي.', 'Slipped? That\'s okay.')}</h2>
    <p class="lead">${tr('أغلب اللي تركوا زلّوا مرة أو أكتر قبل ما يثبتوا. المهم شو بتعمل هلأ.', 'Most people who quit slipped once or more before it stuck. What matters is what you do now.')}</p>
    <div class="sheet-actions">
      <button class="btn btn-ink" id="slipKeep">${tr('زلّة وحدة، وبكمّل', 'Just one slip; I\'m carrying on')}</button>
      <button class="btn btn-line" id="slipReset">${tr('رجعت، بدي أبلّش من جديد', 'I went back; I want to start again')}</button>
      <button class="btn btn-soft" data-close>${CANCEL}</button>
    </div>`, (sheet) => {
    $('#slipKeep', sheet).onclick = () => {
      state.slips.push({ at: Date.now(), n: 1 });
      persist();
      closeSheet();
      renderAll();
      toast(S.primaryHabit(state) === 'vape' ? tr('انسجلت. عدّادك مكمّل، وإنت كمان.', 'Logged. Your counter keeps going, and so do you.') : tr('انسجلت وانخصمت من أرقامك. عدّادك مكمّل، وإنت كمان.', 'Logged and taken off your numbers. Your counter keeps going, and so do you.'));
    };
    const r = $('#slipReset', sheet);
    r.onclick = () => {
      if (!r.dataset.armed) {
        r.dataset.armed = '1';
        r.textContent = tr('متأكد؟ العدّاد والتوفير والإيداعات رح يرجعوا صفر', 'Are you sure? Your counter, savings and deposits will go back to zero');
        return;
      }
      S.restartJourney(state);
      persist();
      closeSheet();
      renderAll();
      toast(tr('بلّشنا من الصفر. أول دقيقة هي أهم دقيقة.', 'We\'ve started from zero. The first minute is the most important one.'));
    };
  });
}

// «شارك يومك»: three story styles, each as an image or a 10-second reel made on the phone
let storyUrls = [];
async function openShare() {
  const btn = $('#shareBtn');
  btn.disabled = true;
  try {
    storyUrls.forEach((u) => URL.revokeObjectURL(u));
    storyUrls = [];
    const mode = heroMode();
    const [stills, format] = await Promise.all([
      Promise.all(STORY_STYLES.map((st) => makeStory(state, mode, st.id))),
      reelFormat().catch(() => null),
    ]);
    const urls = stills.map((b) => URL.createObjectURL(b));
    storyUrls.push(...urls);
    const reels = {};
    let style = 0;
    let kind = 'image';
    let busy = false;
    openSheet(`
      <h2>${tr('شارك يومك', 'Share your day')}</h2>
      <p class="lead">${tr('اختار الشكل اللي بيعجبك، وشاركه صورة أو فيديو 10 ثواني عالستوري.', 'Pick the look you like and share it to your story as a picture or a 10-second video.')}</p>
      <div class="story-stage" id="stStage"></div>
      <div class="story-styles" role="radiogroup" aria-label="${tr('شكل الستوري', 'Story style')}">
        ${STORY_STYLES.map((st, i) => `
          <button type="button" class="story-style" role="radio" aria-checked="${i === 0}" data-i="${i}">
            <img src="${urls[i]}" alt=""><span>${st.name}</span>
          </button>`).join('')}
      </div>
      <div class="story-kind" role="radiogroup" aria-label="${tr('صورة أو فيديو', 'Picture or video')}">
        <button type="button" role="radio" aria-checked="true" data-kind="image">${tr('صورة', 'Picture')}</button>
        <button type="button" role="radio" aria-checked="false" data-kind="reel" ${format ? '' : 'disabled'}>${tr('فيديو 10 ثواني', '10-second video')}</button>
      </div>
      <p class="story-note" id="stNote">${format ? '' : tr('هالجهاز ما بيقدر يعمل فيديو، بس الصورة جاهزة.', 'This device can\'t make a video, but the picture is ready.')}</p>
      <div class="sheet-actions">
        <button class="btn btn-red" id="doShare">${tr('شارك', 'Share')}</button>
        <a class="btn btn-soft" id="doSave">${tr('نزّل', 'Download')}</a>
        <button class="btn btn-soft" data-close>${CLOSE}</button>
      </div>`, (sheet) => {
      const stage = $('#stStage', sheet);
      const note = $('#stNote', sheet);
      const share = $('#doShare', sheet);
      const save = $('#doSave', sheet);
      const styleBtns = [...sheet.querySelectorAll('.story-style')];
      const kindBtns = [...sheet.querySelectorAll('.story-kind button')];

      const current = () => {
        const id = STORY_STYLES[style].id;
        if (kind === 'image') return { blob: stills[style], url: urls[style], name: `tafiha-story-${id}.png` };
        const r = reels[id];
        return r && { blob: r.blob, url: r.url, name: `tafiha-reel-${id}.${r.ext}` };
      };

      const render = () => {
        styleBtns.forEach((b, i) => { b.setAttribute('aria-checked', String(i === style)); b.disabled = busy; });
        kindBtns.forEach((b) => { b.setAttribute('aria-checked', String(b.dataset.kind === kind)); if (busy) b.disabled = true; else if (b.dataset.kind === 'image' || format) b.disabled = false; });
        const item = current();
        if (!busy) {
          if (kind === 'image') stage.innerHTML = `<img class="story-preview" src="${item.url}" alt="${tr('صورة الستوري', 'Story picture')}">`;
          else if (item) stage.innerHTML = `<video class="story-preview" src="${item.url}" autoplay loop muted playsinline aria-label="${tr('فيديو الستوري', 'Story video')}"></video>`;
          else stage.innerHTML = `<img class="story-preview is-waiting" src="${urls[style]}" alt="${tr('شكل الفيديو', 'Video preview')}">`;
        }
        if (kind === 'reel' && !item) {
          share.textContent = busy ? tr('عم يتجهّز الفيديو…', 'Preparing the video…') : tr('جهّز الفيديو', 'Prepare the video');
          share.hidden = false;
          share.disabled = busy;
          save.hidden = true;
        } else {
          const file = new File([item.blob], item.name, { type: item.blob.type });
          share.textContent = tr('شارك', 'Share');
          share.disabled = false;
          share.hidden = !canShareFile(file);
          save.hidden = !canDownload();
          save.href = item.url;
          save.download = item.name;
          save.textContent = kind === 'image' ? tr('نزّل الصورة', 'Download the picture') : tr('نزّل الفيديو', 'Download the video');
          save.className = `btn ${share.hidden ? 'btn-red' : 'btn-soft'}`;
        }
        if (format === 'webm' && kind === 'reel') note.textContent = tr('الفيديو من هالجهاز بيطلع بصيغة webm، وإنستغرام ممكن ما يقبله. الصورة بتنفع بكل مكان.', 'This device makes the video as a WebM file, which Instagram may not accept. The picture works everywhere.');
        else if (format) note.textContent = '';
      };

      const buildReel = async () => {
        const id = STORY_STYLES[style].id;
        busy = true;
        render();
        try {
          const r = await makeReel(state, mode, id, {
            show: (c) => { c.className = 'story-preview'; stage.replaceChildren(c); },
            onProgress: (p) => { share.innerHTML = `${tr('عم يتجهّز الفيديو…', 'Preparing the video…')} <bdi>${Math.round(p * 100)}%</bdi>`; },
          });
          r.url = URL.createObjectURL(r.blob);
          storyUrls.push(r.url);
          reels[id] = r;
        } catch (e) {
          toast(tr('ما زبط الفيديو. جرّب كمان مرة أو شارك الصورة.', 'The video didn\'t work. Try again or share the picture.'));
        } finally {
          busy = false;
          if (stage.isConnected) render();
        }
      };

      styleBtns.forEach((b) => { b.onclick = () => { if (busy) return; style = Number(b.dataset.i); render(); }; });
      kindBtns.forEach((b) => { b.onclick = () => { if (busy || b.disabled) return; kind = b.dataset.kind; render(); }; });
      share.onclick = async () => {
        const item = current();
        if (!item) { buildReel(); return; }
        try {
          await shareFile(new File([item.blob], item.name, { type: item.blob.type }));
        } catch (e) {
          if (e?.name !== 'AbortError' && !/cancel/i.test(String(e?.message))) toast(tr('ما قدرت أفتح المشاركة', 'Couldn\'t open sharing'));
        }
      };
      render();
    });
  } finally {
    btn.disabled = false;
  }
}

async function invite() {
  const d = Math.floor(S.daysFloat(state));
  const text = tr(`أنا تارك الدخان صارلي ${d} ${S.word(d, 'يوم', 'أيام')} مع طفّيها. تعال اتركه معي؟`, `I\'ve been smoke-free for ${d} ${d === 1 ? 'day' : 'days'} with Tafiha. Want to quit with me?`);
  const url = location.href.split('#')[0];
  if (navigator.share) {
    try { await navigator.share({ title: tr('طفّيها', 'Tafiha'), text, url }); } catch (e) { /* cancelled */ }
    return;
  }
  try {
    await navigator.clipboard.writeText(`${text} ${url}`);
    toast(tr('نسخت الدعوة. ابعتها لصاحبك', 'Invitation copied. Send it to a friend'));
  } catch (e) {
    toast(tr('ما قدرت أنسخ الدعوة', 'Couldn\'t copy the invitation'));
  }
}

// ---------------------------------------------------------------- boot
// ---------------------------------------------------------------- pages
function showPage(name) {
  const next = document.querySelector(`.page[data-page="${name}"]`);
  const cur = document.querySelector('.page.is-active');
  document.querySelectorAll('.tab').forEach((t) => {
    const on = t.dataset.tab === name;
    t.classList.toggle('is-active', on);
    if (on) t.setAttribute('aria-current', 'page'); else t.removeAttribute('aria-current');
  });
  stairsPage(name);
  if (next === cur) { window.scrollTo({ top: 0, behavior: RM ? 'auto' : 'smooth' }); return; }
  cur?.classList.remove('is-active');
  next.classList.add('is-active');
  window.scrollTo(0, 0);
  next.querySelectorAll('.card').forEach((c) => {
    const r = c.getBoundingClientRect();
    if (r.top < innerHeight) reveal(c);
  });
}

const syncOptions = () => ({ userId: currentUser?.id, getState: () => state, setState: applyRemote, onStatus: showSync, onGone: () => checkAccount() });

// The account was deleted or stopped (from the admin area, or on another device): its copy on this
// device goes too, the person is signed out, and the start screen says why.
const GONE = 'tafiha.account-gone';
async function accountGone() {
  if (leavingAccount) return;
  leavingAccount = true;
  Sync.stop();
  try {
    if (currentUser) S.selectAccount(currentUser.id);
    S.reset();
    localStorage.removeItem(PENDING);
    localStorage.removeItem(PENDING_SEEN);
    sessionStorage.setItem(GONE, '1');
  } catch { /* storage blocked: signing out still ends it */ }
  if (Notify.native()) await Notify.cancelAll().catch(() => {});
  await Auth.signOut('local').catch(() => { try { localStorage.removeItem('tafiha.auth'); } catch { /* ignore */ } });
  location.reload();
}
// asked when the app opens and whenever it comes back to the front
async function checkAccount() {
  if (!currentUser || !navigator.onLine || leavingAccount) return;
  if (await Auth.verify() === 'gone') accountGone();
}

function accountChoice(title, message, yes, no) {
  return new Promise((resolve) => {
    const dialog = document.createElement('dialog');
    dialog.className = 'account-dialog';
    dialog.setAttribute('aria-labelledby', 'accountDecisionTitle');
    dialog.innerHTML = `<img src="assets/icons/shield.webp" width="72" height="72" alt="">
      <h2 id="accountDecisionTitle">${esc(title)}</h2><p>${esc(message)}</p>
      <div class="sheet-actions"><button class="btn btn-red" data-yes>${esc(yes)}</button><button class="btn btn-soft" data-no>${esc(no)}</button></div>`;
    document.body.appendChild(dialog);
    const finish = (answer) => { dialog.close(); dialog.remove(); resolve(answer); };
    dialog.querySelector('[data-yes]').onclick = () => finish(true);
    dialog.querySelector('[data-no]').onclick = () => finish(false);
    dialog.addEventListener('cancel', (ev) => { ev.preventDefault(); finish(false); });
    dialog.showModal();
  });
}

async function openAccount() {
  if (!currentUser) {
    const result = await Auth.runAuth({ name: state?.name, allowLocal: true });
    if (result?.user) location.reload();
    else if (result === 'home') showPage('home');
    return;
  }
  const details = currentUser.user_metadata || {};
  const iso = details.phone_country || 'JO';
  openSheet(`<div class="account-heading"><span class="account-avatar">${esc((Auth.firstName(currentUser) || tr('ح', 'A')).slice(0, 1))}</span>
    <div><h2>${tr('حسابي', 'My account')}</h2><p class="account-email" dir="ltr">${esc(currentUser.email || '')}</p></div>
    <button class="icon-btn" data-close aria-label="${CLOSE}"><svg class="ico"><use href="#i-close"/></svg></button></div>
    <form class="form account-form" novalidate>
      <label class="field">${tr('اسمك', 'Your name')}<input name="full_name" autocomplete="name" maxlength="40" value="${esc(details.full_name || details.name || state.name)}"></label>
      ${Auth.phoneField('profilePhone', iso, Auth.nationalPart(details.phone, iso))}
      <p class="onb-err" role="alert"></p><button class="btn btn-red" type="submit">${tr('احفظ التعديلات', 'Save changes')}</button>
    </form>
    <div class="account-actions">
      <p class="sync-line" id="syncLine"><span class="sync-dot" data-s="${Sync.getStatus()}"></span><span>${SYNC_LABEL[Sync.getStatus()]}</span></p>
      <button class="btn btn-soft" id="accountPassword">${tr('غيّر كلمة السر', 'Change password')}</button>
      <button class="btn btn-line" id="accountLogout">${tr('سجّل خروج', 'Sign out')}</button>
      <button class="btn btn-line" id="accountLogoutAll">${tr('سجّل خروج من كل الأجهزة', 'Sign out of all devices')}</button>
      <button class="danger" id="accountDelete">${tr('احذف حسابي وبياناتي', 'Delete my account and data')}</button>
      <nav class="legal-links" aria-label="${tr('الصفحات القانونية', 'Legal pages')}"><a href="privacy.html" target="_blank" rel="noopener">${tr('الخصوصية', 'Privacy')}</a><a href="terms.html" target="_blank" rel="noopener">${tr('الشروط', 'Terms')}</a><a href="delete-account.html" target="_blank" rel="noopener">${tr('عن حذف الحساب', 'About account deletion')}</a></nav>
    </div>`, (sheet) => {
    const form = sheet.querySelector('form');
    const err = sheet.querySelector('[role="alert"]');
    Auth.wirePhone(form);
    form.onsubmit = async (ev) => {
      ev.preventDefault();
      const name = form.elements.full_name.value.trim();
      const phone = Auth.readPhone(form);
      if (!name) { err.textContent = tr('اكتب اسمك.', 'Enter your name.'); form.elements.full_name.focus(); return; }
      if (phone === false) { err.textContent = tr('رقم التلفون مش مزبوط.', 'That phone number isn\'t valid.'); form.elements.phone.focus(); return; }
      const btn = form.querySelector('[type="submit"]');
      btn.disabled = true;
      err.textContent = '';
      try {
        currentUser = await Auth.updateProfile({ full_name: name, phone: phone?.e164 || '', phone_country: phone?.iso || iso });
        state.name = name.split(/\s+/)[0];
        persist();
        renderHeader();
        toast(tr('انحفظت معلومات حسابك', 'Your account details are saved'));
      } catch (e) { err.textContent = Auth.authError(e); }
      btn.disabled = false;
    };
    // a code to the account's email, then the new password (same screens as "forgot password")
    $('#accountPassword', sheet).onclick = async (ev) => {
      const btn = ev.currentTarget;
      btn.disabled = true;
      const result = await Auth.runAuth({ mode: 'password', email: currentUser.email });
      if (result?.user) { currentUser = result.user; toast(tr('تغيّرت كلمة السر', 'Your password has been changed')); }
      if (result === 'home') { closeSheet(); showPage('home'); return; }
      btn.disabled = false;
      btn.focus({ preventScroll: true });
    };
    const leave = async (btn, scope) => {
      btn.disabled = true;
      leavingAccount = true;
      try {
        const saved = await Sync.flush();
        if (!saved && !await accountChoice(tr('في تعديلات لسه ما تزامنت', 'Some changes haven\'t synced yet'), tr('بتضل نسخة محفوظة على هالجهاز، وبتتزامن لما ترجع تسجّل دخول بنفس الحساب.', 'A copy stays saved on this device and syncs when you sign back in with the same account.'), tr('سجّل خروج', 'Sign out'), tr('خلّيني هون', 'Stay signed in'))) return;
        Sync.stop();
        await Auth.signOut(scope);
        // A synced journey can be restored after login; do not leave health data
        // behind on a shared device. Unsynced copies are kept only after consent.
        if (saved) { S.reset(); Sync.forget(); }
        location.reload();
      } catch (e) { err.textContent = Auth.authError(e); await Sync.initSync(syncOptions()); }
      finally { leavingAccount = false; btn.disabled = false; }
    };
    $('#accountLogout', sheet).onclick = (ev) => leave(ev.currentTarget, 'local');
    $('#accountLogoutAll', sheet).onclick = async (ev) => {
      const btn = ev.currentTarget;
      if (!await accountChoice(tr('تطلع من كل الأجهزة؟', 'Sign out of all devices?'), tr('كل جهاز مسجّل بحسابك رح يطلع منه، وهالجهاز كمان. استعملها إذا ضاع جوالك أو شكّيت إنه حدا تاني دخل على حسابك.', 'Every device signed in to your account will be signed out, this one too. Use it if you lose your phone or suspect someone else got into your account.'), tr('اطلع من كل الأجهزة', 'Sign out everywhere'), CANCEL)) return;
      leave(btn, 'global');
    };
    $('#accountDelete', sheet).onclick = async (ev) => {
      const btn = ev.currentTarget;
      if (!await accountChoice(tr('تحذف حسابك نهائياً؟', 'Delete your account permanently?'), tr('رح ينحذف حسابك وخطتك وسجلاتك المحفوظة فيه. ما بنقدر نرجعهم بعد الحذف.', 'Your account, your plan and the records saved in it will be deleted. We can\'t bring them back afterwards.'), tr('احذف حسابي نهائياً', 'Delete my account permanently'), tr('احتفظ بحسابي', 'Keep my account'))) return;
      btn.disabled = true;
      leavingAccount = true;
      Sync.stop();
      try {
        await Auth.deleteAccount();
        S.reset();
        Sync.forget();
        location.reload();
      } catch (e) { err.textContent = Auth.authError(e); await Sync.initSync(syncOptions()); }
      finally { leavingAccount = false; btn.disabled = false; }
    };
  });
}

// The interview answers wait here while the person makes an account, so they
// survive the trip to Google and back, or closing the app on the sign-up screen.
const PENDING = 'tafiha.pending';
const PENDING_SEEN = 'tafiha.pending-seen';
function loadPending() {
  try {
    const a = JSON.parse(localStorage.getItem(PENDING) || 'null');
    return a ? assertAssessment(a) : null;
  } catch { clearPending(); return null; }
}
function savePending(a) { try { localStorage.setItem(PENDING, JSON.stringify(a)); } catch { /* the copy in memory still works */ } }
function clearPending() { try { localStorage.removeItem(PENDING); } catch { /* ignore */ } }

// First visit: one welcome screen, the interview, then an account; the report opens once the
// account is made (boot → the waiting answers → openReport). «عندي حساب» goes straight to signing in.
// Answers already given wait on the device on the way (Google and back, closing the app).
// gone: the account was just deleted or stopped: straight to the account screen, which says so
async function welcome(error, gone = false) {
  let answers = loadPending();
  let mode = answers ? 'gate' : gone ? 'login' : null;
  let intro = !answers && !error && !gone;
  for (;;) {
    if (intro) {
      intro = false;
      mode = await Onboarding.run({ one: true }) === 'login' ? 'login' : answers ? 'gate' : null;
    }
    if (!answers && mode !== 'login') {
      Track.count('start');
      let r = await runAssessment({}, { onLogin: true, onHome: true, mentor: mentorEnabled() });
      // the spoken interview with the virtual guide; closing it goes back to the written one
      while (r.__mentor) {
        const spoken = await runMentorInterview({ name: r.name });
        r = spoken.__back ? await runAssessment({ name: spoken.partial?.name || r.name }, { onLogin: true, onHome: true, mentor: true }) : spoken;
      }
      if (r.__home) { intro = true; continue; }
      if (r.__login) mode = 'login';
      else { answers = r; savePending(answers); mode = 'gate'; Track.count('done'); }
    }
    const result = await Auth.runAuth({ mode, name: answers?.name, error, onRedirect: () => answers && savePending(answers) });
    error = '';
    if (result?.user) return result.user;
    if (result === 'home') { intro = true; continue; }
    mode = answers ? 'gate' : null; // left the sign-in screen: back to the interview, or to the gate
  }
}

async function boot() {
  Track.countVisit();
  // Never run inside someone else's page: a framing site could trick people into
  // clicking (clickjacking). GitHub Pages can't send a frame-ancestors header.
  if (window.top !== window.self) {
    document.getElementById('bootStatus').innerHTML = `<p>${tr('طفّيها بيشتغل بصفحته بس.', 'Tafiha only works on its own page.')}</p><a class="btn btn-red" href="https://tafiha.com/" target="_top" rel="noopener">${tr('افتح طفّيها', 'Open Tafiha')}</a>`;
    return;
  }
  // the phone app has its files on the phone already; only the website needs the offline cache
  if ('serviceWorker' in navigator && location.protocol !== 'file:' && !Notify.native()) {
    navigator.serviceWorker.register('sw.js').catch(() => {});
  }
  wireBackButton();
  const guest = S.loadGuest();
  const query = new URL(location.href);
  const recovery = query.searchParams.get('r') === 'reset' || location.hash.includes('type=recovery');
  const callbackError = query.searchParams.has('error') || /error=/.test(location.hash);
  if (Auth.configured()) {
    await Auth.onAuthChange((event, session) => {
      if ((!booted && !accountBound) || leavingAccount) return;
      if ((session?.user?.id || null) !== (currentUser?.id || null)) {
        document.body.classList.add('booting');
        Sync.stop();
        location.reload();
      } else if (session?.user) currentUser = session.user;
    });
    const session = await Auth.session();
    currentUser = session?.user || null;
    for (const param of ['r', 'code', 'error', 'error_description', 'error_code']) query.searchParams.delete(param);
    if (location.hash.includes('access_token') || location.hash.includes('error=')) query.hash = '';
    history.replaceState(null, '', query.pathname + query.search + query.hash);
    if (recovery && currentUser) {
      const result = await Auth.runAuth({ mode: 'recovery' });
      currentUser = result.user;
    }
    if (!currentUser) {
      let gone = false;
      try { gone = sessionStorage.getItem(GONE) === '1'; sessionStorage.removeItem(GONE); } catch { /* no message */ }
      const linkError = gone ? tr('حسابك انحذف أو انوقف، وانمسحت بياناته من هالجهاز. إذا بدك تكمّل، اعمل حساب جديد.', 'Your account was deleted or suspended, and its data was cleared from this device. To carry on, create a new account.')
        : callbackError || recovery ? tr('الرابط ما اشتغل أو خلص وقته. سجّل دخول أو اطلب رسالة جديدة.', 'The link didn\'t work or has expired. Sign in, or ask for a new message.') : '';
      if (guest) {
        // a journey on this device from before accounts goes into the account;
        // without internet it keeps working here until the next open
        const result = await Auth.runAuth({ mode: 'required', name: guest.name, allowLocal: !navigator.onLine, error: linkError });
        currentUser = result?.user || null;
      } else {
        currentUser = await welcome(linkError, gone);
      }
    }
  }
  S.selectAccount(currentUser?.id);
  accountBound = true;
  state = S.load();
  let synced = await Sync.initSync(syncOptions());
  // An unavailable server is not an empty account. Never overwrite an unseen journey.
  while (currentUser && !state && !synced) {
    const retry = await accountChoice(tr('ما قدرنا نجيب رحلتك', 'We couldn\'t load your journey'), tr('تأكد من النت، وبنرجع نحاول نجيب البيانات المحفوظة بحسابك.', 'Check your internet connection and we\'ll try again to load the data saved in your account.'), TRY_AGAIN, tr('سجّل خروج', 'Sign out'));
    if (!retry) { await Auth.signOut(); location.reload(); return; }
    synced = await Sync.initSync(syncOptions());
  }
  if (currentUser && guest && !S.guestDismissed()) {
    const useGuest = await accountChoice(tr('تضيف رحلتك الموجودة؟', 'Add your existing journey?'), tr(`في رحلة محفوظة على هالجهاز باسم ${guest.name || 'بدون اسم'}. بتحب تضيفها لحساب ${currentUser.email || Auth.firstName(currentUser)}؟`, `There\'s a journey saved on this device under the name ${guest.name || '(no name)'}. Would you like to add it to the ${currentUser.email || Auth.firstName(currentUser)} account?`), tr('أضف رحلتي للحساب', 'Add my journey to the account'), tr('كمّل ببيانات الحساب', 'Continue with the account\'s data'));
    if (useGuest) {
      state = merge(state, guest);
      if (!S.save(state)) throw new Error('local-storage');
      await Sync.importLegacy(Sync.getLegacyKey());
      persist();
      if (S.retireGuest()) Sync.retireLegacyLink();
    } else S.dismissGuest();
  }
  const answers = currentUser && loadPending();
  if (answers) {
    // the interview from before signing up: now the plan is made and the report shown
    if (!answers.name) answers.name = Auth.firstName(currentUser);
    state = S.createFromAssessment(answers, buildReport(answers).tx, state);
    persist();
    clearPending();
    document.body.classList.remove('booting');
    // already seen before signing up: straight to the journey
    let seen = false;
    try { seen = localStorage.getItem(PENDING_SEEN) === '1'; localStorage.removeItem(PENDING_SEEN); } catch { /* show it */ }
    if (!seen) await openReport(answers, { first: true });
  } else if (!state) await intake(null);
  document.body.classList.remove('booting');
  start();
  booted = true;
  checkAccount();
  document.addEventListener('visibilitychange', () => { if (!document.hidden) checkAccount(); });
}

function start() {
  ['d', 'h', 'm', 's'].forEach((k) => {
    clockEls[k] = { num: $(`.num[data-k="${k}"]`), lbl: $(`.lbl[data-l="${k}"]`) };
  });
  // the server writes the reminder emails in the language the app is used in (Arabic when missing)
  if (state && (state.lang || 'ar') !== LANG) { state.lang = LANG; persist(); }
  // and the sign-in code emails (Supabase templates read the account's metadata)
  if (currentUser && navigator.onLine && (currentUser.user_metadata?.lang || 'ar') !== LANG) {
    Auth.updateProfile({ lang: LANG }).then((u) => { if (u) currentUser = u; }).catch(() => { /* next open */ });
  }
  initStairs({ getState: () => state, onBack: tickClock, openStations });
  renderAll();

  // days number counts up once on load
  const d = Math.floor(S.daysFloat(state));
  if (!RM && d > 0 && !climbAhead()) {
    daysAnimating = true;
    clockEls.d.num.textContent = '0';
    setTimeout(() => {
      animateNum(clockEls.d.num, 0, d, 0, 1500);
      setTimeout(() => { daysAnimating = false; }, 1600);
    }, 350);
  }

  document.querySelectorAll('.card').forEach((c) => revealer.observe(c));
  // anything already on screen shows right away, even if the observer is slow to fire
  requestAnimationFrame(() => {
    document.querySelectorAll('.card').forEach((c) => {
      const r = c.getBoundingClientRect();
      if (r.top < innerHeight && r.bottom > 0) reveal(c);
    });
  });

  let lastMinute = Math.floor(Date.now() / 60000);
  let wasPrep = isPrep();
  setInterval(() => {
    tickClock();
    renderStats();
    const m = Math.floor(Date.now() / 60000);
    const prep = isPrep();
    if (m !== lastMinute || prep !== wasPrep) {
      lastMinute = m;
      wasPrep = prep;
      renderAll();
    }
  }, 1000);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) return;
    renderAll();
    Content.refresh().then((changed) => { if (changed) renderAll(); });
  });
  Content.refresh().then((changed) => { if (changed) renderAll(); });

  initCraving({
    getState: () => state,
    persist,
    onChange: () => { renderStats(); renderCravings(); },
    logGum: () => logGum(null),
    logPatch: () => logPatch(),
    openSlip,
    toast,
    rest: restStairs,
    breathe,
  });
  $('#cravingBtn').onclick = (ev) => openCraving(ev.currentTarget);
  // the logo: the home page from anywhere in the app
  for (const logo of document.querySelectorAll('#homeLogo, .side-brand')) logo.onclick = (ev) => { ev.preventDefault(); showPage('home'); };
  startReminders();
  document.querySelectorAll('.tab').forEach((t) => { t.onclick = () => showPage(t.dataset.tab); });
  $('#planPdfBtn').onclick = async () => {
    if (!state.assessment) { intake(state); return; }
    const b = $('#planPdfBtn');
    if (b.disabled) return;
    b.disabled = true;
    const label = b.innerHTML;
    b.textContent = tr('عم جهّز الملف…', 'Preparing the file…');
    try { await downloadPDF(state.assessment); toast(tr('نزل ملف التقرير', 'The report file has downloaded')); } catch (e) { toast(NET_FAIL); }
    b.disabled = false;
    b.innerHTML = label;
  };
  $('#gumBtn').onclick = (ev) => logGum(ev.currentTarget);
  $('#todaySettings').onclick = () => openNrt();
  $('#savingsDate').onclick = openSettings;
  $('#homeGumLog').onclick = (ev) => logGum(ev.currentTarget);
  $('#homePatchLog').onclick = logPatch;
  $('#homeGumHow').onclick = () => openReplacementHelp('gum');
  $('#homePatchHow').onclick = () => openReplacementHelp('patch');
  $('#homeGumPack').onclick = () => openBox('gum');
  $('#homePatchPack').onclick = () => openBox('patch');
  $('#gumPackBtn').onclick = () => openBox('gum');
  $('#patchBtn').onclick = logPatch;
  $('#cutBtn').onclick = logCut;
  $('#reviewPlanBtn').onclick = () => intake(state);
  $('#patchPackBtn').onclick = () => openBox('patch');
  // newer cards: skip quietly if this page is from before them (an update still arriving)
  if ($('#clinicsBtn')) $('#clinicsBtn').onclick = openClinics;
  if ($('#guideBtn')) $('#guideBtn').onclick = () => openGuide();
  if ($('#clinicNotesBtn')) $('#clinicNotesBtn').onclick = () => openClinicNotes();
  initSparks();
  $('#planBtn').onclick = () => (state.assessment ? openReport(state.assessment) : intake(state));
  $('#checkinActions')?.addEventListener('click', (ev) => {
    const b = ev.target.closest('[data-ck]');
    if (!b) return;
    if (b.dataset.ck === 'smoked') { openSlip(); return; }
    S.checkIn(state);
    persist();
    renderCheckin();
    renderStairs();
    toast(tr('انسجل يومك.', 'Your day is logged.'), UNDO, () => { S.undoCheckIn(state); persist(); renderCheckin(); renderStairs(); });
  });
  $('#prepToday')?.addEventListener('click', (ev) => {
    const b = ev.target.closest('[data-prep]');
    if (!b) return;
    state.prep = state.prep || {};
    state.prep[b.dataset.prep] = true;
    persist();
    renderPrep();
    toast(tr('برافو، خطوة لقدّام.', 'Well done, a step forward.'));
  });
  $('#prepList').addEventListener('click', (ev) => {
    const b = ev.target.closest('[data-prep]');
    if (!b) return;
    state.prep = state.prep || {};
    state.prep[b.dataset.prep] = !state.prep[b.dataset.prep];
    persist();
    renderPrep();
  });
  $('#openSettings').onclick = openSettings;
  $('#depositAdd').onclick = openDeposit;
  $('#depositHistory').onclick = openDepositHistory;
  $('#openAccount').onclick = openAccount;
  $('#slipBtn').onclick = openSlip;
  $('#next').onclick = () => showPage('body');
  $('#albumAll').onclick = openStations;
  $('#albumBody').onclick = visitStation;
  $('#shareBtn').onclick = openShare;
  $('#inviteBtn').onclick = invite;
  $('#backdrop').onclick = closeSheet;
  document.addEventListener('keydown', (ev) => { if (ev.key === 'Escape') closeSheet(); });

}

boot().catch((e) => {
  console.error('boot failed', e);
  Sync.stop();
  const status = document.getElementById('bootStatus');
  status.innerHTML = `<p>${tr('ما قدرنا نفتح رحلتك. بياناتك المحفوظة لسه موجودة.', 'We couldn\'t open your journey. Your saved data is still there.')}</p><button class="btn btn-red" id="bootRetry">${TRY_AGAIN}</button>`;
  document.getElementById('bootRetry').onclick = () => location.reload();
});

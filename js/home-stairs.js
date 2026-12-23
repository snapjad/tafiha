// طفّيها — the top of the home page: the stairs, the step the person is on, and the line that walks along them.
// The scene itself is js/stairs.js (React and Three.js, built from stairs/). It is fetched after the page is up;
// until then, and on phones that cannot draw it, a picture of the same place stands in for it.
import * as S from './store.js';
import * as R from './stations.js';
import { tr, EN, LOCALE, plural } from './i18n.js';

const $ = (sel) => document.querySelector(sel);
const BASE = new URL('assets/stairs/', document.baseURI).href;
const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
const WIDE = matchMedia('(min-width: 1000px)');
const FLAT = 3;          // drawing level: 0 best, 1 and 2 lighter, 3 the picture
const QUIET = 3;         // days since the last visit that are walked without telling the journey again
const RETRY = 14 * S.DAY; // a phone that could not keep up gets another chance after two weeks

let ctx = null;
let el, gap, card, picture;
let api = null;          // the running scene
let level = 0;
let loading = false;
let shown = 0;           // the step on screen
let climbing = false;    // the opening walk is on
let quiet = false;       // a day or two up since the last visit: they walk, and the card stays on today
let resting = false;     // sitting down, in the craving screen
let page = 'home', inView = true, held = false;
let restTimer = 0;

const mine = () => R.stepOf(ctx.getState());
const prep = () => ctx.getState().quitAt > Date.now();
const away = () => !climbing && shown !== mine();
/** the number and the words are about another step right now, so the clock must leave them alone */
export const stairsBusy = () => !!ctx && (climbing || away());

// ---------------------------------------------------------------- words
const daysTxt = (n) => (EN ? plural(n, 'day') : n === 1 ? 'يوم' : n === 2 ? 'يومين' : `${n} ${S.word(n, 'يوم', 'أيام')}`);
const stepsTxt = (n) => (EN ? plural(n, 'step') : n === 1 ? 'درجة' : n === 2 ? 'درجتين' : `${n} ${S.word(n, 'درجة', 'درجات')}`);
const left = (n, st) => tr(`باقي ${stepsTxt(n)} ${st.to}`, `${stepsTxt(n)} ${st.to}`);

/** kicker, heading, text and the line about when, for whatever step is on screen */
function words() {
  const me = mine(), at = R.stationAt(shown), next = R.nextFrom(shown), land = R.landOf(shown), first = R.STATIONS[0];
  if (climbing) return [tr('رحلتك لهلأ', 'Your journey so far'), land.country, land.name];
  if (shown !== me) {
    const far = Math.abs(shown - me), date = new Date(ctx.getState().quitAt + shown * S.DAY).toLocaleDateString(LOCALE, { day: 'numeric', month: 'long' });
    const when = shown < me ? tr(`طلعتها قبل ${daysTxt(far)}`, `You climbed it ${daysTxt(far)} ago`) : tr(`بتوصلها بعد ${daysTxt(far)}، ${date}`, `You get there in ${daysTxt(far)}, on ${date}`);
    if (at) return [`${at.country} · ${at.town}`, at.name, at.text, prep() ? date : when];
    if (!shown) return [land.country, tr('أول الدرج', 'The foot of the stairs'), left(first.day, first), prep() ? date : when];
    return [land.country, tr(`الدرجة ${shown}`, `Step ${shown}`), left(next.day - shown, next), prep() ? date : when];
  }
  if (prep()) return [tr('درجك بيبلّش من الأردن', 'Your stairs start in Jordan'), tr('أول محطة: الخزنة', 'First stop: the Treasury'), tr('أول يوم بدون دخان بيطلّعك أول درجة.', 'Your first smoke-free day takes you up the first step.')];
  if (me === R.LAST) return [`${at.country} · ${at.town}`, tr('وصلت آخر الدرج', 'You’ve reached the top'), tr('22 بلد وراك، وعدّادك مكمّل.', '22 countries behind you, and your counter keeps going.')];
  if (at) return [`${at.country} · ${at.town}`, tr(`وصلت! ${at.name}`, `You made it! ${at.name}`), at.text];
  const today = !me ? tr('كمّل أول 24 ساعة، وبتطلع أول درجة.', 'Finish your first 24 hours and you climb the first step.')
    : R.cleanToday(ctx.getState()) ? tr('درجة اليوم تلوّنت.', 'Today’s step is painted.') : tr('سجّل يومك، ولوّن درجتك.', 'Log your day and paint your step.');
  return [land.here, left(next.day - me, next), today];
}

function say() {
  const [kicker, name, text, when] = words(), away_ = away(), put = (sel, t) => { const n = $(sel); if (n.textContent !== (t || '')) n.textContent = t || ''; n.hidden = !t; };
  put('#stepKicker', kicker); put('#stepName', name); put('#stepText', text); put('#stepWhen', when);
  card.toggleAttribute('data-away', away_);
  card.toggleAttribute('data-climbing', climbing);
  if (climbing || away_) {
    put('.num[data-k="d"]', String(shown));
    put('.lbl[data-l="d"]', tr(S.word(shown, 'يوم', 'أيام'), shown === 1 ? 'day' : 'days'));
    put('#heroEyebrow', shown > mine() ? tr('الدرجة الجاية', 'A step ahead') : tr('من رحلتك', 'On your way'));
  }
  const me = mine(), rail = $('#stepRail'), before = R.STATIONS.findLast((s) => s.day < shown), after = R.nextFrom(shown);
  rail.style.setProperty('--at', R.toRail(shown)); rail.style.setProperty('--me', R.toRail(me));
  rail.querySelectorAll('.rail-stop').forEach((n, i) => n.toggleAttribute('data-past', R.STATIONS[i].day <= me));
  const range = $('#stepRange'); if (document.activeElement !== range || climbing) range.value = Math.round(R.toRail(shown) * 1000);
  range.setAttribute('aria-valuetext', name);
  const prev = $('#stepPrev'), next = $('#stepNext');
  prev.disabled = !before && shown === 0; next.disabled = !after;
  prev.setAttribute('aria-label', before ? tr(`المحطة اللي قبل: ${before.country}`, `Previous station: ${before.country}`) : tr('أول الدرج', 'The foot of the stairs'));
  next.setAttribute('aria-label', after ? tr(`المحطة الجاية: ${after.country}`, `Next station: ${after.country}`) : tr('آخر محطة', 'The last station'));
  $('#stationsDone').textContent = tr(`${R.reached(me).length} من ${R.STATIONS.length}`, `${R.reached(me).length} of ${R.STATIONS.length}`);
  const pic = $('#stationsPic'), ps = `${BASE}stations/${(R.nextFrom(me) || R.STATIONS.at(-1)).id}.webp`; if (pic.src !== ps) { pic.src = ps; pic.hidden = false; }
  const src = `${BASE}flat/${R.landOf(shown).id}.webp`; if ((!api || level === FLAT) && picture.src !== src) { picture.src = src; picture.hidden = false; }
}

// ---------------------------------------------------------------- the scene
const SHIFT = { none: [0, 0], panel: [EN ? -0.17 : 0.17, 0.02], rest: [0, 0.18], restWide: [EN ? -0.18 : 0.18, 0.06] };
const shift = () => (resting ? (WIDE.matches ? SHIFT.restWide : SHIFT.rest) : WIDE.matches ? SHIFT.panel : SHIFT.none);
let bare = [];
function options() {
  const s = ctx.getState(), b = R.bareSteps(s);
  if (b.join() !== bare.join()) bare = b; // the same list while nothing changed, so the steps are not painted again
  const n = R.daysOf(s);
  return { days: mine(), badge: prep() || !n ? '' : String(n), clean: R.cleanToday(s), bare, sky: resting ? 'dusk' : 'day', shift: shift(), level };
}

const remember = () => { try { localStorage.setItem('tafiha.stairs', JSON.stringify({ level, at: Date.now() })); } catch { /* it is measured again next time */ } };
function rememberedLevel() {
  try { const m = JSON.parse(localStorage.getItem('tafiha.stairs')); if (m && Date.now() - m.at < RETRY && m.level >= 0 && m.level <= FLAT) return m.level; } catch { /* none */ }
  return (navigator.deviceMemory || 4) <= 2 ? 2 : 0;
}
function canDraw() {
  if (navigator.connection?.saveData || (navigator.deviceMemory || 4) <= 1) return false;
  try { const g = document.createElement('canvas').getContext('webgl2'); g?.getExtension('WEBGL_lose_context')?.loseContext(); return !!g; } catch { return false; }
}

/** where the last visit ended, so that a new day is one more step up and the first visit is the whole climb */
function lastSeen() {
  const q = ctx.getState().quitAt;
  try { const m = JSON.parse(localStorage.getItem('tafiha.step')); if (m && Math.abs(m.q - q) < S.DAY) return Math.min(m.s, mine()); } catch { /* first visit */ }
  return 0;
}
/** the opening is about to tell the whole climb, so the number should not count up by itself as well */
export const climbAhead = () => level !== FLAT && !RM && mine() - lastSeen() > QUIET;
function seen() { try { localStorage.setItem('tafiha.step', JSON.stringify({ q: ctx.getState().quitAt, s: mine() })); } catch { /* it climbs again next time */ } }

function toPicture() {
  level = FLAT; climbing = quiet = false; shown = mine();
  api?.destroy(); api = null;
  el.classList.remove('is-live');
  say(); ctx.onBack();
}

async function load() {
  if (loading || api || level === FLAT) return;
  loading = true;
  try {
    const word = R.STATIONS[0];
    const [m] = await Promise.all([import('./stairs.js'), document.fonts.load('800 40px Alexandria', word.country), document.fonts.load('500 40px "Readex Pro"', word.name), document.fonts.load('800 40px "Big Shoulders Display"', '40')]);
    const me = mine(), from = RM ? me : lastSeen(), far = me - from;
    climbing = far > QUIET; quiet = far > 0 && !climbing; if (climbing) shown = from;
    api = m.mountStairs($('#street3d'), { stations: R.STATIONS, still: RM, rtl: !EN, base: BASE, from, seconds: Math.min(7.5, 1.3 + 0.95 * Math.sqrt(far)), ...options() }, {
      onStep(step) { if (quiet) return; if (climbing || away() || !api || Math.round(api.at()) !== mine()) { shown = step; say(); if (!stairsBusy()) ctx.onBack(); } },
      onArrive() { climbing = quiet = false; shown = mine(); say(); ctx.onBack(); },
      onReady() { el.classList.add('is-live'); },
      onLevel(n) { level = n; remember(); api?.set({ level }); },
      onWeak() { level = FLAT; remember(); setTimeout(toPicture); },
    });
    seen(); say(); running();
  } catch (e) { console.warn('stairs: showing the picture', e); toPicture(); }
}
const running = () => api?.run(resting || (page === 'home' && inView && !held));

/** walk to a step; without the scene the words and the picture simply change */
export function goToStep(step) {
  const to = Math.max(0, Math.min(R.LAST, Math.round(step)));
  climbing = quiet = false;
  if (api) api.go(to);
  if (!api || RM) shown = to;
  say(); if (!stairsBusy()) ctx.onBack();
}

export function renderStairs() {
  if (!ctx) return;
  const was = shown, home = !away();
  if (!climbing && !api) shown = home || was > R.LAST ? mine() : was;
  api?.set(options());
  document.documentElement.style.setProperty('--craft', `url("${BASE}craft/${R.landOf(mine()).craft}.webp")`);
  say();
}
let lastMine = 0;
/** called every minute or so: a new day moves the person up without a reload */
export function newDay() { const m = mine(); if (m !== lastMine) { if (shown === lastMine) shown = m; lastMine = m; if (api) seen(); } }

export function stairsPage(name) {
  page = name; el.hidden = name !== 'home' && !resting; document.body.dataset.page = name;
  document.querySelector('meta[name="theme-color"]').content = name === 'home' ? '#f6d9a6' : '#f3f3f4';
  running();
}
export function holdStairs(on) { held = on; running(); }

/** the craving screen: they sit down on their step and breathe. Says whether there is a scene to see behind it. */
export function restStairs(on) {
  if (!api) return false;
  clearTimeout(restTimer);
  if (on) {
    climbing = false; api.go(mine()); shown = mine(); resting = true;
    el.hidden = false; el.classList.add('is-rest'); el.dataset.sky = 'dusk';
    api.set(options()); api.sit(true); running();
  } else if (resting) restTimer = setTimeout(() => {
    resting = false; el.classList.remove('is-rest'); el.dataset.sky = 'day'; el.hidden = page !== 'home';
    api?.sit(false); api?.set(options()); say(); ctx.onBack(); running();
  }, 700); // the craving screen has covered it again by then
  return true;
}
export const breathe = (air) => api?.breathe(air);

// ---------------------------------------------------------------- hands
function wire() {
  let drag = null;
  gap.addEventListener('pointerdown', (e) => {
    if (e.target.closest('.announce')) return;
    if (climbing) { goToStep(mine()); return; }
    drag = { x: e.clientX, from: api ? api.at() : shown, on: false };
  });
  gap.addEventListener('pointermove', (e) => {
    if (!drag) return;
    const d = (e.clientX - drag.x) * (EN ? -1 : 1);
    if (!drag.on && Math.abs(d) < 8) return;
    if (!drag.on) { drag.on = true; gap.setPointerCapture(e.pointerId); }
    goToStep(drag.from + d / 13);
  });
  for (const end of ['pointerup', 'pointercancel']) gap.addEventListener(end, () => { drag = null; });

  const rail = $('#stepRail'), range = $('#stepRange');
  range.insertAdjacentHTML('beforebegin', R.STATIONS.map((s) => `<i class="rail-stop" style="--x:${R.toRail(s.day).toFixed(4)}"></i>`).join('') + '<i class="rail-me"></i><i class="rail-hand"></i>');
  range.addEventListener('input', () => { const u = range.value / 1000, near = R.STATIONS.find((s) => Math.abs(R.toRail(s.day) - u) < 0.012); goToStep(near ? near.day : R.fromRail(u)); });
  range.addEventListener('keydown', (e) => {
    const on = EN ? 'ArrowRight' : 'ArrowLeft', back = EN ? 'ArrowLeft' : 'ArrowRight', d = { ArrowUp: 1, [on]: 1, ArrowDown: -1, [back]: -1, PageUp: 10, PageDown: -10 }[e.key];
    if (d) { e.preventDefault(); goToStep((api ? Math.round(api.at()) : shown) + d); }
  });
  rail.addEventListener('pointerdown', () => { if (climbing) goToStep(mine()); });
  $('#stepPrev').onclick = () => goToStep(R.STATIONS.findLast((s) => s.day < shown)?.day ?? 0);
  $('#stepNext').onclick = () => { const s = R.nextFrom(shown); if (s) goToStep(s.day); };
  $('#stepBack').onclick = () => { goToStep(mine()); };
  $('#stationsAll').onclick = () => ctx.openStations();
}

export function initStairs(c) {
  ctx = c;
  el = $('#stairs'); gap = $('#stairsGap'); card = $('#stepCard'); picture = $('#stairsPicture');
  shown = lastMine = mine();
  level = canDraw() ? rememberedLevel() : FLAT;
  picture.onload = () => picture.classList.add('is-in');
  wire();
  stairsPage('home'); renderStairs();
  new IntersectionObserver(([e]) => { inView = e.isIntersecting; running(); }).observe(gap);
  WIDE.addEventListener('change', () => api?.set(options()));
  // the page first, then the scene
  setTimeout(load, 250);
}

// ---------------------------------------------------------------- the album in «إنجازاتي»
const tile = (s, me) => `<button type="button" class="stn" data-step="${s.day}"${s.day <= me ? ' data-past' : ''}${s === R.nextFrom(me) ? ' data-next' : ''}><img src="${BASE}stations/${s.id}.webp" alt="" width="200" height="200" loading="lazy"><b>${s.country}</b><span>${s.name}</span><small>${s.day <= me ? tr(`اليوم ${s.day}`, `Day ${s.day}`) : tr(`بعد ${daysTxt(s.day - me)}`, `in ${daysTxt(s.day - me)}`)}</small></button>`;
export function albumHtml(all = false) {
  const me = mine(), done = R.reached(me).length, from = all ? 0 : Math.max(0, Math.min(R.STATIONS.length - 6, done - 3));
  return `<div class="stns">${R.STATIONS.slice(from, all ? undefined : from + 6).map((s) => tile(s, me)).join('')}</div>`;
}
export const albumDone = () => tr(`${R.reached(mine()).length} من ${R.STATIONS.length}`, `${R.reached(mine()).length} of ${R.STATIONS.length}`);

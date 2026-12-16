// طفّيها — «شارك يومك»: story cards (1080×1920) in three styles, as a still image or a 10-second reel.
// Every style is one draw(t) function: the reel plays t from 0 to 10 seconds and the still
// image is its last frame, so the two always match.
import * as S from './store.js';
import { tr, EN } from './i18n.js';

const W = 1080;
const H = 1920;
const PAD = 96;
export const REEL_SECONDS = 10;

const C = {
  ink: '#1b1716', ink2: '#2a2321',
  ember: '#e1261c', deep: '#a8150f', hot: '#ff6a2b',
  filter: '#e5a548', soft: '#fbebd0', paper: '#ffffff', bg: '#f3f3f4', smoke: '#726c69', line: '#e2ddd8',
};

export const STYLES = [
  { id: 'ember', name: tr('جمرة', 'Ember') },
  { id: 'receipt', name: tr('فاتورة', 'Receipt') },
  { id: 'stats', name: tr('أرقام', 'Numbers') },
];

// ---------------------------------------------------------------- helpers
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const easeOut = (x) => 1 - (1 - x) ** 3;
const easeBack = (x) => { const c = 1.7; return 1 + (c + 1) * (x - 1) ** 3 + c * (x - 1) ** 2; };
// progress of a step that runs from `a` to `b` seconds
const step = (t, a, b, ease = easeOut) => ease(clamp((t - a) / (b - a)));
const rand = (i) => { const x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };

const NUM = '"Big Shoulders Display", "Readex Pro", sans-serif';
const DISPLAY = '"Alexandria", "Readex Pro", sans-serif';
const BODY = '"Readex Pro", sans-serif';

function loadImg(src) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = src;
  });
}

function text(g, str, x, y, { font, color, align = 'right', dir = 'rtl', alpha = 1 }) {
  if (alpha <= 0) return;
  // English cards are the Arabic layout in a mirror: what sat on the right moves to the left
  if (EN && align !== 'center') { x = W - x; align = align === 'right' ? 'left' : 'right'; }
  if (EN) dir = 'ltr';
  g.save();
  g.globalAlpha *= alpha;
  g.font = font;
  g.fillStyle = color;
  g.direction = dir;
  g.textAlign = align;
  g.fillText(str, x, y);
  g.restore();
}

// shrink the font until the line fits
function fit(g, str, max, weight, size, family) {
  let s = size;
  g.font = `${weight} ${s}px ${family}`;
  while (s > 20 && g.measureText(str).width > max) { s -= 2; g.font = `${weight} ${s}px ${family}`; }
  return `${weight} ${s}px ${family}`;
}

function rrect(g, x, y, w, h, r) {
  g.beginPath();
  if (g.roundRect) g.roundRect(x, y, w, h, r);
  else g.rect(x, y, w, h);
}

// packs read better with one decimal while they're few (0.6 باكيت, not 0)
const fmtPacks = (v) => (v < 10 ? (Math.floor(v * 10) / 10).toLocaleString('en-US') : S.fmtInt(v));

// ---------------------------------------------------------------- the numbers on the card
export function facts(s, mode, now = Date.now()) {
  const days = S.daysFloat(s, now);
  const habit = S.primaryHabit(s);
  const av = S.avoided(s, now);
  const elapsed = days * S.DAY;
  return {
    d: Math.floor(days),
    hours: Math.floor(elapsed / 3600000),
    minutes: Math.floor(elapsed / 60000),
    free: mode === 'vape' ? tr('بدون فيب', 'Vape-free') : habit === 'argileh' ? tr('بدون أرجيلة', 'Shisha-free') : tr('بدون دخان', 'Smoke-free'),
    money: Math.max(0, S.savings(s, now).earnedCents / 100),
    units: av.units, unitLabel: av.unitLabel,
    packs: av.packs, packLabel: av.packLabel,
    next: S.nextMilestone(s, now),
  };
}

// the big counter reads in days, in hours on the first day, in minutes in the first hour
const unitWord = (n, one, two, many, en) => (EN ? (n === 1 ? en : `${en}s`) : n === 2 ? two : n === 1 ? one : S.word(n, one, many));
export function headline(f) {
  if (f.d >= 1) return { n: f.d, unit: unitWord(f.d, 'يوم', 'يومين', 'أيام', 'day') };
  if (f.hours >= 1) return { n: f.hours, unit: unitWord(f.hours, 'ساعة', 'ساعتين', 'ساعات', 'hour') };
  return { n: f.minutes, unit: unitWord(f.minutes, 'دقيقة', 'دقيقتين', 'دقايق', 'minute') };
}

// the next health milestone, said in one line
const nextLine = (f) => (f.next
  ? tr(`ضايلك ${S.duration(f.next.left)} على محطة «${f.next.name}»`, `${S.duration(f.next.left)} to go until “${f.next.name}”`)
  : tr('وصلت لكل محطات الصحة', 'You’ve reached every health milestone'));

// ---------------------------------------------------------------- style 1: جمرة
// night, a warm glow breathing behind the number, sparks drifting up
function drawEmber(g, f, t, A) {
  const fade = step(t, 0, 0.8);
  const bg = g.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0, '#120d0c');
  bg.addColorStop(0.55, '#3a0d09');
  bg.addColorStop(1, C.deep);
  g.fillStyle = bg;
  g.fillRect(0, 0, W, H);

  const pulse = 1 + Math.sin(t * 1.6) * 0.05;
  const glow = g.createRadialGradient(W / 2, 760, 40, W / 2, 760, 760 * pulse);
  glow.addColorStop(0, `rgba(255,106,43,${0.55 * fade})`);
  glow.addColorStop(0.45, `rgba(225,38,28,${0.28 * fade})`);
  glow.addColorStop(1, 'rgba(225,38,28,0)');
  g.fillStyle = glow;
  g.fillRect(0, 0, W, H);

  for (let i = 0; i < 46; i++) {
    const speed = 60 + rand(i) * 140;
    const y = H + 60 - ((t * speed + rand(i + 9) * (H + 120)) % (H + 120));
    const x = rand(i + 3) * W + Math.sin(t * (0.6 + rand(i + 5)) + i) * 28;
    const r = 2 + rand(i + 7) * 5;
    const a = (0.25 + rand(i + 11) * 0.6) * fade * clamp(y / H + 0.2);
    g.fillStyle = `rgba(255,${120 + Math.round(rand(i + 13) * 90)},60,${a})`;
    g.beginPath();
    g.arc(x, y, r, 0, Math.PI * 2);
    g.fill();
  }

  const h = headline(f);
  const top = step(t, 0.3, 1.2);
  // a small pill at the top: what you're free of
  if (top > 0) {
    g.save();
    g.globalAlpha = top;
    g.font = `700 46px ${DISPLAY}`;
    const pw = g.measureText(f.free).width + 90;
    rrect(g, (W - pw) / 2, 200 - (1 - top) * 30, pw, 92, 46);
    g.strokeStyle = 'rgba(251,235,208,.5)';
    g.lineWidth = 3;
    g.stroke();
    g.restore();
    text(g, f.free, W / 2, 262 - (1 - top) * 30, { font: `700 46px ${DISPLAY}`, color: C.soft, align: 'center', alpha: top });
  }

  // the number counts up and lands with a small bounce
  const count = step(t, 0.6, 3.2);
  const pop = step(t, 0.6, 1.6, easeBack);
  g.save();
  g.translate(W / 2, 900);
  g.scale(0.6 + 0.4 * pop, 0.6 + 0.4 * pop);
  g.globalAlpha = clamp(pop * 1.4);
  g.shadowColor = 'rgba(255,106,43,.7)';
  g.shadowBlur = 80;
  text(g, String(Math.round(h.n * count)), 0, 0, { font: `800 ${h.n > 999 ? 420 : h.n > 99 ? 540 : 700}px ${NUM}`, color: '#fff', align: 'center', dir: 'ltr' });
  g.restore();

  const line = step(t, 3, 4);
  const say = tr(`${h.unit} وأنا طافيها`, `${h.unit} since I quit`);
  text(g, say, W / 2, 1080 + (1 - line) * 40, { font: fit(g, say, W - 2 * PAD, 800, 104, DISPLAY), color: '#fff', align: 'center', alpha: line });

  // what it saved, in a soft pill
  const pill = step(t, 4.2, 5.2);
  if (pill > 0) {
    const label = (v) => tr(`وفّرت ${S.fmtMoney(v)} دينار`, `Saved ${S.fmtMoney(v)} JOD`);
    g.save();
    g.globalAlpha = pill;
    g.font = `700 56px ${BODY}`;
    const pw = g.measureText(label(f.money)).width + 110;
    rrect(g, (W - pw) / 2, 1160, pw, 116, 58);
    g.fillStyle = C.filter;
    g.fill();
    g.restore();
    text(g, label(f.money * step(t, 4.2, 6.2)), W / 2, 1238, { font: `700 56px ${BODY}`, color: C.ink, align: 'center', alpha: pill });
  }

  // the smaller numbers, one after the other
  const a1 = step(t, 5.4, 6.2);
  const a2 = step(t, 5.9, 6.7);
  const a3 = step(t, 6.4, 7.2);
  text(g, `${S.fmtInt(f.units)} ${f.unitLabel}`, W / 2, 1376 + (1 - a1) * 24, { font: `500 46px ${BODY}`, color: '#fff', align: 'center', alpha: a1 });
  text(g, `${fmtPacks(f.packs)} ${f.packLabel}`, W / 2, 1446 + (1 - a2) * 24, { font: `500 46px ${BODY}`, color: 'rgba(255,255,255,.82)', align: 'center', alpha: a2 });
  const nl = nextLine(f);
  text(g, nl, W / 2, 1520 + (1 - a3) * 24, { font: fit(g, nl, W - 2 * PAD, 400, 42, BODY), color: C.soft, align: 'center', alpha: a3 * 0.85 });

  signature(g, t, A.light, 'rgba(255,255,255,.7)', 'center');
}

// ---------------------------------------------------------------- style 2: فاتورة
// a till receipt for everything you didn't buy, stamped at the end
function drawReceipt(g, f, t, A) {
  g.fillStyle = C.bg;
  g.fillRect(0, 0, W, H);
  const corner = g.createRadialGradient(W, 0, 0, W, 0, 1000);
  corner.addColorStop(0, 'rgba(225,38,28,.18)');
  corner.addColorStop(1, 'rgba(225,38,28,0)');
  g.fillStyle = corner;
  g.fillRect(0, 0, W, H);

  // the paper slides down out of the till
  const x = 110;
  const w = W - 220;
  const full = 1420;
  const y = 150;
  const shown = full * step(t, 0.2, 1.8);
  g.save();
  g.beginPath();
  g.rect(0, y - 40, W, shown + 100);
  g.clip();
  g.shadowColor = 'rgba(27,23,22,.18)';
  g.shadowBlur = 60;
  g.shadowOffsetY = 24;
  g.fillStyle = C.paper;
  g.beginPath();
  g.moveTo(x, y);
  g.lineTo(x + w, y);
  g.lineTo(x + w, y + full);
  const teeth = 22;
  for (let i = teeth; i >= 0; i--) g.lineTo(x + (w / teeth) * i, y + full + (i % 2 ? 22 : 0));
  g.closePath();
  g.fill();
  g.shadowColor = 'transparent';

  const right = x + w - 70;
  const left = x + 70;
  const cx = x + w / 2;
  const row = (i) => step(t, 3.4 + i * 0.5, 3.9 + i * 0.5);

  text(g, tr('فاتورة اللي ما دفعته', 'The bill I didn’t pay'), cx, y + 130, { font: `800 62px ${DISPLAY}`, color: C.ink, align: 'center' });
  text(g, f.free, right, y + 196, { font: `500 38px ${BODY}`, color: C.smoke });
  text(g, new Date().toLocaleDateString('en-GB'), left, y + 196, { font: `500 38px ${BODY}`, color: C.smoke, align: 'left', dir: 'ltr' });
  dashed(g, left, right, y + 250);

  const h = headline(f);
  const count = step(t, 1.2, 3.2);
  text(g, String(Math.round(h.n * count)), cx, y + 570, { font: `800 ${h.n > 999 ? 300 : 380}px ${NUM}`, color: C.ember, align: 'center', dir: 'ltr' });
  text(g, tr(`${h.unit} طافيها`, `${h.unit} since quitting`), cx, y + 660, { font: `800 60px ${DISPLAY}`, color: C.ink, align: 'center' });
  dashed(g, left, right, y + 730);

  const items = [
    [f.unitLabel, S.fmtInt(f.units * step(t, 3.4, 5))],
    [f.packLabel, fmtPacks(f.packs * step(t, 3.9, 5.5))],
    f.next ? [tr(`محطة «${f.next.name}»`, `Milestone “${f.next.name}”`), tr(`بعد ${S.duration(f.next.left)}`, `in ${S.duration(f.next.left)}`)] : [tr('محطات الصحة', 'Health milestones'), tr('وصلتها كلها', 'All reached')],
  ];
  items.forEach(([k, v], i) => {
    const a = row(i);
    const ry = y + 830 + i * 92;
    g.font = `700 44px ${BODY}`;
    const vw = Math.min(380, g.measureText(v).width);
    text(g, v, left, ry, { font: fit(g, v, 380, 700, 44, BODY), color: C.ink, align: 'left', alpha: a });
    text(g, k, right, ry, { font: fit(g, k, w - 160 - vw - 40, 400, 42, BODY), color: C.smoke, alpha: a });
  });
  dashed(g, left, right, y + 1070);
  const tot = row(3.2);
  const total = tr(`${S.fmtMoney(f.money)} دينار`, `${S.fmtMoney(f.money)} JOD`);
  const totalFont = fit(g, total, 420, 800, 52, BODY);
  g.font = totalFont;
  const totalW = g.measureText(total).width;
  text(g, tr(`${S.fmtMoney(f.money * step(t, 5, 6.6))} دينار`, `${S.fmtMoney(f.money * step(t, 5, 6.6))} JOD`), left, y + 1160, { font: totalFont, color: C.ember, align: 'left', alpha: tot });
  text(g, tr('المجموع اللي وفّرته', 'Total saved'), right, y + 1160, { font: fit(g, tr('المجموع اللي وفّرته', 'Total saved'), w - 140 - totalW - 40, 800, 46, DISPLAY), color: C.ink, alpha: tot });
  g.restore();

  // the stamp lands at the end, in its own space under the total
  const stamp = step(t, 6.6, 7.3, easeBack);
  if (stamp > 0) {
    g.save();
    g.translate(cx, y + 1285);
    g.rotate(-0.12);
    g.scale(1.8 - 0.8 * stamp, 1.8 - 0.8 * stamp);
    g.globalAlpha = clamp(stamp) * 0.92;
    g.strokeStyle = C.ember;
    g.lineWidth = 7;
    const label = tr('مدفوعة لصحّتي', 'Paid to my health');
    const font = fit(g, label, 470, 800, 62, DISPLAY);
    g.font = font;
    const bw = g.measureText(label).width + 80;
    rrect(g, -bw / 2, -64, bw, 128, 20);
    g.stroke();
    text(g, label, 0, 24, { font, color: C.ember, align: 'center' });
    g.restore();
  }

  signature(g, t, A.dark, C.smoke, 'split');
}

function dashed(g, a, b, y) {
  g.save();
  g.strokeStyle = C.line;
  g.lineWidth = 3;
  g.setLineDash([14, 12]);
  g.beginPath();
  g.moveTo(a, y);
  g.lineTo(b, y);
  g.stroke();
  g.restore();
}

// ---------------------------------------------------------------- style 3: أرقام
// a bold red poster: a ring to the next health milestone, then four tiles of numbers
function drawStats(g, f, t, A) {
  g.fillStyle = C.ember;
  g.fillRect(0, 0, W, H);
  // big soft circles in the background, slowly turning
  g.save();
  g.translate(W / 2, 640);
  g.rotate(t * 0.04);
  for (let i = 0; i < 3; i++) {
    g.strokeStyle = `rgba(255,255,255,${0.07 - i * 0.015})`;
    g.lineWidth = 2;
    g.setLineDash([4, 18]);
    g.beginPath();
    g.arc(0, 0, 420 + i * 150, 0, Math.PI * 2);
    g.stroke();
  }
  g.restore();
  const shade = g.createLinearGradient(0, 0, 0, H);
  shade.addColorStop(0, 'rgba(168,21,15,0)');
  shade.addColorStop(1, 'rgba(120,12,8,.55)');
  g.fillStyle = shade;
  g.fillRect(0, 0, W, H);

  const top = step(t, 0.2, 1);
  text(g, tr('يومي مع طفّيها', 'My day with Tafiha'), W - PAD, 200, { font: `800 64px ${DISPLAY}`, color: '#fff', alpha: top });
  text(g, f.free, PAD, 200, { font: `600 42px ${DISPLAY}`, color: C.soft, align: 'left', alpha: top });

  // the ring fills up to how far you are toward the next milestone
  const cx = W / 2;
  const cy = 640;
  const R = 280;
  const goal = f.next ? clamp(f.next.progress) : 1;
  const p = goal * step(t, 0.8, 3.6);
  g.save();
  g.lineCap = 'round';
  g.lineWidth = 36;
  g.strokeStyle = 'rgba(27,23,22,.28)';
  g.beginPath();
  g.arc(cx, cy, R, 0, Math.PI * 2);
  g.stroke();
  g.strokeStyle = '#fff';
  g.shadowColor = 'rgba(255,255,255,.45)';
  g.shadowBlur = 30;
  g.beginPath();
  g.arc(cx, cy, R, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * Math.max(0.001, p));
  g.stroke();
  g.restore();

  const h = headline(f);
  const count = step(t, 0.8, 3.2);
  text(g, String(Math.round(h.n * count)), cx, cy + 90, { font: `800 ${h.n > 999 ? 220 : 290}px ${NUM}`, color: '#fff', align: 'center', dir: 'ltr' });
  text(g, h.unit, cx, cy + 170, { font: `700 52px ${DISPLAY}`, color: C.soft, align: 'center' });

  const nx = step(t, 3.2, 4);
  const nl = nextLine(f);
  text(g, nl, cx, cy + R + 130, { font: fit(g, nl, W - 2 * PAD, 600, 46, DISPLAY), color: '#fff', align: 'center', alpha: nx });

  // four ink tiles, 2×2, one after the other
  const tiles = [
    [S.fmtMoney(f.money * step(t, 4, 6)), tr('دينار وفّرتهم', 'JOD saved')],
    [S.fmtInt(f.units * step(t, 4.4, 6.4)), f.unitLabel],
    [fmtPacks(f.packs * step(t, 4.8, 6.8)), f.packLabel],
    [S.fmtInt(f.hours * step(t, 5.2, 7.2)), S.word(f.hours, 'ساعة نضيفة', 'ساعات نضيفة', 'clean hour')],
  ];
  const gap = 32;
  const tw = (W - 2 * PAD - gap) / 2;
  const th = 214;
  tiles.forEach(([v, k], i) => {
    const a = step(t, 4 + i * 0.4, 4.8 + i * 0.4);
    if (a <= 0) return;
    const col = i % 2;
    const tx = W - PAD - tw - col * (tw + gap);
    const ty = 1180 + Math.floor(i / 2) * (th + gap) + (1 - a) * 40;
    g.save();
    g.globalAlpha = a;
    rrect(g, tx, ty, tw, th, 34);
    g.fillStyle = C.ink;
    g.fill();
    g.restore();
    text(g, v, tx + tw - 40, ty + 116, { font: fit(g, v, tw - 80, 800, 100, NUM), color: i === 0 ? C.filter : '#fff', alpha: a, dir: 'ltr' });
    text(g, k, tx + tw - 40, ty + 176, { font: fit(g, k, tw - 80, 400, 34, BODY), color: 'rgba(255,255,255,.66)', alpha: a });
  });

  signature(g, t, A.light, 'rgba(255,255,255,.8)', 'split');
}

// ---------------------------------------------------------------- the signature at the bottom
// the wordmark (never typeset) lands last, with the address
function signature(g, t, logo, color, layout) {
  const a = step(t, 7.6, 8.6);
  if (a <= 0) return;
  const rise = (1 - a) * 30;
  const centered = layout === 'center';
  if (logo) {
    const ww = 280;
    const wh = (logo.naturalHeight / logo.naturalWidth) * ww;
    const lx = centered ? (W - ww) / 2 : EN ? PAD : W - PAD - ww;
    g.save();
    g.globalAlpha = a;
    g.drawImage(logo, lx, H - PAD - wh - (centered ? 64 : 0) + rise, ww, wh);
    g.restore();
  }
  text(g, 'tafiha.com', centered ? W / 2 : PAD, H - PAD - 14 + rise, { font: `500 40px ${BODY}`, color, align: centered ? 'center' : 'left', dir: 'ltr', alpha: a });
}

const DRAW = { ember: drawEmber, receipt: drawReceipt, stats: drawStats };

// ---------------------------------------------------------------- setup shared by the image and the reel
async function prepare(s, mode, style) {
  await Promise.all([
    document.fonts.load(`800 400px ${NUM}`),
    document.fonts.load(`800 120px ${DISPLAY}`),
    document.fonts.load(`600 60px ${DISPLAY}`),
    document.fonts.load(`700 50px ${BODY}`),
    document.fonts.load(`500 44px ${BODY}`),
    document.fonts.load(`400 40px ${BODY}`),
  ]).catch(() => {});
  const [light, dark] = await Promise.all([
    loadImg('assets/brand/tafiha-logo-transparent-light.svg').catch(() => null),
    loadImg('assets/brand/tafiha-logo-transparent-dark.svg').catch(() => null),
  ]);
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const g = c.getContext('2d');
  const f = facts(s, mode);
  const draw = DRAW[style] || drawEmber;
  return { c, frame: (t) => { g.save(); draw(g, f, t, { light, dark }); g.restore(); } };
}

// the still image is the reel's last frame
export async function makeStory(s, mode, style = 'ember') {
  const { c, frame } = await prepare(s, mode, style);
  frame(REEL_SECONDS);
  return new Promise((resolve) => c.toBlob(resolve, 'image/png'));
}

// ---------------------------------------------------------------- the 10-second reel
// Two ways to make it, best first:
//  1. WebCodecs: every frame is drawn and encoded to H.264 one by one at exactly 30 fps and
//     packed into an .mp4, so a slow phone makes the same smooth video, only a bit later.
//  2. MediaRecorder: the animation plays once in real time and gets recorded (mp4 where the
//     browser can, webm otherwise). Used where WebCodecs isn't available.
const FPS = 30;
const AVC = ['avc1.640028', 'avc1.4d0028', 'avc1.42002a'];
let encoderPick;

function encoderConfig() {
  encoderPick ??= (async () => {
    if (typeof VideoEncoder === 'undefined' || typeof VideoFrame === 'undefined') return null;
    for (const codec of AVC) {
      const cfg = { codec, width: W, height: H, bitrate: 6_000_000, framerate: FPS, avc: { format: 'avc' } };
      try { if ((await VideoEncoder.isConfigSupported(cfg)).supported) return cfg; } catch { /* try the next profile */ }
    }
    return null;
  })();
  return encoderPick;
}

// the format this browser can record in real time, mp4 first because Instagram and WhatsApp take it everywhere
export function reelType() {
  if (typeof MediaRecorder === 'undefined' || typeof HTMLCanvasElement === 'undefined' || !HTMLCanvasElement.prototype.captureStream) return null;
  return ['video/mp4;codecs=avc1', 'video/mp4;codecs=avc1.42E01E', 'video/mp4', 'video/webm;codecs=vp9', 'video/webm;codecs=vp8', 'video/webm']
    .find((type) => MediaRecorder.isTypeSupported(type)) || null;
}

// what the reel will come out as here: 'mp4', 'webm', or null when this device can't make one
export async function reelFormat() {
  if (await encoderConfig()) return 'mp4';
  const type = reelType();
  return type ? (type.startsWith('video/mp4') ? 'mp4' : 'webm') : null;
}

// give the page a moment to paint the live preview; a timer too, so a hidden tab doesn't stall
const breathe = () => new Promise((resolve) => {
  const done = () => { clearTimeout(timer); resolve(); };
  const timer = setTimeout(done, 40);
  requestAnimationFrame(done);
});

async function encodeReel(c, frame, cfg, onProgress) {
  const { Muxer, ArrayBufferTarget } = await import('./vendor/mp4-muxer.js');
  const muxer = new Muxer({ target: new ArrayBufferTarget(), video: { codec: 'avc', width: W, height: H, frameRate: FPS }, fastStart: 'in-memory' });
  let failed = null;
  const enc = new VideoEncoder({ output: (chunk, meta) => muxer.addVideoChunk(chunk, meta), error: (e) => { failed = e; } });
  enc.configure(cfg);
  const total = REEL_SECONDS * FPS;
  for (let i = 0; i < total; i++) {
    if (failed) throw failed;
    frame(i / FPS);
    const vf = new VideoFrame(c, { timestamp: Math.round((i * 1e6) / FPS), duration: Math.round(1e6 / FPS) });
    enc.encode(vf, { keyFrame: i % (FPS * 2) === 0 });
    vf.close();
    while (enc.encodeQueueSize > 6 && !failed) await new Promise((resolve) => setTimeout(resolve, 4));
    if (i % 4 === 0) { onProgress?.(i / total); await breathe(); }
  }
  await enc.flush();
  if (failed) throw failed;
  enc.close();
  muxer.finalize();
  onProgress?.(1);
  return { blob: new Blob([muxer.target.buffer], { type: 'video/mp4' }), ext: 'mp4' };
}

async function recordReel(c, frame, onProgress) {
  const type = reelType();
  if (!type) throw new Error('no recorder');
  const rec = new MediaRecorder(c.captureStream(FPS), { mimeType: type, videoBitsPerSecond: 6_000_000 });
  const chunks = [];
  rec.ondataavailable = (e) => { if (e.data.size) chunks.push(e.data); };
  const done = new Promise((resolve, reject) => { rec.onstop = resolve; rec.onerror = (e) => reject(e.error || new Error('recorder')); });
  rec.start(250);
  const start = performance.now();
  await new Promise((resolve) => {
    const tick = () => {
      const t = (performance.now() - start) / 1000;
      frame(Math.min(t, REEL_SECONDS));
      onProgress?.(Math.min(1, t / REEL_SECONDS));
      if (t >= REEL_SECONDS + 0.25) resolve();
      else requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  });
  rec.stop();
  await done;
  const base = type.split(';')[0];
  return { blob: new Blob(chunks, { type: base }), ext: base.endsWith('mp4') ? 'mp4' : 'webm' };
}

// makes the reel; `show` gets the canvas for a live preview while it's being made
export async function makeReel(s, mode, style = 'ember', { show, onProgress, realtime = false } = {}) {
  const { c, frame } = await prepare(s, mode, style);
  frame(0);
  show?.(c);
  const cfg = realtime ? null : await encoderConfig();
  if (cfg) {
    try { return await encodeReel(c, frame, cfg, onProgress); } catch (e) { if (!reelType()) throw e; }
  }
  return recordReel(c, frame, onProgress);
}

// ---------------------------------------------------------------- sharing the file
// In the phone app (Capacitor) the web share sheet isn't there on Android, so the file is written
// to the app's cache and handed to the system share sheet. On the web: the Web Share API, if any.
const plugins = () => globalThis.Capacitor?.Plugins;
const isNative = () => !!globalThis.Capacitor?.isNativePlatform?.();
const nativeShareReady = () => isNative() && !!plugins()?.Share && !!plugins()?.Filesystem;

function blobToBase64(blob) {
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(String(r.result).split(',')[1]);
    r.onerror = () => reject(r.error);
    r.readAsDataURL(blob);
  });
}

export function canShareFile(file) {
  if (nativeShareReady()) return true;
  try { return !!navigator.canShare?.({ files: [file] }); } catch { return false; }
}

// downloads only work in a browser; the phone app shares instead
export const canDownload = () => !isNative();

export async function shareFile(file) {
  if (nativeShareReady()) {
    const { Filesystem, Share } = plugins();
    const { uri } = await Filesystem.writeFile({ path: file.name, data: await blobToBase64(file), directory: 'CACHE' });
    await Share.share({ title: tr('طفّيها', 'Tafiha'), files: [uri], dialogTitle: tr('شارك يومك', 'Share your day') });
    return;
  }
  await navigator.share({ files: [file], title: tr('طفّيها', 'Tafiha') });
}

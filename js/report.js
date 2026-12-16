// طفّيها — the personal report and quit plan, shown after the interview and from the dashboard.
import { buildReport, patchStepFor, gumStageFor, WITHDRAWAL, REASONS, APPROACHES, targetText } from './plan.js';
import { assertAssessment } from './security.js';
import * as Content from './content.js';
import { tr, EN, LOCALE } from './i18n.js';

const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const money = (v) => v.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const whole = (v) => Math.round(v).toLocaleString('en-US');

const FORM = {
  both: { t: tr('لزقة + علكة', 'Patch + gum'), d: tr('اللزقة بتعطي نيكوتين ثابت طول اليوم، والعلكة للرغبات القوية.', 'The patch gives a steady dose of nicotine all day, and the gum is for strong cravings.'), icon: 'patch' },
  patch: { t: tr('لزقة نيكوتين', 'Nicotine patch'), d: tr('نيكوتين ثابت طول اليوم بجرعة بتنزل تدريجياً.', 'Steady nicotine all day, at a dose that steps down gradually.'), icon: 'patch' },
  gum: { t: tr('علكة نيكوتين', 'Nicotine gum'), d: tr('نيكوتين سريع وقت الحاجة، بجدول بيخف أسبوع ورا أسبوع.', 'Fast-acting nicotine when you need it, on a schedule that eases week by week.'), icon: 'gum' },
  none: { t: tr('بدون علاج بديل', 'No nicotine replacement'), d: tr('خطة سلوكية بس. العلاج البديل موجود إذا احتجته.', 'A behavioural plan only. Nicotine replacement is there if you need it.'), icon: 'shield' },
};
const YEARS = EN
  ? { '<1': 'for less than a year', '1-5': 'for 1–5 years', '6-10': 'for 6–10 years', '11-20': 'for 11–20 years', '20+': 'for more than 20 years' }
  : { '<1': 'أقل من سنة', '1-5': 'من 1–5 سنين', '6-10': 'من 6–10 سنين', '11-20': 'من 11–20 سنة', '20+': 'من أكتر من 20 سنة' };
const MG = tr('ملغ', 'mg');
const JOD = tr('د.أ', 'JOD');
const PRODUCT_ICON = { cig: 'cig', vape: 'vape', argileh: 'hookah' };

function dateAr(t) {
  return new Date(t).toLocaleDateString(LOCALE, { weekday: 'long', day: 'numeric', month: 'long' });
}

// ---------------------------------------------------------------- drawings
// Line icons with their colour written in (the PDF renderer doesn't follow currentColor).
const PATHS = {
  coffee: '<path d="M5 9h11v5a5 5 0 0 1-5 5h-1a5 5 0 0 1-5-5z"/><path d="M16 10h1.5a2.5 2.5 0 0 1 0 5H16M8 3.5c0 1 1 1.5 1 2.5M12 3.5c0 1 1 1.5 1 2.5"/>',
  meal: '<path d="M7 3v8M5 3v5a2 2 0 0 0 4 0V3M7 11v10M17 3c-2 1-3 3.5-3 7h3v11"/>',
  wake: '<path d="M4 18h16M7 18a5 5 0 0 1 10 0M12 6v3M5.6 10.6l2 1.5M18.4 10.6l-2 1.5"/>',
  friends: '<circle cx="9" cy="8" r="3"/><path d="M3.5 19a5.5 5.5 0 0 1 11 0"/><circle cx="17" cy="9" r="2.4"/><path d="M15.5 14.2A4.5 4.5 0 0 1 21 18.5"/>',
  stress: '<path d="M13 3 5 13.5h6L10 21l8-10.5h-6z"/>',
  bored: '<path d="M7 3h10M7 21h10M8 3c0 5 8 5 8 9s-8 4-8 9M16 3c0 5-8 5-8 9s8 4 8 9"/>',
  car: '<path d="M4 16v-4l2-5h12l2 5v4zM4 16v2.5M20 16v2.5"/><circle cx="8" cy="13.5" r="1"/><circle cx="16" cy="13.5" r="1"/>',
  work: '<rect x="3.5" y="7.5" width="17" height="12" rx="2"/><path d="M9 7.5V5.5h6v2M3.5 12.5h17"/>',
  phone: '<rect x="7" y="3" width="10" height="18" rx="2.5"/><path d="M11 17.5h2"/>',
  night: '<path d="M19 14.5A7.5 7.5 0 0 1 9.5 5a7.5 7.5 0 1 0 9.5 9.5z"/>',
  irritable: '<circle cx="12" cy="12" r="8.5"/><path d="M8.5 15.5c1-1 2.2-1.5 3.5-1.5s2.5.5 3.5 1.5M8 9l2.5 1M16 9l-2.5 1"/>',
  anxiety: '<path d="M3 12c2-4 4-4 6 0s4 4 6 0 4-4 6 0"/>',
  sleep: '<path d="M19 14.5A7.5 7.5 0 0 1 9.5 5a7.5 7.5 0 1 0 9.5 9.5z"/><path d="M15 4h3l-3 3h3"/>',
  appetite: '<path d="M12 7c-4-2-7 1-7 5s3 8 7 8 7-4 7-8-3-7-7-5z"/><path d="M12 7c0-2 1-3.5 3-4"/>',
  focus: '<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="4.5"/><circle cx="12" cy="12" r="1"/>',
  mood: '<path d="M7 17a4.5 4.5 0 0 1-.5-9A6 6 0 0 1 18 9.5 3.75 3.75 0 0 1 17.5 17z"/><path d="M9 20.5v-1M12 21.5v-1M15 20.5v-1"/>',
  cravings: '<path d="M12 21c-3.5 0-6-2.5-6-6 0-3 2-5 3-7 .5 2 1.5 3 2.5 3.5C12 9 12.5 6 14.5 3.5 15.5 7 18 9.5 18 15c0 3.5-2.5 6-6 6z"/>',
  calendar: '<rect x="3.5" y="5" width="17" height="15.5" rx="2.5"/><path d="M3.5 10h17M8 3v4M16 3v4"/>',
  check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
  info: '<circle cx="12" cy="12" r="8.5"/><path d="M12 11v5.5M12 7.8v.4"/>',
  pill: '<rect x="3" y="8.5" width="18" height="7" rx="3.5" transform="rotate(-35 12 12)"/><path d="m9.2 8 5.6 8"/>',
  pin: '<path d="M12 21s-6.5-6-6.5-11a6.5 6.5 0 0 1 13 0c0 5-6.5 11-6.5 11z"/><circle cx="12" cy="10" r="2.4"/>',
  home: '<path d="M4 11 12 4l8 7M6 9.5V20h12V9.5"/>',
  alert: '<path d="M12 4 2.5 20h19z"/><path d="M12 10v4.5M12 17v.3"/>',
  route: '<circle cx="6" cy="18" r="2"/><circle cx="18" cy="6" r="2"/><path d="M8 18h6a3 3 0 0 0 0-6h-4a3 3 0 0 1 0-6h6"/>',
};
const ico = (name, color = '#1b1716', size = 22) => `<svg class="rx-ico" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="${color}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${PATHS[name] || PATHS.info}</svg>`;
const pic = (name, size = 56) => `<img class="rx-pic" src="assets/icons/${name}.webp" alt="" width="${size}" height="${size}">`;

// half-circle meter: coloured bands, a needle, the score in the middle
function meter(score, max, label) {
  const p = Math.max(0, Math.min(1, score / max));
  const arc = (from, to, color) => {
    const pt = (t) => { const a = Math.PI * (1 - t); return [100 + 80 * Math.cos(a), 100 - 80 * Math.sin(a)]; };
    const [x1, y1] = pt(from); const [x2, y2] = pt(to);
    return `<path d="M${x1.toFixed(1)} ${y1.toFixed(1)} A80 80 0 0 1 ${x2.toFixed(1)} ${y2.toFixed(1)}" stroke="${color}" stroke-width="16" fill="none" stroke-linecap="butt"/>`;
  };
  const a = Math.PI * (1 - p);
  const nx = 100 + 62 * Math.cos(a); const ny = 100 - 62 * Math.sin(a);
  return `<svg class="rx-meter" viewBox="0 0 200 118" aria-hidden="true">
    ${arc(0, 0.33, '#f6dfb4')}${arc(0.335, 0.66, '#e5a548')}${arc(0.665, 1, '#e1261c')}
    <line x1="100" y1="100" x2="${nx.toFixed(1)}" y2="${ny.toFixed(1)}" stroke="#1b1716" stroke-width="5" stroke-linecap="round"/>
    <circle cx="100" cy="100" r="9" fill="#1b1716"/>
  </svg>
  <div class="rx-meter-n"><b dir="ltr">${score}<small>/${max}</small></b><span>${label}</span></div>`;
}

// a ring for 0–10
function ring(v, color) {
  const c = 2 * Math.PI * 34;
  return `<svg class="rx-ring" viewBox="0 0 80 80" aria-hidden="true">
    <circle cx="40" cy="40" r="34" stroke="#ece9e6" stroke-width="9" fill="none"/>
    <circle cx="40" cy="40" r="34" stroke="${color}" stroke-width="9" fill="none" stroke-linecap="round"
      stroke-dasharray="${(c * v / 10).toFixed(1)} ${c.toFixed(1)}" transform="rotate(-90 40 40)"/>
    <text x="40" y="47" text-anchor="middle" font-size="22" font-weight="800" fill="#1b1716" font-family="Big Shoulders Display, sans-serif">${v}</text>
  </svg>`;
}

// ---------------------------------------------------------------- NRT lines for the journey
function patchLine(steps, from, to) {
  const seen = [];
  for (let w = from; w <= to; w++) {
    const st = patchStepFor(steps, w);
    if (st && !seen.some((x) => x.mg === st.mg)) seen.push({ mg: st.mg, from: w });
  }
  if (!seen.length) return tr('اللزقة: خلصت الخطة.', 'Patch: plan finished.');
  if (seen.length === 1) return tr(`اللزقة: ${seen[0].mg} ملغ كل يوم.`, `Patch: ${seen[0].mg} mg every day.`);
  return tr(`اللزقة: ${seen[0].mg} ملغ، وبعدين ${seen[1].mg} ملغ من الأسبوع ${seen[1].from}.`, `Patch: ${seen[0].mg} mg, then ${seen[1].mg} mg from week ${seen[1].from}.`);
}

function nrtLine(tx, from, to) {
  const out = [];
  if (tx.form === 'patch' || tx.form === 'both') out.push(patchLine(tx.patchSteps, from, to));
  if (tx.form === 'gum' && tx.gumSchedule?.length > 1) {
    const seen = [];
    for (let w = from; w <= to; w++) {
      const st = gumStageFor(w);
      if (st && !seen.some((x) => x.st === st)) seen.push({ st, from: w });
    }
    if (seen.length === 1) out.push(tr(`العلكة ${tx.gumMg} ملغ: ${seen[0].st.text}.`, `${tx.gumMg} mg gum: ${seen[0].st.text}.`));
    if (seen.length > 1) out.push(tr(`العلكة ${tx.gumMg} ملغ: ${seen[0].st.text}، ومن الأسبوع ${seen[1].from}: ${seen[1].st.text}.`, `${tx.gumMg} mg gum: ${seen[0].st.text}; from week ${seen[1].from}: ${seen[1].st.text}.`));
  }
  if (tx.form === 'gum' && tx.gumSchedule?.length === 1) out.push(tr(`العلكة ${tx.gumMg} ملغ: وقت الحاجة.`, `${tx.gumMg} mg gum: as needed.`));
  if (tx.form === 'both') out.push(tr(`العلكة ${tx.gumMg} ملغ: وقت الرغبة القوية بس.`, `${tx.gumMg} mg gum: only for strong cravings.`));
  return out;
}

const LEVEL_TEXT = EN ? [
  'Your biggest challenge is the habit and the situations, not your body.',
  'The hardest part for you will be the daily habits and the moments tied to smoking.',
  'Your body will crave nicotine in the first weeks, and nicotine replacement will make a big difference for you.',
  'Your body is used to a lot of nicotine, so nicotine replacement and follow-up with a quit clinic make a big difference.',
] : [
  'التحدي الأكبر عندك هو العادة والمواقف، مش الجسم.',
  'الأصعب عليك رح يكون العادات اليومية واللحظات المرتبطة بالتدخين.',
  'جسمك رح يطالب بالنيكوتين أول أسابيع، والعلاج البديل بيفرق معك كتير.',
  'جسمك متعوّد على كمية نيكوتين كبيرة، فالعلاج البديل والمتابعة مع عيادة إقلاع بيفرقوا كتير.',
];

const list = (items, icon = 'check', color = '#e1261c') => `<ul class="rx-list">${items.map((x) => `<li>${ico(icon, color, 18)}<span>${x}</span></li>`).join('')}</ul>`;
const callout = (kind, title, body) => `<div class="rx-call rx-call-${kind}">${ico(kind === 'warn' ? 'alert' : 'info', kind === 'warn' ? '#a8150f' : '#7a4d12', 20)}<div>${title ? `<b>${title}</b>` : ''}${body}</div></div>`;

export function reportHTML(a) {
  assertAssessment(a);
  const r = buildReport(a);
  const tx = r.tx;
  const products = a.products || [];
  const blocked = r.safe.stop.length > 0;
  const form = blocked ? { t: tr('استشير دكتور أولاً', 'See a doctor first'), d: tr('بسبب وضعك الصحي، العلاج البديل بيكون بإشراف دكتور.', 'Because of your health, nicotine replacement should be supervised by a doctor.'), icon: 'shield' } : FORM[tx.form];
  const levelLabel = (EN ? ['Low', 'Low', 'Moderate', 'High'] : ['منخفض', 'منخفض', 'متوسط', 'عالي'])[r.dep.level];
  const amount = [
    products.includes('cig') ? tr(`${a.cig_perDay} سيجارة باليوم`, `${a.cig_perDay} ${Number(a.cig_perDay) === 1 ? 'cigarette' : 'cigarettes'} a day`) : '',
    products.includes('vape') ? tr(`فيب${a.vp_nicotine > 0 ? ` ${a.vp_nicotine} ملغ/مل` : ''}`, `Vape${a.vp_nicotine > 0 ? ` ${a.vp_nicotine} mg/ml` : ''}`) : '',
    products.includes('argileh') ? tr(`${a.ar_perWeek} راس بالأسبوع`, `${a.ar_perWeek} shisha ${Number(a.ar_perWeek) === 1 ? 'session' : 'sessions'} a week`) : '',
  ].filter(Boolean).join(' · ');
  const qd = new Date(r.quitAt);
  const monthly = r.perDay * 30.4;
  const yearly = r.perDay * 365;

  // ---- dependence: one meter per product
  const deps = [];
  if (r.dep.cig) deps.push({ k: tr('السجاير', 'Cigarettes'), scale: tr('مقياس فاغرستروم', 'Fagerström Test'), d: r.dep.cig, max: 10, extra: tr(`مؤشر كثافة التدخين: ${r.dep.cig.hsi} من 6`, `Heaviness of Smoking Index: ${r.dep.cig.hsi} of 6`) });
  if (r.dep.vape) deps.push({ k: tr('الفيب', 'Vape'), scale: tr('مقياس Penn State', 'Penn State index'), d: r.dep.vape, max: 20, extra: a.vp_nicotine >= 35 ? tr('تركيزك العالي بيعطي نيكوتين أكتر من سيجارة بكتير', 'Your high-strength liquid delivers much more nicotine than a cigarette') : '' });
  if (r.dep.argileh) deps.push({ k: tr('الأرجيلة', 'Shisha'), scale: tr('مؤشر تقريبي', 'Approximate index'), d: r.dep.argileh, max: 8, extra: tr('قعدة ساعة = دخان 100 لـ 200 سيجارة', 'A one-hour session = the smoke of 100 to 200 cigarettes') });

  // ---- treatment
  let txBody = '';
  if (blocked) {
    txBody = callout('warn', tr('قبل أي علاج بديل', 'Before any nicotine replacement'), `${list(r.safe.stop, 'alert', '#a8150f')}<p>${tr('الخطة السلوكية تحت بتنفعك من هلأ.', 'The behavioural plan below helps you starting now.')}</p>`);
  } else {
    if (tx.form === 'patch' || tx.form === 'both') {
      let w = 1;
      const steps = tx.patchSteps.map((s) => {
        const range = `${tr('الأسبوع', s.weeks > 1 ? 'Weeks' : 'Week')} ${w}${s.weeks > 1 ? `–${w + s.weeks - 1}` : ''}`;
        w += s.weeks;
        return `<div class="rx-stage" style="flex:${s.weeks}"><b>${s.mg}<small> ${MG}</small></b><span>${range}</span></div>`;
      }).join('');
      txBody += `<p class="rx-k">${tr('اللزقة (24 ساعة)', 'The patch (24-hour)')}</p><div class="rx-stages">${steps}</div>
        <p class="rx-fine">${tr('إذا لزقتك 16 ساعة، القوة المقابلة 25 ثم 15 ثم 10 ملغ. اتّبع نشرة العلبة.', 'If your patch is a 16-hour one, the matching strengths are 25, then 15, then 10 mg. Follow the box\'s leaflet.')}</p>`;
    }
    if (tx.gumSchedule) {
      const weekly = tx.gumSchedule.every((g) => /^\d/.test(g.weeks));
      if (weekly) {
        const span = (g) => { const [f, t] = g.weeks.split('–').map(Number); return (t || f) - f + 1; };
        txBody += `<p class="rx-k">${tr('جدول العلكة، 12 أسبوع', 'Gum schedule, 12 weeks')}</p><div class="rx-stages">${tx.gumSchedule.map((g, i) => `<div class="rx-stage rx-s${i}" style="flex:${span(g)}"><span>${tr('الأسبوع', 'Weeks')} ${g.weeks}</span><b class="rx-stage-t">${g.text}</b></div>`).join('')}</div>`;
      } else {
        txBody += tx.gumSchedule.map((g) => `<div class="rx-when"><b>${g.weeks}</b><span>${g.text}</span></div>`).join('');
      }
      txBody += `<p class="rx-fine">${tr('لا تتعدى الحد اليومي المكتوب على علبتك.', 'Don\'t go over the daily limit printed on your box.')}</p>`;
    }
    if (tx.form !== 'none') {
      const how = [];
      if (tx.form !== 'patch') how.push([tr('امضغها', 'Chew it'), tr('لحد ما تحس بطعم لاذع', 'until you notice a strong, peppery taste')], [tr('حطها', 'Park it'), tr('بين خدّك ولثّتك', 'between your cheek and gum')], [tr('كرّر', 'Repeat'), tr('حوالي نص ساعة', 'for about half an hour')]);
      if (tx.form !== 'gum') how.push([tr('اللزقة الصبح', 'The patch in the morning'), tr('على جلد نضيف وناشف، وغيّر مكانها كل يوم', 'on clean, dry skin, in a different place each day')], [tr('أرق؟', 'Trouble sleeping?'), tr('شيل لزقة الـ 24 ساعة قبل النوم', 'take the 24-hour patch off before bed')]);
      txBody += `<p class="rx-k">${tr('الاستعمال الصح', 'Using it correctly')}</p><ol class="rx-how">${how.map(([t, d], i) => `<li><i>${i + 1}</i><b>${t}</b><span>${d}</span></li>`).join('')}</ol>`;
      txBody += `<div class="rx-chips">
        ${tx.form !== 'patch' ? `<span>${ico('coffee', '#7a4d12', 16)}${tr('لا قهوة ولا عصير قبلها بربع ساعة', 'No coffee or juice for 15 minutes before it')}</span>` : ''}
        <span>${ico('check', '#7a4d12', 16)}${r.future ? tr('اشتري العلاج البديل قبل يوم الإقلاع', 'Buy your nicotine replacement before quit day') : tr('خلّي العلاج معك دايماً', 'Keep it with you at all times')}</span>
        <span>${ico('route', '#7a4d12', 16)}${tr('كمّل الخطة لآخرها', 'Finish the whole plan')}</span>
      </div>`;
    }
    if (tx.notes.length) txBody += callout('note', '', list(tx.notes, 'info', '#7a4d12'));
    if (tx.vapeTaper) txBody += `<p class="rx-fine">${tr('تخفيف الفيب ممكن يكون بتقليل التركيز أو إطالة الوقت بين مرات الاستخدام، حسب قدرتك وأعراض الانسحاب. ما في جدول واحد مناسب للجميع؛ إذا زاد استخدامك بعد تخفيض التركيز، ممكن تكون خفّضته بسرعة. ناقش الخطة مع مختص، وتجنّب الرجوع للسجائر.', 'You can cut down on vaping by lowering the strength or by leaving more time between uses, depending on what you can manage and on your withdrawal symptoms. No single schedule suits everyone; if you start vaping more after lowering the strength, you may have lowered it too fast. Discuss the plan with a specialist, and avoid going back to cigarettes.')}</p>`;
    txBody += `<p class="rx-fine">${tr('العلاج البديل بيرفع فرصة النجاح بحوالي 50–60%، والدعم من عيادة إقلاع فوقه بيزيدها كمان (مراجعات كوكرين).', 'Nicotine replacement raises the chance of success by about 50–60%, and support from a quit clinic on top raises it further (Cochrane reviews).')}</p>`;
  }

  // ---- how to quit
  const ap = APPROACHES[r.approach];
  const maxT = Math.max(1, ...r.schedule.flatMap((s) => s.targets.map((t) => t.value)));
  const schedRows = r.schedule.map((s) => {
    const v = s.targets[0]?.value ?? 0;
    return `<div class="rx-cut"><span>${s.label}</span><i style="--w:${Math.max(4, Math.round((v / maxT) * 100))}%"></i><b>${s.targets.map(targetText).join(' · ')}</b>${s.nic != null ? `<small>${tr(`ليكويد ${s.nic} ملغ/مل`, `${s.nic} mg/ml e-liquid`)}</small>` : ''}</div>`;
  }).join('');

  // ---- the journey
  const top = r.triggers[0]?.label;
  const nl = (f, t) => (blocked ? [] : nrtLine(tx, f, t));
  const phases = [];
  if (r.future) {
    phases.push({ t: tr('قبل يوم الإقلاع', 'Before quit day'), sub: dateAr(r.quitAt), todo: true, items: [
      tx.form !== 'none' && !blocked ? tr('اشتري العلاج البديل وخلّيه جاهز.', 'Buy your nicotine replacement and have it ready.') : '',
      tr('خبّر 2–3 ناس قريبين منك إنك رح تترك.', 'Tell 2–3 people close to you that you\'re going to quit.'),
      tr('ليلة الترك: شيل السجاير والولاعات والطفّايات من البيت والسيارة.', 'The night before: remove cigarettes, lighters and ashtrays from your home and car.'),
      r.approach !== 'abrupt' ? tr('امشي على جدول التخفيف، وسجّل كل وحدة بالتطبيق.', 'Follow the cut-down schedule, and log each one in the app.') : '',
    ] });
  }
  phases.push({ t: tr('الأيام 1–3', 'Days 1–3'), sub: tr('ذروة الانسحاب', 'Peak withdrawal'), key: tr('كل رغبة بتخلص خلال دقايق. اضغط «عندي رغبة» وخلّيها تعدّي.', 'Every craving passes within minutes. Tap “Craving” and let it pass.'), nrt: nl(1, 1), items: [top ? tr(`ابعد عن لحظة «${top}» قد ما بتقدر، أو غيّر شكلها.`, `Avoid the “${top}” moment as much as you can, or change how it looks.`) : '', tr('اشرب مي كتير، وخفّف القهوة للنص.', 'Drink plenty of water, and cut your coffee by half.')] });
  phases.push({ t: tr('الأسبوع 1–2', 'Weeks 1–2'), sub: tr('كسر العادة', 'Breaking the habit'), key: tr('ولا سحبة. حتى سحبة وحدة بترجّع الرغبة بقوة.', 'Not a single puff. Even one puff brings the craving back strongly.'), nrt: nl(1, 2), items: [tr('غيّر روتينك بالأماكن والأوقات اللي كنت تدخّن فيها.', 'Change your routine in the places and at the times you used to smoke.')] });
  phases.push({ t: tr('الأسبوع 3–4', 'Weeks 3–4'), sub: tr('المواقف الاجتماعية', 'Social situations'), key: tr('الرغبات بتقل، بس السهرات بتضل صعبة. جهّز حالك قبلها.', 'Cravings ease, but evenings out stay hard. Prepare yourself beforehand.'), nrt: nl(3, 4), items: [] });
  phases.push({ t: tr('الأسبوع 5–8', 'Weeks 5–8'), sub: tr('الثقة الزايدة', 'Overconfidence'), key: tr('«وحدة بس» هي أشهر سبب للرجوع. لا تجرّبها.', '“Just one” is the most common reason people go back. Don\'t try it.'), nrt: nl(5, 8), items: [] });
  phases.push({ t: tr('الأسبوع 9–12', 'Weeks 9–12'), sub: tr('إنهاء العلاج', 'Finishing treatment'), key: tx.form !== 'none' && !blocked ? tr('كمّل العلاج لآخره ونزّل تدريجياً، لا توقفه فجأة.', 'Finish the treatment and step down gradually; don\'t stop it suddenly.') : tr('خلّي خطتك للحظات الصعبة جاهزة دايماً.', 'Keep your plan for the hard moments ready at all times.'), nrt: nl(9, 12), items: [] });
  phases.push({ t: tr('بعد 3 شهور', 'After 3 months'), sub: tr('الحفاظ', 'Staying quit'), key: tr('كافئ حالك من المصاري اللي وفّرتها.', 'Reward yourself with the money you\'ve saved.'), nrt: [], items: [tr('إذا زلّيت، سجّلها وارجع لخطتك فوراً. الزلّة عادية، والعدّاد بيكمّل.', 'If you slip, log it and get straight back to your plan. A slip is normal, and your counter keeps going.'), tr('بعد 30 يوم بتصير حارس وبتقدر تفزع لغيرك.', 'After 30 days you become a Guardian and can step in to help others.')] });

  // the gum/patch line only where it changes, not repeated in every phase
  let lastNrt = '';
  for (const p of phases) {
    const t = (p.nrt || []).join(' ');
    if (t && t === lastNrt) p.nrt = [];
    else if (t) lastNrt = t;
  }
  const phaseHTML = phases.map((p, i) => {
    const items = p.items.filter(Boolean);
    const body = p.todo
      ? `<ul class="rx-todo">${items.map((x) => `<li><i></i><span>${x}</span></li>`).join('')}</ul>`
      : `<p class="rx-ph-key">${p.key}</p>
        ${p.nrt.length ? `<div class="rx-ph-nrt">${p.nrt.map((n) => `<span>${pic(tx.form === 'patch' ? 'patch' : 'gum', 22)}${n}</span>`).join('')}</div>` : ''}
        ${items.length ? `<details class="rx-more"><summary>${tr('كمان', 'More')}</summary>${list(items, 'check', '#726c69')}</details>` : ''}`;
    return `<li class="${p.todo ? 'is-todo' : ''}"><span class="rx-node">${p.todo ? ico('calendar', '#fff', 16) : i + (r.future ? 0 : 1)}</span>
      <div class="rx-ph"><div class="rx-ph-t"><b>${p.t}</b><span>${p.sub}</span></div>${body}</div></li>`;
  }).join('');

  // ---- withdrawal, environment, referral
  const felt = r.withdrawal.length ? r.withdrawal : WITHDRAWAL.filter((w) => ['irritable', 'sleep', 'appetite', 'cravings'].includes(w.id));
  const env = [];
  if (a.homeSmokers) env.push(['home', tr('في حدا بيدخّن بالبيت: اطلب منه ما يدخّن جوّا ولا جنبك.', 'Someone smokes at home: ask them not to smoke indoors or near you.')]);
  if (a.friends === 'most') env.push(['friends', tr('أغلب أصحابك بيدخّنوا: خبّرهم إنك تارك، وأول كم أسبوع اطلعوا لأماكن ما فيها تدخين.', 'Most of your friends smoke: tell them you\'ve quit, and for the first few weeks go out to smoke-free places.')]);
  if (a.friends === 'some') env.push(['friends', tr('بعض أصحابك بيدخّنوا: اقعد جنب اللي ما بيدخّنوا، وخلّي معك علكة.', 'Some of your friends smoke: sit with the ones who don\'t, and keep gum with you.')]);
  if ((a.places || []).includes('car')) env.push(['car', tr('السيارة: نظّفها من الريحة وشيل الطفّاية والولاعة.', 'The car: get rid of the smell, and take out the ashtray and the lighter.')]);
  if ((a.places || []).includes('home_in')) env.push(['home', tr('البيت: هوّي الغرف واغسل الأغطية، الريحة لحالها بتذكّرك.', 'Your home: air the rooms and wash the covers; the smell alone reminds you.')]);

  const refer = [];
  if (blocked) refer.push(tr('وضعك الصحي بيحتاج دكتور قبل العلاج البديل.', 'Your health means you need a doctor before nicotine replacement.'));
  if (r.dep.level >= 3) refer.push(tr('اعتمادك عالي.', 'Your dependence is high.'));
  if (a.attempts === '3+') refer.push(tr('حاولت أكتر من مرتين قبل.', 'You\'ve tried more than twice before.'));
  if ((a.conditions || []).includes('mental')) refer.push(tr('عندك حالة نفسية بتتعالج منها.', 'You\'re being treated for a mental health condition.'));
  if (r.confidence < 4) refer.push(tr('ثقتك قليلة، والدعم المباشر بيفرق.', 'Your confidence is low, and face-to-face support makes a difference.'));

  const mainProduct = PRODUCT_ICON[products[0]] || 'cig';

  return `
  <header class="rp-head rx-head">
    <p class="rp-kicker">${tr('تقرير الإقلاع', 'Quit report')} · ${dateAr(a.assessedAt || Date.now())}</p>
    <div class="rx-head-main">
      <div>
        <h2>${EN ? (a.name ? `${esc(a.name)}\u2019s quit plan` : 'Your quit plan') : `${a.name ? `خطة ${esc(a.name)}` : 'خطتك'} لتطفّيها`}</h2>
        <p class="rp-line">${amount}${YEARS[a.years] ? ` · ${YEARS[a.years]}` : ''}</p>
      </div>
      <div class="rx-cal" aria-label="${r.future ? tr('يوم الإقلاع', 'Quit day') : tr('تركت', 'Quit on')}: ${dateAr(r.quitAt)}">
        <span class="rx-cal-k">${r.future ? tr('يوم الإقلاع', 'Quit day') : tr('تركت', 'Quit on')}</span>
        <b>${qd.getDate()}</b>
        <span>${qd.toLocaleDateString(LOCALE, { month: 'long' })}</span>
        <small>${qd.toLocaleDateString(LOCALE, { weekday: 'long' })}</small>
      </div>
    </div>
    <div class="rx-facts">
      <div>${pic(mainProduct, 40)}<span>${tr('الاعتماد', 'Dependence')}</span><b>${levelLabel}</b></div>
      <div>${pic(form.icon, 40)}<span>${tr('العلاج', 'Treatment')}</span><b>${form.t}</b></div>
      <div>${pic('coins', 40)}<span>${tr('بتوفّر بالسنة', 'Saved per year')}</span><b>${whole(yearly)} ${JOD}</b></div>
    </div>
  </header>

  <section data-pdf="half" class="rp-sec">
    <h3>${tr('مستوى اعتمادك على النيكوتين', 'Your level of nicotine dependence')}</h3>
    <div class="rx-deps">${deps.map((x) => `<div class="rx-dep">
      ${meter(x.d.score, x.max, tr(`اعتماد ${x.d.label}`, x.d.label === 'Not dependent' ? x.d.label : `${x.d.label} dependence`))}
      <p class="rx-dep-k"><b>${x.k}</b> · ${x.scale}</p>
      ${x.extra ? `<p class="rx-fine">${x.extra}</p>` : ''}
    </div>`).join('')}</div>
    <p class="rx-lead">${LEVEL_TEXT[r.dep.level]}</p>
  </section>

  <section data-pdf="half" class="rp-sec">
    <h3>${tr('كم بيكلّفك', 'What it costs you')}</h3>
    <div class="rx-cost">
      <div><strong>${money(r.perDay)}</strong><span>${tr('د.أ باليوم', 'JOD a day')}</span></div>
      <div><strong>${whole(monthly)}</strong><span>${tr('د.أ بالشهر', 'JOD a month')}</span></div>
      <div class="big">${pic('coins', 44)}<strong>${whole(yearly)}</strong><span>${tr('د.أ بالسنة', 'JOD a year')}</span></div>
    </div>
    <p class="rx-fine">${tr('كل هاد بيرجع لجيبتك. التطبيق بيحسبلك ياه يوم بيوم بالحصّالة.', 'All of this goes back into your pocket. The app counts it for you day by day in the savings jar.')}</p>
  </section>

  <section class="rp-sec">
    <div class="rx-title">${pic(form.icon, 52)}<div><h3>${tr('العلاج المقترح', 'Suggested treatment')}: ${form.t}${!blocked && tx.gumSchedule && tx.form === 'gum' ? ` <em>${tx.gumMg} ${MG}</em>` : ''}</h3><p>${form.d}</p></div></div>
    ${txBody}
  </section>

  <section data-pdf="half" class="rp-sec">
    <div class="rx-title">${ico('route', '#e1261c', 40)}<div><h3>${tr('طريقتك للترك', 'How you\'ll quit')}: ${r.reviewReason ? tr('راجع موعد الإقلاع', 'Review your quit date') : ap.t}</h3><p>${r.reviewReason || ap.d}</p></div></div>
    ${schedRows ? `<div class="rx-cuts">${schedRows}<div class="rx-cut rx-cut-q"><span>${tr('يوم الإقلاع', 'Quit day')}</span><i style="--w:0%"></i><b>${dateAr(r.quitAt)}</b></div></div>` : ''}
    ${r.approach !== 'abrupt' ? `<p class="rx-fine">${tr('خلال التخفيف سجّل كل وحدة بالتطبيق، وأجّل أول وحدة الصبح. وإذا قدرت توقف قبل الموعد، وقف.', 'While cutting down, log each one in the app and put off the first one of the morning. If you can stop before the date, stop.')}</p>` : ''}
    ${r.meds.length ? `<p class="rx-k">${tr('إيمتى تبلّش العلاج', 'When to start treatment')}</p>${list(r.meds, 'pill', '#e1261c')}` : ''}
    <p class="rx-fine">${ico('info', '#726c69', 14)} ${tr('يوم الإقلاع هو يوم وقف التدخين أو الفيب، مش نهاية استخدام البدائل؛ العلاج والمتابعة ممكن يستمروا بعده.', 'Quit day is the day you stop smoking or vaping, not the end of using replacements; treatment and follow-up can continue after it.')}</p>
  </section>

  <section data-pdf="half" class="rp-sec rx-slim">
    <div class="rx-title">${ico('pill', '#e1261c', 36)}<div><h3>${tr('أدوية بوصفة الدكتور', 'Prescription medicines')}</h3><p>${tr('الفارينكلين والسيتيسين بيخففوا الرغبة، والبوبروبيون بيخفف الانسحاب. معتمدين من منظمة الصحة العالمية، وبيحتاجوا وصفة ومتابعة. اسأل عنهم بعيادة الإقلاع', 'Varenicline and cytisine reduce cravings, and bupropion eases withdrawal. They are recommended by the World Health Organization and need a prescription and follow-up. Ask about them at a quit clinic')}${r.dep.level >= 2 || a.attempts === '3+' ? tr('، خصوصاً إنه اعتمادك عالي أو جرّبت قبل', ', especially since your dependence is high or you\'ve tried before') : ''}.</p></div></div>
  </section>

  <section class="rp-sec">
    <h3>${tr('رحلتك خطوة بخطوة', 'Your journey, step by step')}</h3>
    <ol class="rx-journey">${phaseHTML}</ol>
  </section>

  ${r.triggers.length ? `<section data-pdf="half" class="rp-sec">
    <h3>${tr('لحظاتك الصعبة وخطة لكل وحدة', 'Your hard moments, and a plan for each')}</h3>
    <div class="rx-tiles">${r.triggers.map((t) => `<div><span class="rx-tile-i">${ico(t.id, '#e1261c', 26)}</span><b>${t.label}</b><p>${Content.text('craving', t.id, t.plan)}</p></div>`).join('')}</div>
  </section>` : ''}

  <section data-pdf="half" class="rp-sec">
    <h3>${tr('شو ممكن تحس فيه', 'What you might feel')}</h3>
    <p class="rx-lead">${r.withdrawal.length ? tr('اللي حسّيت فيه بمحاولاتك قبل، وكيف تتعامل معه. كله مؤقت:', 'What you felt in your earlier attempts, and how to deal with it. It\'s all temporary:') : tr('أشهر أعراض الانسحاب، وكلها مؤقتة:', 'The most common withdrawal symptoms, all of them temporary:')}</p>
    <div class="rx-tiles rx-tiles-soft">${felt.map((w) => `<div><span class="rx-tile-i">${ico(w.id, '#7a4d12', 26)}</span><b>${w.label}</b><p>${w.tip}</p></div>`).join('')}</div>
  </section>

  ${env.length ? `<section data-pdf="half" class="rp-sec"><h3>${tr('محيطك', 'Your surroundings')}</h3><ul class="rx-env">${env.map(([i, t]) => `<li>${ico(i, '#1b1716', 22)}<span>${t}</span></li>`).join('')}</ul></section>` : ''}

  <section data-pdf="half" class="rp-sec">
    <h3>${tr('دافعك', 'Your motivation')}</h3>
    <div class="rx-mot">
      <div>${ring(r.importance, '#e1261c')}<span>${tr('قديش مهم إلك', 'How important it is to you')}</span></div>
      <div>${ring(r.confidence, '#e5a548')}<span>${tr('قديش واثق', 'How confident you are')}</span></div>
    </div>
    <p class="rx-lead">${r.motivation}</p>
    ${(a.reasons || []).length ? `<div class="chips-static">${a.reasons.map((x) => `<span>${esc(Object.hasOwn(REASONS, x) ? REASONS[x] : x)}</span>`).join('')}</div>` : ''}
  </section>

  ${r.safe.notes.length ? `<section data-pdf="half" class="rp-sec"><h3>${tr('ملاحظات صحية', 'Health notes')}</h3>${callout('note', '', list(r.safe.notes, 'info', '#7a4d12'))}</section>` : ''}

  ${refer.length ? `<section data-pdf="half" class="rp-sec rp-refer">
    <div class="rx-title">${ico('pin', '#e1261c', 36)}<div><h3>${tr('بنصحك تزور عيادة إقلاع', 'We advise you to visit a quit clinic')}</h3><p>${tr('العيادة بتعطيك متابعة، وممكن أدوية بوصفة. خذ معك هالتقرير.', 'The clinic gives you follow-up, and possibly prescription medicines. Take this report with you.')}</p></div></div>
    ${list(refer, 'check', '#e1261c')}
    <p class="rx-fine">${tr('قائمة عيادات وزارة الصحة المعتمدة بكل المحافظات موجودة بالتطبيق، بصفحة «خطتي».', 'The list of Ministry of Health-approved clinics in every governorate is in the app, on the “My plan” page.')}</p>
  </section>` : ''}

  <p class="rp-foot">${tr('خطة إرشادية مبنية على إرشادات منظمة الصحة العالمية، ومقاييس الاعتماد المعتمدة بعيادات الإقلاع، ومراجعات كوكرين. مش بديل عن استشارة الدكتور أو الصيدلاني.', 'A guidance plan based on World Health Organization guidelines, the dependence scales used in quit clinics, and Cochrane reviews. It is not a substitute for advice from a doctor or pharmacist.')}</p>`;
}

// ---------------------------------------------------------------- PDF
// Each block of the report is rendered to an image at a fixed width, then laid
// out on A4 pages so a section only splits when it is taller than a page.
const LIBS = {
  html2canvas: new URL('./vendor/html2canvas.js', import.meta.url).href,
  jspdf: new URL('./vendor/jspdf.js', import.meta.url).href,
};

function loadScript(src) {
  return new Promise((resolve, reject) => {
    const s = document.createElement('script');
    s.src = src;
    s.onload = resolve;
    s.onerror = () => reject(new Error(`could not load ${src}`));
    document.head.appendChild(s);
  });
}

export async function buildPDF(a) {
  if (!window.html2canvas) await loadScript(LIBS.html2canvas);
  if (!window.jspdf) await loadScript(LIBS.jspdf);
  await document.fonts.ready;

  const host = document.createElement('div');
  host.className = 'pdf-render';
  host.setAttribute('aria-hidden', 'true');
  host.innerHTML = `<article class="rp-doc">${reportHTML(a)}</article>`;
  document.body.appendChild(host);
  host.querySelectorAll('details[data-pdf-open]').forEach((d) => { d.open = true; });
  document.documentElement.classList.add('h2c');
  await Promise.all([...host.querySelectorAll('img')].map((im) => (im.complete ? null : new Promise((ok) => { im.onload = ok; im.onerror = ok; }))));

  try {
    const { jsPDF } = window.jspdf;
    const pdf = new jsPDF({ unit: 'mm', format: 'a4', orientation: 'portrait', compress: true });
    const PW = 210;
    const PH = 297;
    const M = 10;
    const W = PW - 2 * M;
    const GAP = 3;
    let y = M;

    // two half-width sections in a row share one line of the page
    const doc = host.querySelector('.rp-doc');
    for (const el of [...doc.children]) {
      const next = el.nextElementSibling;
      if (el.dataset.pdf === 'half' && next?.dataset.pdf === 'half' && el.parentElement === doc) {
        const pair = document.createElement('div');
        pair.className = 'rx-pair';
        el.before(pair);
        pair.append(el, next);
      }
    }
    // draw every block once, then find the largest size that fits the plan on two pages
    const blocks = [];
    for (const el of [...doc.children]) {
      const canvas = await window.html2canvas(el, { scale: 2, backgroundColor: '#ffffff', logging: false, useCORS: true });
      blocks.push({ canvas, h: canvas.height * (W / canvas.width) }); // height in mm at full width
    }
    const TARGET = 2;
    const usable = PH - 2 * M;
    const pagesAt = (k) => {
      let pages = 1;
      let used = 0;
      for (const b of blocks) {
        const h = b.h * k;
        if (used > 0 && used + h > usable) { pages++; used = 0; }
        used += h + GAP * k;
      }
      return pages;
    };
    let k = 1;
    if (pagesAt(1) > TARGET) {
      let lo = 0.5, hi = 1;
      for (let i = 0; i < 14; i++) { const mid = (lo + hi) / 2; if (pagesAt(mid) <= TARGET) lo = mid; else hi = mid; }
      k = lo; // never below half size: past that it takes a third page instead
    }
    const w = W * k;
    const x = M + (W - w) / 2;
    for (const b of blocks) {
      const h = b.h * k;
      if (y > M && y + h > PH - M) { pdf.addPage(); y = M; }
      if (h <= usable) {
        pdf.addImage(b.canvas.toDataURL('image/jpeg', 0.9), 'JPEG', x, y, w, h);
        y += h + GAP * k;
        continue;
      }
      // taller than a page: slice it across pages
      const mmPerPx = w / b.canvas.width;
      const slicePx = Math.floor(usable / mmPerPx);
      for (let top = 0; top < b.canvas.height; top += slicePx) {
        const part = document.createElement('canvas');
        part.width = b.canvas.width;
        part.height = Math.min(slicePx, b.canvas.height - top);
        part.getContext('2d').drawImage(b.canvas, 0, top, b.canvas.width, part.height, 0, 0, b.canvas.width, part.height);
        if (top > 0) { pdf.addPage(); y = M; }
        pdf.addImage(part.toDataURL('image/jpeg', 0.9), 'JPEG', x, y, w, part.height * mmPerPx);
        y += part.height * mmPerPx + GAP * k;
      }
    }

    const n = pdf.getNumberOfPages();
    for (let i = 1; i <= n; i++) {
      pdf.setPage(i);
      pdf.setFontSize(8);
      pdf.setTextColor(150);
      pdf.text(`${i} / ${n}`, PW / 2, PH - 5, { align: 'center' });
    }
    return pdf;
  } finally {
    host.remove();
    document.documentElement.classList.remove('h2c');
  }
}

export async function downloadPDF(a) {
  const pdf = await buildPDF(a);
  const d = new Date(a.assessedAt || Date.now());
  const p = (x) => String(x).padStart(2, '0');
  pdf.save(`tafiha-report-${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}.pdf`);
}

// first: the report right after making the plan. save: before there is an account (the button saves it).
const DL = tr('نزّل خطتك', 'Download your plan');
export function openReport(a, { first = false, save = false } = {}) {
  return new Promise((resolve) => {
    const root = document.createElement('div');
    root.className = 'report';
    root.setAttribute('role', 'dialog');
    root.setAttribute('aria-modal', 'true');
    root.setAttribute('aria-label', tr('تقريرك وخطتك', 'Your report and plan'));
    root.innerHTML = `
      <div class="rp-bar">
        <button class="btn btn-soft rp-pdf" type="button">${DL}</button>
        <button class="btn ${first ? 'btn-red' : 'btn-ink'} rp-done" type="button">${save ? tr('احفظ خطتي وابدأ', 'Save my plan and start') : first ? tr('ابدأ الخطة', 'Start the plan') : tr('سكّر', 'Close')}</button>
      </div>
      <article class="rp-doc">${reportHTML(a)}</article>`;
    document.body.appendChild(root);
    document.body.classList.add('rp-open');
    document.body.style.overflow = 'hidden';
    const close = () => {
      root.classList.add('leave');
      document.body.classList.remove('rp-open');
      document.body.style.overflow = '';
      setTimeout(() => root.remove(), 420);
      resolve();
    };
    root.querySelector('.rp-done').onclick = close;
    const pdfBtn = root.querySelector('.rp-pdf');
    pdfBtn.onclick = async () => {
      if (pdfBtn.disabled) return;
      pdfBtn.disabled = true;
      pdfBtn.textContent = tr('عم جهّز الملف…', 'Preparing the file…');
      try {
        await downloadPDF(a);
        pdfBtn.textContent = tr('نزل الملف ✓', 'Downloaded ✓');
      } catch (e) {
        pdfBtn.textContent = tr('ما زبط. تأكد من النت وجرّب كمان مرة', 'That didn\'t work. Check your internet connection and try again');
      }
      setTimeout(() => { pdfBtn.disabled = false; pdfBtn.textContent = DL; }, 3000);
    };
    root.addEventListener('keydown', (ev) => { if (ev.key === 'Escape' && !first) close(); });
    setTimeout(() => root.querySelector('.rp-done').focus({ preventScroll: true }), 60);
  });
}

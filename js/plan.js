// طفّيها — the intake assessment: dependence scores, safety checks and the personal plan.
//
// Scales:
//   Cigarettes: Fagerström Test for Nicotine Dependence (FTND; Heatherton et al., 1991), 0–10.
//               Heaviness of Smoking Index (HSI) = time to first cigarette + cigarettes/day, 0–6.
//   Vape:       Penn State Electronic Cigarette Dependence Index (Foulds et al., 2015), 0–20.
//   Argileh:    no validated scale is used here; an approximate index (frequency, session length,
//               dependence signs), labelled as approximate in the report.
// Treatment guidance follows WHO (2024) and NICE NG209, NRT product labels (patch step-down;
// 4 mg gum for a first cigarette within 30 minutes of waking, US label, or more than 20 a day,
// UK SmPC) and Cochrane reviews. It is guidance, not a prescription.

import { tr, EN } from './i18n.js';

const WEEK = 7 * 86400000;

// ---------------------------------------------------------------- scores
export function ftnd(a) {
  const cpd = Number(a.cig_perDay) || 0;
  const q1 = { 5: 3, 30: 2, 60: 1, more: 0 }[a.ftnd_ttfc] ?? 0;
  const q4 = cpd <= 10 ? 0 : cpd <= 20 ? 1 : cpd <= 30 ? 2 : 3;
  const score = q1 + (a.ftnd_forbidden ? 1 : 0) + (a.ftnd_hate === 'first' ? 1 : 0) + q4
    + (a.ftnd_morning ? 1 : 0) + (a.ftnd_ill ? 1 : 0);
  const band = score <= 2 ? 0 : score <= 4 ? 1 : score === 5 ? 2 : score <= 7 ? 3 : 4;
  const hsi = q1 + q4;
  return {
    score, max: 10, band,
    label: (EN ? ['Very low', 'Low', 'Moderate', 'High', 'Very high'] : ['منخفض جداً', 'منخفض', 'متوسط', 'عالي', 'عالي جداً'])[band],
    level: [0, 1, 2, 3, 3][band],
    hsi, hsiLabel: hsi <= 1 ? tr('منخفض', 'Low') : hsi <= 4 ? tr('متوسط', 'Moderate') : tr('عالي', 'High'),
  };
}

export function psecdi(a) {
  const times = { '0-4': 0, '5-9': 1, '10-14': 2, '15-19': 3, '20-29': 4, '30+': 4 }[a.vp_times] ?? 0;
  const first = { 5: 5, 15: 4, 30: 3, 60: 2, 120: 1, more: 0 }[a.vp_ttfu] ?? 0;
  const nights = a.vp_night ? ({ '0-1': 0, '2-3': 1, '4+': 2 }[a.vp_nights] ?? 0) : 0;
  const urge = { none: 0, mid: 1, high: 2 }[a.vp_urge] ?? 0;
  const score = times + first + (a.vp_night ? 1 : 0) + nights + (a.vp_hard ? 1 : 0) + (a.vp_crave ? 1 : 0)
    + urge + (a.vp_forbidden ? 1 : 0) + (a.vp_irritable ? 1 : 0) + (a.vp_anxious ? 1 : 0);
  const band = score <= 3 ? 0 : score <= 8 ? 1 : score <= 12 ? 2 : 3;
  return { score, max: 20, band, label: (EN ? ['Not dependent', 'Low', 'Moderate', 'High'] : ['بدون اعتماد', 'منخفض', 'متوسط', 'عالي'])[band], level: band };
}

export function argilehIndex(a) {
  const perWeek = Number(a.ar_perWeek) || 0;
  const freq = perWeek >= 7 ? 2 : perWeek >= 3 ? 1 : 0;
  const long = a.ar_minutes === 'long' ? 1 : 0;
  const signs = ['ar_alone', 'ar_first', 'ar_stopHard', 'ar_nervous', 'ar_priority'].filter((k) => a[k]).length;
  const score = freq + long + signs;
  const band = score <= 2 ? 0 : score <= 5 ? 1 : 2;
  return { score, max: 8, band, label: (EN ? ['Low', 'Moderate', 'High'] : ['منخفض', 'متوسط', 'عالي'])[band], level: [1, 2, 3][band], daily: perWeek >= 7 };
}

// ---------------------------------------------------------------- safety
export const CONDITIONS = [
  { id: 'cardiac_recent', label: tr('جلطة قلبية أو دماغية بآخر أسبوعين', 'A heart attack or stroke in the last two weeks'), block: true },
  { id: 'cardiac_unstable', label: tr('ذبحة صدرية مش مستقرة أو اضطراب نبض شديد', 'Unstable angina or a serious heart-rhythm disorder'), block: true },
  { id: 'bp', label: tr('ضغط عالي مش مضبوط', 'Uncontrolled high blood pressure') },
  { id: 'diabetes', label: tr('سكري', 'Diabetes') },
  { id: 'ulcer', label: tr('قرحة بالمعدة أو ارتجاع قوي', 'A stomach ulcer or severe reflux') },
  { id: 'skin', label: tr('مشاكل جلد (إكزيما أو صدفية)', 'Skin problems (eczema or psoriasis)') },
  { id: 'dentures', label: tr('طقم أسنان أو مشاكل بالفك', 'Dentures or jaw problems') },
  { id: 'mental', label: tr('حالة نفسية بتتعالج منها (اكتئاب، قلق...)', 'A mental health condition you\'re being treated for (depression, anxiety…)') },
];

export const MEDS = [
  { id: 'antipsychotic', label: tr('كلوزابين أو أولانزابين', 'Clozapine or olanzapine') },
  { id: 'theophylline', label: tr('ثيوفيلين (للربو)', 'Theophylline (for asthma)') },
  { id: 'insulin', label: tr('إنسولين أو أدوية سكري', 'Insulin or diabetes medicines') },
  { id: 'warfarin', label: tr('وارفارين (مميّع دم)', 'Warfarin (a blood thinner)') },
];

function safety(a) {
  const cond = a.conditions || [];
  const meds = a.meds || [];
  const stop = [];
  const notes = [];
  if (a.age === 'u18') stop.push(tr('عمرك أقل من 18: العلاج البديل بيكون بس بإشراف دكتور.', 'You\'re under 18: nicotine replacement should only be used under a doctor\'s supervision.'));
  if (a.pregnancy === 'pregnant') stop.push(tr('بالحمل: ترك الدخان من أهم الأشياء لصحتك وصحة الجنين، والعلاج البديل بيكون بس بعد ما تحكي مع دكتورتك.', 'In pregnancy: quitting smoking is one of the most important things for your health and your baby\'s, and nicotine replacement should only be used after you talk to your doctor.'));
  if (a.pregnancy === 'breastfeeding') stop.push(tr('بالرضاعة: احكي مع دكتورك قبل العلاج البديل، وغالباً بيفضّلوا الأنواع السريعة زي العلكة بعد الرضعة.', 'While breastfeeding: talk to your doctor before using nicotine replacement. Short-acting forms such as gum, taken just after a feed, are usually preferred.'));
  if (cond.includes('cardiac_recent') || cond.includes('cardiac_unstable')) stop.push(tr('عندك حالة قلب حديثة أو مش مستقرة: لا تبلّش أي علاج بديل قبل ما يشوفك دكتور.', 'You have a recent or unstable heart condition: don\'t start any nicotine replacement before a doctor sees you.'));
  if (cond.includes('bp')) notes.push(tr('الضغط مش مضبوط: خلّي دكتورك يتابعك وإنت عم تترك.', 'Uncontrolled blood pressure: have your doctor follow you up while you quit.'));
  if (cond.includes('diabetes')) notes.push(tr('السكري: راقب السكر أكتر أول أسابيع، لأن ترك الدخان والعلاج البديل ممكن يأثروا عليه.', 'Diabetes: check your blood sugar more often in the first weeks, because quitting and nicotine replacement can affect it.'));
  if (cond.includes('ulcer')) notes.push(tr('القرحة أو الارتجاع: العلكة ممكن تزيد الحرقة، فاللزقة غالباً أريح إلك.', 'Ulcer or reflux: gum can make heartburn worse, so the patch is usually easier on you.'));
  if (cond.includes('skin')) notes.push(tr('مشاكل الجلد: اللزقة ممكن تهيّج جلدك، فالعلكة أنسب.', 'Skin problems: the patch can irritate your skin, so gum suits you better.'));
  if (cond.includes('dentures')) notes.push(tr('طقم الأسنان أو الفك: العلكة ممكن تلزق أو توجع، فاللزقة أنسب.', 'Dentures or jaw: gum can stick or hurt, so the patch suits you better.'));
  if (cond.includes('mental')) notes.push(tr('الحالة النفسية: ترك الدخان بيحسّن المزاج على المدى البعيد، بس خبّر دكتورك إنك تارك، ولا توقف أدويتك.', 'Mental health: quitting smoking improves mood in the long run, but tell your doctor you\'re quitting, and don\'t stop your medicines.'));
  if (meds.length) notes.push(tr('ترك الدخان بيغيّر مستوى بعض الأدوية بالدم (منها اللي اخترتها). احكي مع دكتورك أو الصيدلاني ليراجعوا الجرعة أول ما تترك.', 'Quitting smoking changes the blood level of some medicines (including the ones you chose). Talk to your doctor or pharmacist so they can review the dose as soon as you quit.'));
  return { stop, notes, noPatch: cond.includes('skin'), noGum: cond.includes('dentures') };
}

// ---------------------------------------------------------------- treatment
// Nicotine patches aren't sold in Jordan right now (not at pharmacies, not at the Ministry's quit
// clinics), so no plan recommends them. Someone who already has patches keeps them: the app still
// follows nrt_now = patch/both. Old answers with nrt_pref patch/both stay valid and become gum.
export const PATCH_AVAILABLE = false;
const PATCH_OUT = tr('لزقات النيكوتين مش متوفرة حالياً بالأردن، لا بالصيدليات ولا بعيادات الإقلاع، فخطتك مبنية على علكة النيكوتين.', 'Nicotine patches aren\'t currently available in Jordan, neither at pharmacies nor at quit clinics, so your plan is built on nicotine gum.');

const GUM_ALONE = [
  { weeks: '1–6', text: tr('حبة كل ساعة لساعتين (تقريباً 8–12 حبة باليوم)', 'one piece every 1 to 2 hours (about 8–12 pieces a day)') },
  { weeks: '7–9', text: tr('حبة كل ساعتين لـ 4 ساعات', 'one piece every 2 to 4 hours') },
  { weeks: '10–12', text: tr('حبة كل 4 لـ 8 ساعات، وبعدين وقّفها', 'one piece every 4 to 8 hours, then stop') },
];

function treatment(a, dep, safe) {
  const products = a.products || [];
  const cig = products.includes('cig');
  const vape = products.includes('vape');
  const arg = products.includes('argileh');
  const cpd = Number(a.cig_perDay) || 0;
  const nic = Number(a.vp_nicotine) || 0;
  const arg_ = dep.argileh;

  // strong starting dose: >10 cigarettes/day, or equivalent dependence from vape/argileh
  const heavy = (cig && cpd > 10) || (vape && (dep.vape?.band >= 2 || nic >= 20)) || (arg && arg_?.daily && arg_?.band >= 1);
  // 4 mg gum when the first use is within 30 minutes of waking (label rule), or high dependence
  const early = (cig && ['5', '30'].includes(a.ftnd_ttfc)) || (vape && ['5', '15', '30'].includes(a.vp_ttfu));
  const gumMg = early || dep.level >= 3 || cpd > 20 ? 4 : 2;
  const patchSteps = heavy ? [{ mg: 21, weeks: 6 }, { mg: 14, weeks: 2 }, { mg: 7, weeks: 2 }] : [{ mg: 14, weeks: 6 }, { mg: 7, weeks: 2 }];

  const notes = [];
  const usingNrt = a.nrt_now && a.nrt_now !== 'none';
  let form = usingNrt ? a.nrt_now : a.nrt_pref || 'advise';
  // on a prescribed medicine, NRT only if they already use it or their doctor adds it
  if (a.rx && a.rx !== 'none' && !usingNrt) {
    return { form: 'none', notes: [tr('مع الدواء اللي كتبه الدكتور، ما بتحتاج علاج بديل إلا إذا نصحك فيه.', 'With the medicine your doctor prescribed, you don\'t need nicotine replacement unless they advise it.')], gumMg, patchSteps, gumSchedule: null, patchWeeks: 0, vapeTaper: false };
  }
  const socialOnly = arg && !cig && !vape && !arg_?.daily;

  if (form === 'advise') {
    if (dep.level <= 0) form = 'none';
    else if (socialOnly || !PATCH_AVAILABLE) form = 'gum';
    else if (dep.level >= 2) form = 'both';
    else form = heavy ? 'patch' : 'gum';
  }
  // asked for patches, or the advice would have used them: gum, with the reason
  const wantedPatch = !usingNrt && (form === 'patch' || form === 'both' || (a.nrt_pref === 'advise' && dep.level >= 1 && !socialOnly && (heavy || dep.level >= 2)));
  if (!PATCH_AVAILABLE && !usingNrt && (form === 'patch' || form === 'both')) form = 'gum';
  if (!PATCH_AVAILABLE && wantedPatch) notes.push(PATCH_OUT);
  if (form !== 'none' && socialOnly && form !== 'gum') {
    notes.push(tr('بما إنك ما بتشرب أرجيلة كل يوم، اللزقة اليومية مش ضرورية. العلكة وقت الرغبة بتكفي.', 'Since you don\'t smoke shisha every day, a daily patch isn\'t needed. Gum when a craving comes is enough.'));
    form = 'gum';
  }
  if (safe.noPatch && (form === 'patch' || form === 'both')) {
    notes.push(tr('بدّلنا اللزقة بالعلكة بسبب حالة الجلد.', 'We swapped the patch for gum because of your skin condition.'));
    form = 'gum';
  }
  let noFit = false;
  if (safe.noGum && (form === 'gum' || form === 'both')) {
    if (PATCH_AVAILABLE || a.nrt_now === 'patch' || a.nrt_now === 'both') {
      notes.push(tr('بدّلنا العلكة باللزقة بسبب الأسنان أو الفك. في كمان حبوب مص (lozenges) إذا توفرت.', 'We swapped the gum for the patch because of your teeth or jaw. Lozenges are another option if available.'));
      form = 'patch';
    } else {
      notes.push(tr('العلكة مش مناسبة مع طقم الأسنان أو مشاكل الفك، واللزقات مش متوفرة حالياً. اسأل عيادة الإقلاع أو الصيدلي عن حبوب المص أو أدوية الإقلاع اللي بوصفة طبية.', 'Gum isn\'t suitable with dentures or jaw problems, and patches aren\'t currently available. Ask a quit clinic or a pharmacist about lozenges or prescription stop-smoking medicines.'));
      form = 'none';
      noFit = true;
    }
  }
  if (dep.level >= 3 && form === 'patch') {
    notes.push(tr('اعتمادك عالي، والجمع بين لزقة وعلكة أقوى من نوع واحد. فكّر فيها.', 'Your dependence is high, and combining a patch with gum works better than one type alone. Consider it.'));
  }
  if (dep.level >= 3 && form === 'gum') {
    notes.push(tr('اعتمادك عالي: التزم بجدول العلكة كامل ولا تقصّر بعدد الحبات، واسأل عيادة الإقلاع عن الأدوية اللي بوصفة طبية، لأنها بتساعد أكتر مع الاعتماد العالي.', 'Your dependence is high: stick to the full gum schedule without cutting down the number of pieces, and ask a quit clinic about prescription medicines, which help more with high dependence.'));
  }
  if (form === 'none' && dep.level >= 1 && !noFit) {
    notes.push(tr('اخترت بدون علاج. تمام، بس العلاج البديل بيرفع فرصة النجاح بشكل واضح، والخيار موجود أي وقت.', 'You chose no treatment. That\'s fine, but nicotine replacement clearly raises your chances of success, and the option is there any time.'));
  }

  const out = { form, notes, gumMg, patchSteps, gumSchedule: null, patchWeeks: 0 };
  if (form === 'patch' || form === 'both') out.patchWeeks = patchSteps.reduce((s, x) => s + x.weeks, 0);
  if (form === 'gum') out.gumSchedule = socialOnly ? [{ weeks: tr('وقت الحاجة', 'As needed'), text: tr('حبة لما تجيك الرغبة أو قبل القعدة اللي بتتوقع فيها رغبة', 'one piece when a craving comes, or before a gathering where you expect one') }] : GUM_ALONE;
  if (form === 'both') out.gumSchedule = [{ weeks: tr('مع اللزقة', 'With the patch'), text: tr('حبة وقت الرغبة القوية بس، واللزقة بتغطي باقي اليوم', 'one piece only for strong cravings; the patch covers the rest of the day') }];
  out.vapeTaper = vape && nic > 0 && form === 'none';
  return out;
}

// ---------------------------------------------------------------- behaviour
export const TRIGGERS = [
  { id: 'coffee', label: tr('مع القهوة أو الشاي', 'With coffee or tea'), plan: tr('اشرب قهوتك بمكان جديد، وامسك الكاسة بالإيد اللي كنت تمسك فيها السيجارة، وخلّي جنبك مي.', 'Have your coffee somewhere new, hold the cup in the hand that used to hold the cigarette, and keep water next to you.') },
  { id: 'meal', label: tr('بعد الأكل', 'After eating'), plan: tr('قوم عن السفرة فوراً، اغسل سنانك أو امضغ علكة، وتمشّى 5 دقايق.', 'Get up from the table straight away, brush your teeth or chew gum, and walk for 5 minutes.') },
  { id: 'wake', label: tr('أول ما أصحى', 'Right after waking up'), plan: tr('اشرب كاسة مي قبل ما تقوم، غيّر ترتيب الصبح، وإذا بتستعمل علكة خلّيها جنب تختك.', 'Drink a glass of water before you get up, change your morning routine, and if you use gum, keep it by your bed.') },
  { id: 'friends', label: tr('مع الأصحاب', 'With friends'), plan: tr('خبّرهم إنك تارك قبل ما تطلع، اقعد بعيد عن اللي بيدخّنوا، وخلّي معك علكة.', 'Tell them you\'ve quit before you go out, sit away from the smokers, and keep gum with you.') },
  { id: 'stress', label: tr('بالتوتر والضغط', 'Under stress and pressure'), plan: tr('التدخين بريّح أعراض الانسحاب بس، مش التوتر نفسه. اضغط «عندي رغبة» وخذ 4 أنفاس عميقة.', 'Smoking only relieves withdrawal symptoms, not the stress itself. Tap “Craving” and take 4 deep breaths.') },
  { id: 'bored', label: tr('بالملل', 'When bored'), plan: tr('جهّز قائمة أشياء بتاخد 5 دقايق: مشي، رسالة لحدا، دوش، لعبة.', 'Make a list of things that take 5 minutes: a walk, a message to someone, a shower, a game.') },
  { id: 'car', label: tr('بالسيارة', 'In the car'), plan: tr('شيل الولاعة والطفّاية، نظّف ريحة السيارة، وحط جنبك علكة أو مكسرات.', 'Take out the lighter and the ashtray, get rid of the smell in the car, and keep gum or nuts next to you.') },
  { id: 'work', label: tr('بالشغل أو البريك', 'At work or on breaks'), plan: tr('غيّر مكان البريك، اطلع مع ناس ما بيدخّنوا، أو خلّيه مشي قصير.', 'Take your break somewhere else, go out with people who don\'t smoke, or make it a short walk.') },
  { id: 'phone', label: tr('عالتلفون', 'On the phone'), plan: tr('حط إشي بإيدك التانية وإنت عالتلفون: قلم، كرة ضغط، أو كاسة مي.', 'Hold something in your other hand while you\'re on the phone: a pen, a stress ball, or a glass of water.') },
  { id: 'night', label: tr('بالسهر', 'Staying up late'), plan: tr('أول أسبوعين نام بكير وخفّف السهرات الطويلة، لأنها من أكتر الأوقات اللي بيرجع فيها الناس.', 'For the first two weeks, sleep early and cut down on long nights out, because they\'re among the times people most often go back.') },
];

export const WITHDRAWAL = [
  { id: 'irritable', label: tr('عصبية', 'Irritability'), tip: tr('طبيعية وبتخف خلال 2–4 أسابيع. خبّر اللي حواليك إنك تارك.', 'It\'s normal and eases within 2–4 weeks. Tell the people around you that you\'re quitting.') },
  { id: 'anxiety', label: tr('قلق وتوتر', 'Anxiety and tension'), tip: tr('التنفس البطيء بيساعد، ومع الوقت القلق بيصير أقل من أيام التدخين.', 'Slow breathing helps, and over time the anxiety becomes less than it was when you smoked.') },
  { id: 'sleep', label: tr('قلة نوم', 'Poor sleep'), tip: tr('خفّف القهوة للنص، لأن جسمك بعد الترك بيصير يتأثر بالكافيين أكتر.', 'Cut your coffee by half, because after quitting your body becomes more sensitive to caffeine.') },
  { id: 'appetite', label: tr('زيادة أكل', 'Eating more'), tip: tr('طبيعي. جهّز سناك صحي ومي، وتحرّك شوي كل يوم.', 'That\'s normal. Keep healthy snacks and water ready, and move a little every day.') },
  { id: 'focus', label: tr('قلة تركيز', 'Poor concentration'), tip: tr('بيتحسن خلال أسبوعين لـ 4. قسّم شغلك لقطع صغيرة.', 'It improves within 2 to 4 weeks. Break your work into small pieces.') },
  { id: 'mood', label: tr('زعل أو اكتئاب', 'Low mood or depression'), tip: tr('إذا الزعل قوي أو طوّل، احكي مع دكتور. هاد مهم.', 'If the low mood is strong or lasts a long time, talk to a doctor. This matters.') },
  { id: 'cravings', label: tr('رغبة قوية', 'Strong cravings'), tip: tr('كل رغبة بتخلص خلال دقايق. اضغط «عندي رغبة» وخلّيها تعدّي.', 'Every craving passes within minutes. Tap “Craving” and let it pass.') },
];

export const REASONS = EN
  ? { health: 'My health', family: 'My family and children', money: 'Money', fitness: 'Fitness', smell: 'The smell and my teeth', freedom: 'Freedom from dependence', faith: 'My faith', baby: 'Pregnancy or children', doctor: 'My doctor\'s advice' }
  : { health: 'صحتي', family: 'عيلتي وولادي', money: 'المصاري', fitness: 'اللياقة', smell: 'الريحة والأسنان', freedom: 'الحرية من الاعتماد', faith: 'الدين', baby: 'الحمل أو الولاد', doctor: 'نصيحة الدكتور' };


// ---------------------------------------------------------------- how to quit
// Abrupt quitting with a set quit day is the NCSCT standard treatment. Gradual
// "reduce to quit" gives similar long-term results overall (Cochrane, Lindson 2019),
// though one large trial found abrupt quitting better than cutting down 75% over
// two weeks (Lindson-Hawley 2016). The two gradual schedules below follow that trial
// and the gradual approach in the varenicline label (50% by week 4, a further 50% by
// week 8, stopped by week 12).
export const APPROACHES = {
  abrupt: {
    t: tr('ترك مرة وحدة بيوم محدد', 'Stopping all at once on a set day'),
    d: tr('بتحدد يوم قريب، وبتوقف فيه تماماً. هاي الطريقة المعتمدة ببرنامج العلاج البريطاني (NCSCT)، والتجارب لقت نتيجتها أعلى أو مساوية للتدريجي.', 'You set a day soon and stop completely on it. This is the standard method in the UK treatment programme (NCSCT), and trials found its results better than or equal to cutting down gradually.'),
  },
  'gradual-short': {
    t: tr('تخفيف سريع خلال أسبوعين', 'Fast cut-down over two weeks'),
    d: tr('بتنزل لنص الكمية بأول أسبوع، ولربعها بالأسبوع التاني، وبتوقف تماماً بعد 14 يوم. نفس بروتوكول تجربة Lindson-Hawley (2016).', 'You go down to half the amount in the first week and to a quarter in the second, then stop completely after 14 days. The same protocol as the Lindson-Hawley trial (2016).'),
    days: 14,
  },
  'gradual-long': {
    t: tr('مسار الفارينكلين التدريجي بإشراف الطبيب', 'Gradual varenicline path, supervised by a doctor'),
    d: tr('خيار خاص لتدخين السجائر مع الفارينكلين الموصوف: تخفيض للنصف خلال 4 أسابيع، ولربع البداية خلال 8 أسابيع، والإقلاع بحلول الأسبوع 12. مش مدة إلزامية ولا جدول عام للفيب. التفاصيل الأسبوعية أهداف تنظيمية وليست وصفة طبية.', 'A special option for cigarette smokers on prescribed varenicline: cut down by half within 4 weeks, to a quarter of the starting amount within 8 weeks, and quit by week 12. It isn\'t a required length, nor a general schedule for vaping. The weekly details are organising targets, not a medical prescription.'),
    days: 84,
  },
};

// share of the starting amount allowed in each step
const STEPS = {
  'gradual-short': [{ days: 7, pct: 0.5 }, { days: 7, pct: 0.25 }],
  'gradual-long': [0.875, 0.75, 0.625, 0.5, 0.4375, 0.375, 0.3125, 0.25, 0.1875, 0.125, 0.0625, 0.0625].map((pct) => ({ days: 7, pct })),
};

// sessions a day, from the Penn State answer bands
const VAPE_TIMES = { '0-4': 3, '5-9': 7, '10-14': 12, '15-19': 17, '20-29': 25, '30+': 35 };
// nicotine strengths sold for refillable vapes, highest to lowest (mg/ml)
const NIC_LADDER = [50, 35, 20, 12, 6, 3, 0];

export function chooseApproach(a) {
  if (a.quitMode !== 'future') return 'abrupt';
  if (a.rx === 'cytisine') return 'abrupt'; // quit day must fall within the first 5 days
  if (a.approach === 'gradual-long' && allowsLongPlan(a)) return 'gradual-long';
  if (a.approach === 'gradual-short' && cigaretteOnly(a)) return 'gradual-short';
  // Confidence determines support needs, not a medically justified delay.
  return 'abrupt';
}

const cigaretteOnly = (a) => a.products?.length === 1 && a.products[0] === 'cig';
export const allowsLongPlan = (a) => cigaretteOnly(a) && a.rx === 'varenicline';

export function planReviewReason(a, now = Date.now()) {
  if (a.quitMode !== 'future') return '';
  const unsupported = (a.approach === 'gradual-long' && !allowsLongPlan(a))
    || (a.approach === 'gradual-short' && !cigaretteOnly(a));
  const oldAuto = (!a.approach || a.approach === 'advise')
    && Number(a.confidence ?? 5) <= 3 && a.quitAt > now
    && a.quitAt - (a.assessedAt || now) > 42 * 86400000;
  return unsupported || oldAuto
    ? tr('موعد خطتك القديمة بحاجة مراجعة: مدة 12 أسبوع مش توصية عامة، وجدول السجائر ما بنعمّمه على الفيب. تاريخك محفوظ بدون تغيير؛ أعد المقابلة لتأكيد وضعك ويوم الإقلاع.', 'The date in your older plan needs a review: a 12-week length isn\'t a general recommendation, and we don\'t apply the cigarette schedule to vaping. Your date is saved unchanged; retake the interview to confirm your situation and your quit day.') : '';
}

const startOfDay = (t) => { const d = new Date(t); d.setHours(0, 0, 0, 0); return d.getTime(); };

// the quit day a gradual plan arrives at (08:00 on the day after the last step)
export function gradualQuitAt(approach, startAt) {
  const days = APPROACHES[approach]?.days || 0;
  return startOfDay(startAt) + days * 86400000 + 8 * 3600000;
}

function baselines(a) {
  const p = a.products || [];
  const out = [];
  if (p.includes('cig')) out.push({ type: 'cig', unit: tr('سيجارة', 'cigarette'), unitPl: tr('سجاير', 'cigarettes'), per: 'day', base: Number(a.cig_perDay) || 0 });
  if (p.includes('vape')) out.push({ type: 'vape', unit: tr('مرة فيب', 'vape session'), unitPl: tr('مرات فيب', 'vape sessions'), per: 'day', base: VAPE_TIMES[a.vp_times] || 15 });
  if (p.includes('argileh')) out.push({ type: 'argileh', unit: tr('راس', 'shisha session'), unitPl: tr('روس', 'shisha sessions'), per: 'week', base: Number(a.ar_perWeek) || 0 });
  return out;
}

function nicStep(start, notch) {
  let i = NIC_LADDER.findIndex((n) => n <= start);
  if (i < 0) i = NIC_LADDER.length - 1;
  return NIC_LADDER[Math.min(NIC_LADDER.length - 1, i + notch)];
}

// weekly (or daily) allowances on the way to the quit day
export function reductionSchedule(a, approach, startAt) {
  if (!cigaretteOnly(a) || (approach === 'gradual-long' && !allowsLongPlan(a))) return [];
  const steps = STEPS[approach];
  if (!steps) return [];
  const bases = baselines(a);
  const refill = (a.products || []).includes('vape') && a.vp_kind !== 'disposable' && Number(a.vp_nicotine) > 0;
  let day = 0;
  return steps.map((st, i) => {
    const from = day;
    day += st.days;
    const targets = bases.map((b) => ({
      ...b,
      value: b.per === 'week' ? Math.ceil(b.base * st.pct) : Math.max(1, Math.ceil(b.base * st.pct)),
    }));
    // refillable vapes also step the liquid down one strength every 3 weeks on the long plan
    const nic = refill && approach === 'gradual-long' ? nicStep(Number(a.vp_nicotine), Math.floor(i / 3)) : null;
    return {
      index: i, from, to: day,
      fromAt: startOfDay(startAt) + from * 86400000,
      toAt: startOfDay(startAt) + day * 86400000,
      label: tr(`الأسبوع ${i + 1}`, `Week ${i + 1}`),
      pct: st.pct, targets, nic,
    };
  });
}

// "10 سجاير باليوم", "2 راس بالأسبوع" (Arabic plural for 3–10)
export const unitOf = (t) => (EN ? (t.value === 1 ? t.unit : t.unitPl) : t.value >= 3 && t.value <= 10 ? t.unitPl : t.unit);
export const targetText = (t) => `${t.value} ${unitOf(t)} ${t.per === 'week' ? tr('بالأسبوع', 'a week') : tr('باليوم', 'a day')}`;

export function stepAt(schedule, now = Date.now()) {
  return schedule.find((s) => now >= s.fromAt && now < s.toAt) || null;
}

// when each medicine starts relative to the quit day (doses are the prescriber's)
function medicines(a, approach, tx, blocked, future) {
  const rx = a.rx || 'none';
  const out = [];
  if (rx === 'varenicline') {
    out.push(approach === 'gradual-long'
      ? tr('الفارينكلين: بتبلّش فيه من أول يوم بالتخفيف، وبتكمّل 12 أسبوع بعد ما توقف (المجموع 24 أسبوع). الجرعات حسب وصفة الدكتور.', 'Varenicline: you start it on the first day of cutting down and continue for 12 weeks after you stop (24 weeks in total). Doses are as your doctor prescribes.')
      : tr('الفارينكلين: بتبلّش فيه قبل يوم الإقلاع بأسبوع، فيصير يوم الإقلاع هو اليوم الثامن من الدواء. الكورس 12 أسبوع، والجرعات حسب وصفة الدكتور.', 'Varenicline: you start it one week before your quit day, so your quit day is day 8 of the medicine. The course is 12 weeks, and doses are as your doctor prescribes.'));
  }
  if (rx === 'cytisine') out.push(tr('السيتيسين: الكورس 25 يوم، ولازم توقف تدخين بأول 5 أيام منه، فابدأ فيه قبل يوم الإقلاع بـ 4 أيام. الجرعات حسب الوصفة.', 'Cytisine: the course is 25 days, and you must stop smoking within its first 5 days, so start it 4 days before your quit day. Doses are as prescribed.'));
  if (rx === 'bupropion') out.push(tr('البوبروبيون: بتبلّش فيه قبل يوم الإقلاع بأسبوع لأسبوعين، والكورس 7 لـ 12 أسبوع حسب الوصفة.', 'Bupropion: you start it 1 to 2 weeks before your quit day, and the course is 7 to 12 weeks, as prescribed.'));
  if (!blocked && (tx.form === 'patch' || tx.form === 'both') && (approach !== 'abrupt' || future)) {
    out.push(tr('اللزقة: ابدأ فيها قبل يوم الإقلاع بأسبوعين وإنت لسّا عم تدخّن (تحميل مسبق)، وبيوم الإقلاع بتمشي على جدولها. مراجعة كوكرين 2023 لقت إن هالشي بيرفع فرصة النجاح.', 'The patch: start it two weeks before your quit day while you\'re still smoking (pre-loading), then follow its schedule from your quit day. A 2023 Cochrane review found this raises the chance of success.'));
  }
  if (!blocked && approach !== 'abrupt' && (tx.form === 'gum' || tx.form === 'both')) {
    out.push(tr('العلكة خلال التخفيف: خذ حبة بين السجاير لتطوّل المسافة بينهم، حسب نشرة العلكة، وبيوم الإقلاع بتمشي على جدولها.', 'Gum while cutting down: take a piece between cigarettes to stretch the gap between them, as the gum\'s leaflet says, then follow its schedule from your quit day.'));
  }
  return out;
}

export const SOURCES = EN ? [
  'NHS: How to quit vaping; cutting down according to response, without applying the cigarette schedule',
  'World Health Organization: clinical treatment guideline for tobacco cessation in adults (2024)',
  'UK National Institute for Health and Care Excellence (NICE): guideline NG209 on treating tobacco dependence',
  'UK National Centre for Smoking Cessation and Training (NCSCT): Standard Treatment Programme, and vaping cessation guidance',
  'Cochrane: doses and methods of nicotine replacement therapy (Theodoulou 2023)',
  'Cochrane: reduction versus abrupt cessation (Lindson 2019), and the Lindson-Hawley trial in Annals of Internal Medicine (2016)',
  'Cochrane: interventions for quitting vaping (Butler 2025), and for quitting waterpipe smoking (Asfar 2023)',
  'Official product information: nicotine gum and patch (UK SmPC), varenicline (FDA), cytisine (UK SmPC)',
  'Fagerström Test (Heatherton 1991), and the Penn State Electronic Cigarette Dependence Index (Foulds 2015)',
] : [
  'NHS: How to quit vaping؛ التخفيف حسب الاستجابة، بدون تعميم جدول السجائر',
  'منظمة الصحة العالمية: الإرشادات السريرية لعلاج الإدمان على التبغ عند البالغين (2024)',
  'المعهد الوطني البريطاني للصحة NICE: إرشاد NG209 لعلاج الاعتماد على التبغ',
  'المركز الوطني البريطاني لعلاج التدخين NCSCT: برنامج العلاج القياسي، وإرشاد الإقلاع عن الفيب',
  'كوكرين: جرعات وطرق العلاج البديل بالنيكوتين (Theodoulou 2023)',
  'كوكرين: التخفيف التدريجي للترك (Lindson 2019)، وتجربة Lindson-Hawley في Annals of Internal Medicine (2016)',
  'كوكرين: طرق الإقلاع عن الفيب (Butler 2025)، وطرق الإقلاع عن الأرجيلة (Asfar 2023)',
  'نشرات المنتجات الرسمية: علكة ولزقة النيكوتين (UK SmPC)، الفارينكلين (FDA)، السيتيسين (UK SmPC)',
  'مقياس فاغرستروم (Heatherton 1991)، ومقياس Penn State للسيجارة الإلكترونية (Foulds 2015)',
];

// ---------------------------------------------------------------- report
export function buildReport(a, now = Date.now()) {
  const products = a.products || [];
  const dep = {};
  if (products.includes('cig')) dep.cig = ftnd(a);
  if (products.includes('vape')) dep.vape = psecdi(a);
  if (products.includes('argileh')) dep.argileh = argilehIndex(a);
  dep.level = Math.max(0, ...Object.values(dep).map((d) => d.level));
  const safe = safety(a);
  const tx = treatment(a, dep, safe);

  const perDay = (products.includes('cig') ? (a.cig_perDay / a.cig_packSize) * a.cig_packPrice : 0)
    + (products.includes('vape') ? a.vp_price / Math.max(0.1, a.vp_days) : 0)
    + (products.includes('argileh') ? (a.ar_perWeek * a.ar_price) / 7 : 0);

  const triggers = (a.triggers || []).map((id) => TRIGGERS.find((t) => t.id === id)).filter(Boolean);
  const withdrawal = (a.withdrawal || []).map((id) => WITHDRAWAL.find((w) => w.id === id)).filter(Boolean);

  const imp = Number(a.importance ?? 5);
  const conf = Number(a.confidence ?? 5);
  let motivation;
  if (imp >= 7 && conf >= 7) motivation = tr('دافعك وثقتك عاليين، وهاد من أقوى المؤشرات على النجاح. يلا.', 'Your motivation and confidence are both high, which is one of the strongest signs of success. Let\'s go.');
  else if (conf < 5) motivation = tr('ثقتك لسّا قليلة، وهاد طبيعي خصوصاً بعد محاولات قبل. الثقة بتيجي بالخطوات الصغيرة، والعلاج البديل مع الدعم بيرفعوا فرصتك كتير.', 'Your confidence is still low, which is normal, especially after earlier attempts. Confidence comes with small steps, and nicotine replacement together with support raises your chances a lot.');
  else if (imp < 5) motivation = tr('الترك مش أولوية قوية عندك هلأ. ارجع لأسبابك وشوف قديش بتوفّر، وكل ما وضحت الفكرة بيسهل القرار.', 'Quitting isn\'t a strong priority for you right now. Go back to your reasons and look at how much you\'d save; the clearer the idea, the easier the decision.');
  else motivation = tr('عندك دافع منيح. كل يوم بتعدّيه بيرفع ثقتك أكتر.', 'Your motivation is good. Every day you get through builds your confidence further.');

  const attempts = a.attempts || '0';
  const refer = safe.stop.length > 0 || dep.level >= 3 || attempts === '3+' || (a.conditions || []).includes('mental') || conf < 4;

  const approach = chooseApproach(a);
  const startAt = a.assessedAt || now;
  const quitAt = approach !== 'abrupt' ? gradualQuitAt(approach, startAt) : (a.quitAt || now);
  const future = quitAt > now + 60000;
  const reviewReason = planReviewReason(a, now);
  const schedule = reviewReason ? [] : reductionSchedule(a, approach, startAt);
  const meds = medicines(a, approach, tx, safe.stop.length > 0, future);

  return {
    dep, safe, tx, perDay, triggers, withdrawal, motivation, refer, attempts, quitAt, future,
    importance: imp, confidence: conf, approach, startAt, schedule, meds: reviewReason ? [] : meds, reviewReason, sources: SOURCES,
  };
}

// the week of the plan we are in (1-based), or 0 before the quit day
export function planWeek(quitAt, now = Date.now()) {
  if (now < quitAt) return 0;
  return Math.floor((now - quitAt) / WEEK) + 1;
}

// which patch strength applies this week
export function patchStepFor(steps, week) {
  let w = 0;
  for (let i = 0; i < steps.length; i++) {
    w += steps[i].weeks;
    if (week <= w) return { ...steps[i], index: i, endsWeek: w };
  }
  return null;
}

export function gumStageFor(week) {
  if (week <= 0) return null;
  if (week <= 6) return GUM_ALONE[0];
  if (week <= 9) return GUM_ALONE[1];
  if (week <= 12) return GUM_ALONE[2];
  return null;
}

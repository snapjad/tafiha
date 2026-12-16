// طفّيها — the intake interview, like the first visit at a quit-smoking clinic.
// Questions are declared as data (items can depend on earlier answers) and shown one per screen.
import { unlock as unlockVoice } from './voice.js';
import { tr } from './i18n.js';
import { CONDITIONS, MEDS, TRIGGERS, WITHDRAWAL, chooseApproach, gradualQuitAt, allowsLongPlan } from './plan.js';

const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const YES = [[true, tr('آه', 'Yes')], [false, tr('لا', 'No')]];
const has = (k, v) => (a) => (a[k] || []).includes(v);
const is = (k, ...v) => (a) => v.includes(a[k]);

function toLocalInput(t) {
  const d = new Date(t);
  const p = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`;
}

const SECTIONS = [
  {
    title: tr('خلّينا نتعرّف عليك', 'Let’s get to know you'),
    sub: tr('هاي نفس الأسئلة اللي بتسألك ياها عيادة الإقلاع. جاوب بصراحة، وبالآخر بتاخد تقرير وخطة إلك إنت.', 'These are the same questions a quit clinic asks. Answer honestly, and at the end you get a report and a plan made for you.'),
    hero: true,
    items: [
      { type: 'text', id: 'name', label: tr('شو اسمك؟', 'What’s your name?'), placeholder: tr('اختياري', 'Optional') },
      { type: 'choice', id: 'age', label: tr('عمرك', 'Your age'), req: true, options: [['u18', tr('أقل من 18', 'Under 18')], ['18-24', '18–24'], ['25-34', '25–34'], ['35-44', '35–44'], ['45-54', '45–54'], ['55+', tr('55 وأكبر', '55 or older')]] },
      { type: 'choice', id: 'pregnancy', label: tr('في حمل أو رضاعة؟', 'Are you pregnant or breastfeeding?'), hint: tr('مهم لأمان العلاج البديل.', 'This matters for the safety of nicotine replacement.'), req: true, options: [['no', tr('لا، أو ما بينطبق', 'No, or not applicable')], ['pregnant', tr('حمل', 'Pregnant')], ['breastfeeding', tr('رضاعة', 'Breastfeeding')]] },
    ],
  },
  {
    title: tr('شو بتستعمل؟', 'What do you use?'),
    sub: tr('اختار كل اللي بتستعمله، ومن أرقامك بنحسب اعتمادك وتكلفتك.', 'Choose everything you use. From your numbers we work out your dependence and what it costs you.'),
    items: [
      { type: 'multi', id: 'products', req: true, cards: true, options: [['cig', tr('سجاير', 'Cigarettes'), tr('باكيت وسيجارة', 'Packs and single cigarettes')], ['vape', tr('فيب', 'Vape'), tr('ديسبوزبل، بودات أو ليكويد', 'Disposables, pods or e-liquid')], ['argileh', tr('أرجيلة', 'Shisha'), tr('راس وقعدة', 'Sessions')]] },
      { type: 'group', title: tr('السجاير', 'Cigarettes'), when: has('products', 'cig'), items: [
        { type: 'num', id: 'cig_perDay', label: tr('كم سيجارة باليوم؟', 'How many cigarettes a day?'), step: 1, value: 20 },
        { type: 'num', id: 'cig_packPrice', label: tr('سعر الباكيت (د.أ)', 'Price of a pack (JOD)'), step: 0.05, value: 2.85 },
        { type: 'num', id: 'cig_packSize', label: tr('كم سيجارة بالباكيت', 'Cigarettes in a pack'), step: 1, value: 20 },
      ] },
      { type: 'group', title: tr('الفيب', 'Vape'), when: has('products', 'vape'), items: [
        { type: 'choice', id: 'vp_kind', label: tr('النوع', 'Type'), req: true, options: [['disposable', tr('استعمال مرة', 'Disposable')], ['pod', tr('بودات', 'Pods')], ['liquid', tr('ليكويد', 'E-liquid')]] },
        { type: 'num', id: 'vp_price', label: tr('سعر الجهاز أو البود أو القنينة (د.أ)', 'Price of the device, pod or bottle (JOD)'), step: 0.25, value: 8 },
        { type: 'num', id: 'vp_days', label: tr('كم يوم بيخلص معك؟', 'How many days does one last you?'), step: 0.5, value: 4 },
        { type: 'num', id: 'vp_puffs', label: tr('كم سحبة مكتوب عليه؟', 'How many puffs are written on it?'), step: 100, value: 6000, when: is('vp_kind', 'disposable') },
        { type: 'choice', id: 'vp_nicotine', label: tr('تركيز النيكوتين (ملغ/مل)', 'Nicotine strength (mg/ml)'), hint: tr('مكتوب على العلبة. 5% = 50 ملغ/مل.', 'It’s written on the box. 5% = 50 mg/ml.'), req: true, options: [[0, '0'], [3, '3'], [6, '6'], [12, '12'], [20, '18–20'], [35, '30–35'], [50, tr('50 أو أكتر', '50 or more')], [-1, tr('مش عارف', 'I don’t know')]] },
      ] },
      { type: 'group', title: tr('الأرجيلة', 'Shisha'), when: has('products', 'argileh'), items: [
        { type: 'num', id: 'ar_perWeek', label: tr('كم راس بالأسبوع؟', 'How many shisha sessions a week?'), step: 1, value: 3 },
        { type: 'num', id: 'ar_price', label: tr('سعر الراس (د.أ)', 'Price of a session (JOD)'), step: 0.25, value: 3.5 },
        { type: 'choice', id: 'ar_minutes', label: tr('قديش بتطوّل القعدة؟', 'How long does a session last?'), req: true, options: [['short', tr('أقل من نص ساعة', 'Less than half an hour')], ['mid', tr('نص ساعة لساعة', 'Half an hour to an hour')], ['long', tr('أكتر من ساعة', 'More than an hour')]] },
      ] },
    ],
  },
  {
    title: tr('عن السجاير', 'About cigarettes'),
    sub: tr('مقياس فاغرستروم للاعتماد على النيكوتين، اللي بتستعمله عيادات الإقلاع.', 'The Fagerström Test for Nicotine Dependence, used by quit clinics.'),
    when: has('products', 'cig'),
    items: [
      { type: 'choice', id: 'ftnd_ttfc', label: tr('بعد ما تصحى، إيمتى بتدخّن أول سيجارة؟', 'After you wake up, how soon do you smoke your first cigarette?'), req: true, options: [['5', tr('خلال 5 دقايق', 'Within 5 minutes')], ['30', tr('6–30 دقيقة', '6–30 minutes')], ['60', tr('31–60 دقيقة', '31–60 minutes')], ['more', tr('بعد أكتر من ساعة', 'After more than an hour')]] },
      { type: 'choice', id: 'ftnd_forbidden', label: tr('بيصعب عليك ما تدخّن بأماكن ما بيسمحوا فيها بالتدخين؟ (مستشفى، طيارة، مكتب)', 'Do you find it hard not to smoke in places where it’s forbidden? (hospital, plane, office)'), req: true, options: YES },
      { type: 'choice', id: 'ftnd_hate', label: tr('أي سيجارة أصعب وحدة تتخلى عنها؟', 'Which cigarette would you hate most to give up?'), req: true, options: [['first', tr('أول وحدة الصبح', 'The first one in the morning')], ['other', tr('أي وحدة تانية', 'Any other one')]] },
      { type: 'choice', id: 'ftnd_morning', label: tr('بتدخّن أكتر بالساعات الأولى بعد ما تصحى من باقي اليوم؟', 'Do you smoke more in the first hours after waking than in the rest of the day?'), req: true, options: YES },
      { type: 'choice', id: 'ftnd_ill', label: tr('بتدخّن وإنت مريض ونايم بالتخت معظم النهار؟', 'Do you smoke when you’re so ill that you’re in bed most of the day?'), req: true, options: YES },
    ],
  },
  {
    title: tr('عن الفيب', 'About vaping'),
    sub: tr('مقياس Penn State للاعتماد على السيجارة الإلكترونية.', 'The Penn State Electronic Cigarette Dependence Index.'),
    when: has('products', 'vape'),
    items: [
      { type: 'choice', id: 'vp_times', label: tr('كم مرة باليوم بتستعمله؟', 'How many times a day do you use it?'), hint: tr('المرة الوحدة حوالي 15 سحبة أو 10 دقايق.', 'One time is about 15 puffs or 10 minutes.'), req: true, options: [['0-4', '0–4'], ['5-9', '5–9'], ['10-14', '10–14'], ['15-19', '15–19'], ['20-29', '20–29'], ['30+', tr('30 أو أكتر', '30 or more')]] },
      { type: 'choice', id: 'vp_ttfu', label: tr('بالأيام اللي بتقدر تستعمله براحتك، إيمتى أول مرة بعد ما تصحى؟', 'On days when you can use it freely, how soon after waking do you first use it?'), req: true, options: [['5', tr('0–5 دقايق', '0–5 minutes')], ['15', '6–15'], ['30', '16–30'], ['60', '31–60'], ['120', '61–120'], ['more', tr('أكتر من ساعتين', 'More than 2 hours')]] },
      { type: 'choice', id: 'vp_night', label: tr('بتصحى بالليل أحياناً لتسحب؟', 'Do you sometimes wake at night to vape?'), req: true, options: YES },
      { type: 'choice', id: 'vp_nights', label: tr('كم ليلة بالأسبوع تقريباً؟', 'About how many nights a week?'), req: true, when: is('vp_night', true), options: [['0-1', '0–1'], ['2-3', '2–3'], ['4+', tr('4 أو أكتر', '4 or more')]] },
      { type: 'choice', id: 'vp_hard', label: tr('بتستعمله لأنه صعب كتير تبطّله؟', 'Do you vape because it’s really hard to stop?'), req: true, options: YES },
      { type: 'choice', id: 'vp_crave', label: tr('بيجيك اشتياق قوي إلو؟', 'Do you get strong cravings for it?'), req: true, options: YES },
      { type: 'choice', id: 'vp_urge', label: tr('آخر أسبوع، قديش كانت الرغبة قوية؟', 'Over the past week, how strong were the urges?'), req: true, options: [['none', tr('ما في أو خفيفة', 'None or slight')], ['mid', tr('متوسطة أو قوية', 'Moderate or strong')], ['high', tr('قوية كتير', 'Very strong')]] },
      { type: 'choice', id: 'vp_forbidden', label: tr('بيصعب عليك ما تستعمله بأماكن ما بيسمحوا فيها فيه؟', 'Do you find it hard not to vape in places where it’s not allowed?'), req: true, options: YES },
      { type: 'choice', id: 'vp_irritable', label: tr('لما ما بتقدر تستعمله، بتصير عصبي أكتر؟', 'When you can’t vape, do you get more irritable?'), req: true, options: YES },
      { type: 'choice', id: 'vp_anxious', label: tr('ولما ما بتقدر، بتحس بتوتر أو قلق أو ما بتقدر تقعد؟', 'And when you can’t, do you feel nervous, restless or anxious?'), req: true, options: YES },
    ],
  },
  {
    title: tr('عن الأرجيلة', 'About shisha'),
    sub: tr('ما في مقياس عالمي موحّد للأرجيلة، فهاي أسئلة بتعطي مؤشر تقريبي لاعتمادك.', 'There’s no single international scale for shisha, so these questions give an approximate measure of your dependence.'),
    when: has('products', 'argileh'),
    items: [
      { type: 'choice', id: 'ar_alone', label: tr('بتشربها لحالك كمان، مش بس مع الناس؟', 'Do you also smoke it alone, not just with others?'), req: true, options: YES },
      { type: 'choice', id: 'ar_first', label: tr('بتدوّر عليها أول ما تفضى أو تصحى؟', 'Do you reach for it as soon as you’re free or wake up?'), req: true, options: YES },
      { type: 'choice', id: 'ar_stopHard', label: tr('حاولت تخففها أو تبطّلها وما قدرت؟', 'Have you tried to cut down or stop and couldn’t?'), req: true, options: YES },
      { type: 'choice', id: 'ar_nervous', label: tr('بتتوتر أو بتعصّب إذا ما قدرت تشربها بوقتها؟', 'Do you get tense or irritable if you can’t have it on time?'), req: true, options: YES },
      { type: 'choice', id: 'ar_priority', label: tr('بتقدّمها على أشياء تانية، أو بتصرف عليها بدل أشياء مهمة؟', 'Do you put it before other things, or spend on it instead of important things?'), req: true, options: YES },
    ],
  },
  {
    title: tr('محاولاتك قبل', 'Your earlier attempts'),
    sub: tr('كل محاولة قبل بتعلّمنا شو بيصعب عليك.', 'Every earlier attempt teaches us what you find hard.'),
    items: [
      { type: 'choice', id: 'attempts', label: tr('كم مرة حاولت تترك قبل؟', 'How many times have you tried to quit before?'), req: true, options: [['0', tr('ولا مرة', 'Never')], ['1-2', tr('مرة أو مرتين', 'Once or twice')], ['3+', tr('3 أو أكتر', '3 or more')]] },
      { type: 'multi', id: 'withdrawal', label: tr('شو الأعراض اللي حسّيت فيها؟', 'Which symptoms did you feel?'), when: (a) => a.attempts && a.attempts !== '0', options: WITHDRAWAL.map((w) => [w.id, w.label]) },
    ],
  },
  {
    title: tr('وين وإيمتى بتدخّن؟', 'Where and when do you smoke?'),
    sub: tr('هاي اللحظات اللي بدنا نجهّزلك إلها خطة.', 'These are the moments we’ll prepare a plan for.'),
    items: [
      { type: 'multi', id: 'triggers', label: tr('إيمتى أكتر إشي بتدخّن؟', 'When do you smoke the most?'), req: true, options: TRIGGERS.map((t) => [t.id, t.label]) },
      { type: 'multi', id: 'places', label: tr('وين؟', 'Where?'), options: [['home_in', tr('بالبيت جوّا', 'Indoors at home')], ['home_out', tr('بالبلكونة أو برّا البيت', 'On the balcony or outside the house')], ['car', tr('بالسيارة', 'In the car')], ['work', tr('بالشغل أو الجامعة', 'At work or university')], ['cafe', tr('بالكافيهات', 'In cafés')], ['friends', tr('عند الأصحاب', 'At friends’ places')]] },
      { type: 'choice', id: 'homeSmokers', label: tr('في حدا بيدخّن معك بالبيت؟', 'Does anyone at home smoke?'), req: true, options: YES },
      { type: 'choice', id: 'friends', label: tr('أصحابك المقرّبين؟', 'Your close friends?'), req: true, options: [['most', tr('أغلبهم بيدخّنوا', 'Most of them smoke')], ['some', tr('بعضهم', 'Some of them')], ['none', tr('ولا حدا', 'None of them')]] },
    ],
  },
  {
    title: tr('دافعك', 'Your motivation'),
    sub: tr('الدافع والثقة من أقوى الأشياء اللي بتحدد النجاح.', 'Motivation and confidence are among the strongest predictors of success.'),
    items: [
      { type: 'scale', id: 'importance', label: tr('من 0 لـ 10، قديش مهم عندك تترك هلأ؟', 'From 0 to 10, how important is it to you to quit now?'), req: true, low: tr('مش مهم', 'Not important'), high: tr('مهم كتير', 'Very important') },
      { type: 'scale', id: 'confidence', label: tr('ومن 0 لـ 10، قديش واثق إنك بتقدر؟', 'And from 0 to 10, how confident are you that you can?'), req: true, low: tr('مش واثق', 'Not confident'), high: tr('واثق كتير', 'Very confident') },
      { type: 'multi', id: 'reasons', label: tr('ليش بدك تترك؟', 'Why do you want to quit?'), req: true, options: [['health', tr('صحتي', 'My health')], ['family', tr('عيلتي وولادي', 'My family and children')], ['money', tr('المصاري', 'Money')], ['fitness', tr('الرياضة واللياقة', 'Sport and fitness')], ['smell', tr('الريحة والأسنان', 'The smell and my teeth')], ['freedom', tr('ما بدي أكون معتمد على إشي', 'I don’t want to depend on anything')], ['faith', tr('الدين', 'My faith')], ['baby', tr('حمل أو تخطيط للولاد', 'Pregnancy or planning for children')], ['doctor', tr('الدكتور نصحني', 'My doctor advised me')]] },
    ],
  },
  {
    title: tr('صحتك', 'Your health'),
    sub: tr('حتى نعرف شو الأنسب إلك. رحلتك بتنحفظ على جهازك وبتتزامن مع الخدمة عند توفر الاتصال. الحساب بيربطها بإيميلك.', 'So we know what suits you best. Your journey is saved on your device and syncs with the service when you’re online. Your account links it to your email.'),
    items: [
      { type: 'multi', id: 'conditions', label: tr('عندك أي من هدول؟', 'Do you have any of these?'), req: true, none: tr('ولا وحدة', 'None of these'), options: CONDITIONS.map((c) => [c.id, c.label]) },
      { type: 'multi', id: 'meds', label: tr('بتاخد أي من هالأدوية؟', 'Do you take any of these medicines?'), hint: tr('ترك الدخان بيغيّر مستواها بالدم.', 'Quitting smoking changes their level in your blood.'), req: true, none: tr('ولا واحد', 'None of these'), options: MEDS.map((m) => [m.id, m.label]) },
    ],
  },
  {
    title: tr('العلاج البديل', 'Nicotine replacement'),
    sub: tr('علكة النيكوتين بتعطيك نيكوتين بدون دخان، وبتخفف الانسحاب. (اللزقات مش متوفرة حالياً بالأردن.)', 'Nicotine gum gives you nicotine without smoke and eases withdrawal. (Patches aren’t currently available in Jordan.)'),
    items: [
      { type: 'choice', id: 'rx', label: tr('الدكتور كاتبلك دواء للترك؟', 'Has a doctor prescribed you a stop-smoking medicine?'), hint: tr('أدوية بوصفة طبية.', 'Prescription medicines.'), req: true, options: [['none', tr('لا', 'No')], ['varenicline', tr('فارينكلين (شامبكس)', 'Varenicline (Champix)')], ['cytisine', tr('سيتيسين', 'Cytisine')], ['bupropion', tr('بوبروبيون (زايبان)', 'Bupropion (Zyban)')]] },
      { type: 'choice', id: 'nrt_now', label: tr('بتستعمل هلأ علكة أو لزقات نيكوتين؟', 'Are you using nicotine gum or patches now?'), req: true, options: [['none', tr('لا', 'No')], ['gum', tr('علكة', 'Gum')], ['patch', tr('لزقات', 'Patches')], ['both', tr('الاتنين', 'Both')]] },
      { type: 'group', title: tr('العلكة', 'Gum'), when: is('nrt_now', 'gum', 'both'), items: [
        { type: 'choice', id: 'gum_mg', label: tr('التركيز', 'Strength'), req: true, options: [[2, tr('2 ملغ', '2 mg')], [4, tr('4 ملغ', '4 mg')]] },
        { type: 'num', id: 'gum_max', label: tr('الحد اليومي (مكتوب على العلبة)', 'Daily limit (written on the box)'), step: 1, value: 15 },
        { type: 'num', id: 'gum_price', label: tr('سعر العلبة (د.أ)', 'Price of a box (JOD)'), step: 0.25, value: 6 },
        { type: 'num', id: 'gum_count', label: tr('كم حبة بالعلبة', 'Pieces in a box'), step: 1, value: 30 },
      ] },
      { type: 'group', title: tr('اللزقات', 'Patches'), when: is('nrt_now', 'patch', 'both'), items: [
        { type: 'choice', id: 'patch_mg', label: tr('قوة اللزقة', 'Patch strength'), req: true, options: [[21, tr('21 ملغ · 24 ساعة', '21 mg · 24 hours')], [14, tr('14 ملغ · 24 ساعة', '14 mg · 24 hours')], [7, tr('7 ملغ · 24 ساعة', '7 mg · 24 hours')], [25, tr('25 ملغ · 16 ساعة', '25 mg · 16 hours')], [15, tr('15 ملغ · 16 ساعة', '15 mg · 16 hours')], [10, tr('10 ملغ · 16 ساعة', '10 mg · 16 hours')]] },
        { type: 'num', id: 'patch_price', label: tr('سعر العلبة (د.أ)', 'Price of a box (JOD)'), step: 0.25, value: 12 },
        { type: 'num', id: 'patch_count', label: tr('كم لزقة بالعلبة', 'Patches in a box'), step: 1, value: 7 },
      ] },
      { type: 'choice', id: 'nrt_pref', label: tr('شو بتحب تجرّب؟', 'What would you like to try?'), req: true, when: (a) => a.nrt_now === 'none' && (!a.rx || a.rx === 'none'), options: [['advise', tr('انصحني إنت', 'You advise me')], ['gum', tr('علكة', 'Gum')], ['none', tr('بدون علاج', 'No treatment')]] },
    ],
  },
  {
    title: tr('يوم الإقلاع', 'Quit day'),
    sub: tr('الأفضل تحدد يوم خلال أسبوعين، وتتجهّز قبله.', 'It’s best to set a day within two weeks and prepare before it.'),
    items: [
      { type: 'choice', id: 'quitMode', label: tr('وين إنت هلأ؟', 'Where are you now?'), req: true, cards: true, options: [['done', tr('تركت خلص', 'I’ve already quit')], ['future', tr('لسّا بدخّن، بدي أحدد يوم', 'I still smoke; I want to set a day')]] },
      { type: 'choice', id: 'when', label: tr('إيمتى طفّيت آخر وحدة؟', 'When did you put out your last one?'), req: true, when: is('quitMode', 'done'), options: [['now', tr('هلأ', 'Just now')], ['morning', tr('اليوم الصبح', 'This morning')], ['yesterday', tr('مبارح', 'Yesterday')], ['custom', tr('تاريخ تاني', 'Another date')]] },
      { type: 'date', id: 'pastDate', label: tr('التاريخ والساعة', 'Date and time'), when: (a) => a.quitMode === 'done' && a.when === 'custom', past: true },
      { type: 'choice', id: 'approach', label: tr('كيف بدك تتركها؟', 'How do you want to quit?'), hint: tr('حسب الأبحاث، الترك مرة وحدة نتيجته أعلى أو مساوية للتدريجي.', 'Research shows that stopping all at once works as well as or better than cutting down gradually.'), req: true, cards: true,
        when: (a) => a.quitMode === 'future' && a.rx !== 'cytisine',
        options: [['abrupt', tr('مرة وحدة بيوم محدد', 'All at once on a set day'), tr('بتختار موعد قريب وبتوقف فيه', 'You pick a date soon and stop on it')], ['gradual-short', tr('تخفيف سريع للسجائر', 'Fast cut-down for cigarettes'), tr('خيار أسبوعين: نص الكمية، بعدين ربعها، وبعدها إقلاع', 'A two-week option: half the amount, then a quarter, then quit')], ['gradual-long', tr('مسار الفارينكلين مع الطبيب', 'Varenicline path with your doctor'), tr('خيار حتى 12 أسبوع للسجائر مع الدواء الموصوف، مش مدة إلزامية', 'An option of up to 12 weeks for cigarettes with the prescribed medicine; not a required length')], ['advise', tr('انصحني', 'Advise me')]] },
      { type: 'date', id: 'futureDate', label: tr('يوم الإقلاع', 'Quit day'), hint: tr('كل ما كان اليوم أقرب، كان أسهل. اختار يوم خلال أسبوعين، والأحسن خلال أسبوع.', 'The sooner the day, the easier it is. Choose a day within two weeks, ideally within a week.'), when: (a) => a.quitMode === 'future' && chooseApproach(a) === 'abrupt', future: true },
    ],
  },
];

// ---------------------------------------------------------------- one question per screen
// Every item becomes its own screen; a group of numbers shares one screen.
// Single choices move on by themselves, so most answers are a single tap.
// every question there is, whatever the answers so far
export function everyQuestion() {
  const out = [];
  for (const sec of SECTIONS) {
    for (const it of sec.items) {
      if (it.type === 'text') continue;
      if (it.type === 'group') it.items.forEach((x) => out.push({ it: x, group: it.title, sec }));
      else out.push({ it, sec });
    }
  }
  return out;
}

// Answers the guide may pick up from what someone says in passing. Health, medicines, age and how
// to quit always get asked outright, because the plan's safety depends on them.
export const ASK_OUTRIGHT = new Set(['age', 'pregnancy', 'conditions', 'meds', 'rx', 'nrt_now', 'gum_mg', 'gum_max',
  'patch_mg', 'nrt_pref', 'quitMode', 'when', 'pastDate', 'futureDate', 'approach']);

// a quit day further than this cools off (most who picked a month away never came back)
const QUIT_MAX_DAYS = 14;

export function buildSteps(a) {
  const steps = [{ key: 'intro', intro: true }];
  for (const sec of SECTIONS) {
    if (sec.when && !sec.when(a)) continue;
    for (const it of sec.items) {
      if (it.type === 'text') continue;
      if (it.when && !it.when(a)) continue;
      if (it.type === 'group') {
        const live = it.items.filter((x) => !x.when || x.when(a));
        live.filter((x) => x.type !== 'num').forEach((x) => steps.push({ key: x.id, sec, group: it.title, items: [x] }));
        const nums = live.filter((x) => x.type === 'num');
        if (nums.length) steps.push({ key: nums.map((x) => x.id).join('+'), sec, group: it.title, items: nums, nums: true });
      } else {
        steps.push({ key: it.id, sec, items: [it] });
      }
    }
  }
  return steps;
}

// the answers a choice offers this person (some ways to quit only fit some products)
export function choiceOptions(it, a) {
  return it.options.filter(([v]) => it.id !== 'approach'
    || (v !== 'gradual-long' || allowsLongPlan(a))
    && (v !== 'gradual-short' || (a.products?.length === 1 && a.products[0] === 'cig')));
}

function stepper(it, a) {
  const v = a[it.id] ?? it.value;
  return `<div class="stepper" data-id="${it.id}" data-step="${it.step}">
    <span class="st-label">${it.label}</span>
    <div class="st-row">
      <button type="button" class="st-btn" data-d="1" aria-label="${tr('زيد', 'Increase')}">+</button>
      <input type="number" inputmode="decimal" min="0" step="${it.step}" name="${it.id}" value="${esc(v)}" aria-label="${it.label}">
      <button type="button" class="st-btn" data-d="-1" aria-label="${tr('نقّص', 'Decrease')}">−</button>
    </div>
  </div>`;
}

function control(step, a) {
  const it = step.items[0];
  if (step.nums) return `<div class="steppers">${step.items.map((x) => stepper(x, a)).join('')}</div>`;
  if (it.type === 'date') {
    const now = Date.now();
    const morning = (days) => { const d = new Date(now + days * 864e5); d.setHours(8, 0, 0, 0); return d.getTime(); };
    const def = it.future ? morning(3) : now;
    const lim = it.future ? `min="${toLocalInput(now)}" max="${toLocalInput(now + QUIT_MAX_DAYS * 864e5)}"` : `max="${toLocalInput(now)}"`;
    const input = `<input class="big-input" type="datetime-local" name="${it.id}" value="${toLocalInput(a[it.id] || def)}" ${lim}>`;
    if (!it.future) return input;
    // quick picks: tomorrow, in three days, in a week (the morning, 8:00)
    const picks = [[1, tr('بكرا', 'Tomorrow')], [3, tr('بعد 3 أيام', 'In 3 days')], [7, tr('بعد أسبوع', 'In a week')]];
    const chosen = a[it.id] || def;
    return `<div class="quick-days" role="group" aria-label="${tr('اختيار سريع', 'Quick picks')}">${picks.map(([d, l]) => `<button type="button" data-quick="${toLocalInput(morning(d))}" aria-pressed="${toLocalInput(morning(d)) === toLocalInput(chosen)}">${l}</button>`).join('')}</div>${input}`;
  }
  if (it.type === 'scale') {
    return `<div class="q-scale">${Array.from({ length: 11 }, (_, i) => `<button type="button" data-q="${it.id}" data-v="${i}" aria-pressed="${a[it.id] === i}" style="--v:${i}">${i}</button>`).join('')}</div>
      <div class="scale-ends"><span>${it.low}</span><span>${it.high}</span></div>`;
  }
  if (it.type === 'choice') {
    const options = choiceOptions(it, a);
    const yesno = options.length === 2 && typeof options[0][0] === 'boolean';
    const cls = yesno ? 'big-opts two' : options.length > 4 ? 'big-opts grid' : 'big-opts';
    return `<div class="${cls}" role="radiogroup">${options.map(([v, l, h]) =>
      `<button type="button" role="radio" data-q="${it.id}" data-v='${JSON.stringify(v)}' aria-checked="${a[it.id] === v}" aria-pressed="${a[it.id] === v}"><span class="t">${l}</span>${h ? `<span class="h">${h}</span>` : ''}</button>`).join('')}</div>`;
  }
  if (it.type === 'multi') {
    const cur = a[it.id] || [];
    const opts = [...it.options, ...(it.none ? [['__none', it.none]] : [])];
    return `<div class="${it.cards ? 'big-opts' : 'chip-opts'}">${opts.map(([v, l, h]) => {
      const on = v === '__none' ? (Array.isArray(a[it.id]) && !cur.length) : cur.includes(v);
      return `<button type="button" data-m="${it.id}" data-v="${v}" aria-pressed="${!!on}"><span class="t">${l}</span>${h ? `<span class="h">${h}</span>` : ''}</button>`;
    }).join('')}</div>`;
  }
  return '';
}

// the quit moment and the time of the interview, from the answers (shared with the spoken interview)
export function finalize(a) {
  const now = Date.now();
  if (a.quitMode === 'future') {
    const how = chooseApproach(a);
    a.quitAt = how === 'abrupt' ? a.futureDate : gradualQuitAt(how, now);
  }
  else if (a.when === 'now') a.quitAt = now;
  else if (a.when === 'morning') { const d = new Date(); d.setHours(8, 0, 0, 0); a.quitAt = Math.min(d.getTime(), now); }
  else if (a.when === 'yesterday') a.quitAt = now - 864e5;
  else a.quitAt = Math.min(a.pastDate || now, now);
  a.assessedAt = now;
  return a;
}

export function runAssessment(prev = {}, opts = {}) {
  return new Promise((resolve) => {
    const a = { ...prev };
    let idx = 0;
    let dir = 1;

    const root = document.createElement('div');
    root.className = 'onb';
    root.setAttribute('role', 'dialog');
    root.setAttribute('aria-modal', 'true');
    root.setAttribute('aria-label', tr('مقابلة الإقلاع', 'Quit interview'));
    root.innerHTML = `
      <div class="onb-top">
        <button class="onb-back" type="button" aria-label="${tr('رجوع', 'Back')}"><svg class="ico"><use href="#i-arrow" transform="rotate(180 12 12)"/></svg></button>
        <div class="onb-bar" aria-hidden="true"><i></i></div>
      </div>
      <div class="onb-body"></div>`;
    document.body.appendChild(root);
    document.body.style.overflow = 'hidden';
    const body = root.querySelector('.onb-body');
    root.querySelector('.onb-back').onclick = () => { if (idx > 0) { dir = -1; idx--; render(); } };

    function render() {
      const steps = buildSteps(a);
      idx = Math.min(idx, steps.length - 1);
      const step = steps[idx];
      root.querySelector('.onb-bar i').style.width = `${((idx + 1) / steps.length) * 100}%`;
      root.querySelector('.onb-back').style.visibility = idx === 0 ? 'hidden' : 'visible';
      const last = idx === steps.length - 1;
      let html;
      if (step.intro) {
        html = `
          ${opts.onHome
            ? `<a class="onb-hero lockup" href="./" data-home aria-label="${tr('طفّيها، البداية', 'Tafiha, home')}"><img class="lockup-icon" src="assets/brand/tafiha-icon-rounded.svg" alt="" width="72" height="72"><img class="wordmark" src="assets/brand/tafiha-logo-transparent-dark.svg" alt="" width="132" height="76"></a>`
            : `<div class="onb-hero lockup"><img class="lockup-icon" src="assets/brand/tafiha-icon-rounded.svg" alt="" width="72" height="72"><img class="wordmark" src="assets/brand/tafiha-logo-transparent-dark.svg" alt="${tr('طفّيها', 'Tafiha')}" width="132" height="76"></div>`}
          <h1 class="q-title">${tr('خلّينا نتعرّف عليك', 'Let\u2019s get to know you')}</h1>
          <p class="sub">${tr('نفس أسئلة عيادة الإقلاع، وبالآخر بتاخد تقرير وخطة إلك إنت.', 'The same questions a quit clinic asks, and at the end you get a report and a plan made for you.')}</p>
          <label class="field">${tr('اسمك', 'Your name')}<input name="name" value="${esc(a.name)}" maxlength="24" autocomplete="given-name" placeholder="${tr('اسمك الأول', 'Your first name')}" required aria-required="true"></label>
          <p class="onb-err" role="alert"></p>
          <div class="onb-actions">
            <button class="btn btn-red" data-next>${tr('يلا نبلّش', 'Let\u2019s start')}</button>
            ${opts.mentor ? `<button class="btn btn-ink" type="button" data-mentor>${tr('احكي مع مرشد طفّيها', 'Talk to the Tafiha mentor')}</button>` : ''}
            ${opts.onLogin ? `<button class="btn btn-line" type="button" data-login>${tr('عندي حساب، سجّل دخول', 'I have an account, sign in')}</button>` : ''}
          </div>`;
      } else {
        const it = step.items[0];
        const title = step.nums ? step.group : (it.label || step.sec.title);
        const auto = !step.nums && (it.type === 'choice' || it.type === 'scale');
        html = `
          ${(step.group && !step.nums ? step.group : step.sec.title) !== title ? `<p class="q-eyebrow">${step.group && !step.nums ? step.group : step.sec.title}</p>` : ''}
          <h1 class="q-title">${title}</h1>
          ${it.hint && !step.nums ? `<p class="q-hint">${it.hint}</p>` : ''}
          ${control(step, a)}
          <p class="onb-err" role="alert"></p>
          <div class="onb-actions">${auto && !last ? '' : `<button class="btn ${last ? 'btn-red' : 'btn-ink'}" data-next>${last ? tr('شوف تقريري', 'See my report') : tr('التالي', 'Next')}</button>`}</div>`;
      }
      body.innerHTML = `<div class="onb-step ${dir < 0 ? 'back' : ''}">${html}</div>`;
      wire(body.firstElementChild, step, last);
      root.scrollTop = 0;
    }

    function read(el) {
      el.querySelectorAll('input[name]').forEach((inp) => {
        if (inp.type === 'number') a[inp.name] = parseFloat(inp.value);
        else if (inp.type === 'datetime-local') a[inp.name] = new Date(inp.value).getTime();
        else a[inp.name] = inp.value.trim();
      });
    }

    function check(step) {
      if (step.intro) return (a.name || '').trim().length >= 2 ? '' : tr('اكتب اسمك، حتى نعرف شو نناديك.', 'Enter your name so we know what to call you.');
      for (const it of step.items) {
        if (it.type === 'num' && !(a[it.id] > 0)) return tr(`«${it.label}» لازم يكون أكبر من صفر.`, `“${it.label}” must be more than zero.`);
        if (it.type === 'date' && !Number.isFinite(a[it.id])) return tr('اختار التاريخ.', 'Choose the date.');
        if (it.type === 'date' && it.future && a[it.id] <= Date.now()) return tr('يوم الإقلاع لازم يكون بالمستقبل.', 'Quit day has to be in the future.');
        if (it.type === 'date' && it.future && a[it.id] > Date.now() + QUIT_MAX_DAYS * 864e5) return tr('اختار يوم خلال أسبوعين. اليوم البعيد بيخلّي الحماس يبرد.', 'Choose a day within two weeks. A far-off day lets your enthusiasm cool.');
        if (!it.req) continue;
        if ((it.type === 'choice' || it.type === 'scale') && a[it.id] === undefined) return tr('اختار جواب.', 'Choose an answer.');
        if (it.type === 'multi' && (!Array.isArray(a[it.id]) || (!it.none && !a[it.id].length))) return tr('اختار شي واحد على الأقل.', 'Choose at least one.');
      }
      return '';
    }

    // answers can add or remove later questions, so "last" is decided after reading them
    function next(el, step) {
      read(el);
      const err = check(step);
      if (err) { el.querySelector('.onb-err').textContent = err; return; }
      if (idx >= buildSteps(a).length - 1) { finish(); return; }
      dir = 1;
      idx++;
      render();
    }

    function wire(el, step, last) {
      el.addEventListener('click', (ev) => {
        const q = ev.target.closest('[data-quick]');
        if (q) {
          const inp = el.querySelector('input[type=datetime-local]');
          inp.value = q.dataset.quick;
          q.parentElement.querySelectorAll('button').forEach((x) => x.setAttribute('aria-pressed', String(x === q)));
          el.querySelector('.onb-err').textContent = '';
          return;
        }
        const st = ev.target.closest('.st-btn');
        if (st) {
          const box = st.closest('.stepper');
          const inp = box.querySelector('input');
          const stepV = parseFloat(box.dataset.step) || 1;
          const v = Math.max(0, Math.round(((parseFloat(inp.value) || 0) + stepV * Number(st.dataset.d)) * 100) / 100);
          inp.value = v;
          inp.classList.remove('bump');
          void inp.offsetWidth;
          inp.classList.add('bump');
          return;
        }
        const b = ev.target.closest('button[data-q], button[data-m]');
        if (!b) return;
        if (b.dataset.q) {
          a[b.dataset.q] = JSON.parse(b.dataset.v);
          b.parentElement.querySelectorAll('button').forEach((x) => {
            x.setAttribute('aria-pressed', String(x === b));
            if (x.getAttribute('role') === 'radio') x.setAttribute('aria-checked', String(x === b));
          });
          const stillLast = idx >= buildSteps(a).length - 1;
          if (!stillLast) setTimeout(() => next(el, step), 280);
          else if (!el.querySelector('[data-next]')) {
            el.querySelector('.onb-actions').innerHTML = `<button class="btn btn-red" data-next>${tr('شوف تقريري', 'See my report')}</button>`;
            el.querySelector('[data-next]').addEventListener('click', () => next(el, step));
          }
          return;
        }
        const id = b.dataset.m;
        let cur = Array.isArray(a[id]) ? [...a[id]] : [];
        if (b.dataset.v === '__none') cur = [];
        else cur = cur.includes(b.dataset.v) ? cur.filter((x) => x !== b.dataset.v) : [...cur, b.dataset.v];
        a[id] = cur;
        b.parentElement.querySelectorAll('button').forEach((x) => {
          x.setAttribute('aria-pressed', String(x.dataset.v === '__none' ? !cur.length : cur.includes(x.dataset.v)));
        });
        el.querySelector('.onb-err').textContent = '';
      });
      el.querySelector('[data-next]')?.addEventListener('click', () => next(el, step));
      el.querySelector('[data-login]')?.addEventListener('click', () => leave({ __login: true }));
      el.querySelector('[data-mentor]')?.addEventListener('click', () => { unlockVoice(); read(el); leave({ __mentor: true, name: (a.name || '').trim() }); });
      el.querySelector('[data-home]')?.addEventListener('click', (ev) => { ev.preventDefault(); leave({ __home: true }); });
      const nameInput = step.intro && el.querySelector('input[name="name"]');
      if (nameInput) {
        nameInput.addEventListener('keydown', (ev) => { if (ev.key === 'Enter') { ev.preventDefault(); next(el, step); } });
        nameInput.addEventListener('input', () => { el.querySelector('.onb-err').textContent = ''; });
      }
      setTimeout(() => (el.querySelector('input:not([type=number])') || el.querySelector('button[aria-pressed="true"], button[data-q], button[data-m], [data-next]'))?.focus({ preventScroll: true }), 60);
    }

    function leave(result) {
      root.classList.add('leave');
      document.body.style.overflow = '';
      setTimeout(() => root.remove(), 520);
      resolve(result);
    }

    function finish() { leave(finalize(a)); }

    render();
  });
}

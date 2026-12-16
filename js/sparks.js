// طفّيها — the home card that turns over every few seconds: one short tip, then one thing the
// person gains by quitting, and so on. Each visit starts where the last one stopped, so there is
// always something new to read. Texts are our own words; the facts follow WHO and the sources
// named in js/guide.js.

import { tr } from './i18n.js';

export const TIPS = [
  tr('الرغبة موجة: بتعلى وبتنزل خلال دقايق. استنّاها وبتعدّي.', 'A craving is a wave: it rises and falls within minutes. Wait it out and it passes.'),
  tr('اشرب كاسة مي على مهلك كل ما تيجيك الرغبة.', 'Sip a glass of water slowly whenever a craving comes.'),
  tr('خد عشر أنفاس عميقة وبطيئة. أسرع مهدّئ معك وين ما كنت.', 'Take ten deep, slow breaths. The quickest calmer you carry everywhere.'),
  tr('بعد الأكل قوم عن السفرة على طول وفرشي أسنانك.', 'After eating, get up from the table straight away and brush your teeth.'),
  tr('خلّي بجيبتك علكة بدون سكر أو مكسرات. نص السيجارة عادة بالإيد والتم.', 'Keep sugar-free gum or nuts in your pocket. Half of smoking is a habit of the hand and the mouth.'),
  tr('غيّر مكان قهوتك أو كاستك أول أسبوعين. الطقس القديم بيجيب السيجارة.', 'Change where you have your coffee, or your cup, for the first two weeks. The old ritual brings back the cigarette.'),
  tr('شيل المنفضة والولّاعة من السيارة، وحط مكانهم مي وعلكة.', 'Take the ashtray and lighter out of the car, and put water and gum in their place.'),
  tr('احكي لصاحب «أنا تارك». مسج واحد بيعدّي الموجة.', 'Tell a friend “I’ve quit”. One message gets you past the wave.'),
  tr('مشي عشر دقايق بيخفف الرغبة وبيروّق الأعصاب.', 'A ten-minute walk eases the craving and calms your nerves.'),
  tr('«سيجارة وحدة بس» هي أكتر جملة رجّعت ناس للدخان. لا تصدّقها.', '“Just one cigarette” is the sentence that has brought the most people back to smoking. Don’t believe it.'),
  tr('إذا زلّيت بسيجارة، ارمي الباقي وكمّل. زلّة مش نهاية.', 'If you slip and have a cigarette, throw the rest away and carry on. A slip is not the end.'),
  tr('خفّف القهوة والشاي من بعد العصر، نومك بيتحسّن.', 'Cut down on coffee and tea from the afternoon on, and your sleep improves.'),
  tr('اشغل وقت الملل قبل ما يجي: هواية، مشوار، شغلة مأجّلها.', 'Fill boring time before it arrives: a hobby, an outing, a job you’ve put off.'),
  tr('أول أسبوعين أصعب إشي. بعدهم كل يوم أسهل من اللي قبله.', 'The first two weeks are the hardest. After that, each day is easier than the one before.'),
  tr('العصبية أول كم يوم علامة إنه جسمك عم ينظف، مش إنك ضعيف.', 'Irritability in the first few days is a sign your body is clearing out, not that you’re weak.'),
  tr('ما تخلّي ولا سيجارة «للضيوف». اللي مش موجود ما بينشرب.', 'Don’t keep a single cigarette “for guests”. What isn’t there can’t be smoked.'),
  tr('افتكر أهم سبب خلّاك تترك، وخلّيه قدّامك كل يوم.', 'Remember the most important reason you quit, and keep it in front of you every day.'),
  tr('كافئ حالك كل كم يوم بإشي بتحبه. بتستاهل.', 'Reward yourself every few days with something you love. You deserve it.'),
  tr('الجوع الزايد طبيعي. خلّي حواليك فواكه وخضار ولبن.', 'Extra hunger is normal. Keep fruit, vegetables and yoghurt around you.'),
  tr('اكبس «عندي رغبة» وخلّي التطبيق يتنفّس معك ثلاث دقايق.', 'Tap “Craving” and let the app breathe with you for three minutes.'),
];

export const GAINS = [
  tr('بعد ٢٠ دقيقة بس من آخر سيجارة، نبضك وضغطك ببلّشوا ينزلوا.', 'Just 20 minutes after your last cigarette, your pulse and blood pressure start to come down.'),
  tr('بعد ١٢ ساعة، أول أكسيد الكربون بدمك بيرجع لمستواه الطبيعي.', 'After 12 hours, the carbon monoxide in your blood returns to its normal level.'),
  tr('خلال أسبوعين لثلاث شهور، دورتك الدموية بتتحسّن ورئتك بتشتغل أحسن.', 'Within two weeks to three months, your circulation improves and your lungs work better.'),
  tr('خلال شهر لتسع شهور، السعلة وضيق النفَس بيخفّوا.', 'Within one to nine months, coughing and shortness of breath ease.'),
  tr('بعد سنة، خطر مرض القلب عندك بينزل للنص مقارنة بالمدخّن.', 'After one year, your risk of heart disease is about half that of a smoker.'),
  tr('بعد عشر سنين، خطر سرطان الرئة بينزل لحوالي النص.', 'After ten years, your risk of lung cancer falls to about half.'),
  tr('اللي بيترك بعمر الثلاثين بيكسب حوالي عشر سنين من عمره.', 'Someone who quits at 30 gains about ten years of life.'),
  tr('حتى اللي بيترك بالستين بيكسب حوالي ثلاث سنين من عمره.', 'Even someone who quits at 60 gains about three years of life.'),
  tr('الأكل طعمه بيرجع، والروايح بترجع تنشمّ.', 'Food gets its taste back, and you can smell things again.'),
  tr('نفَسك وأواعيك وبيتك وسيارتك: كلهم بدون ريحة دخان.', 'Your breath, your clothes, your home and your car: all free of the smell of smoke.'),
  tr('بشرتك لونها بيتحسّن وأسنانك بتبطّل تصفرّ.', 'Your skin colour improves and your teeth stop yellowing.'),
  tr('طاقتك بتزيد، والدرج ما عاد يقطع نفَسك.', 'Your energy rises, and stairs no longer leave you out of breath.'),
  tr('مصاري الدخان بترجع لجيبتك كل يوم. شوف حصّالتك.', 'Your smoking money comes back to your pocket every day. Check your savings jar.'),
  tr('أولادك بيتنفّسوا هوا نظيف: ربو أقل والتهابات صدر وأذن أقل.', 'Your children breathe clean air: less asthma, and fewer chest and ear infections.'),
  tr('جروحك بتلتئم أسرع، وأي عملية بتتعافى منها أحسن.', 'Your wounds heal faster, and you recover better from any operation.'),
  tr('توترك نفسه بيقل، لأنه جسمك ما عاد يطلب نيكوتين كل ساعة.', 'Your stress itself goes down, because your body no longer asks for nicotine every hour.'),
  tr('نومك بيتحسّن وبتصحى أنشط.', 'Your sleep improves and you wake up more energetic.'),
  tr('بتصير حر: ما في إشي بيتحكّم بوقتك ومزاجك وطلعاتك.', 'You become free: nothing controls your time, your mood or your outings.'),
  tr('بتصير قدوة: أولادك اللي بيشوفوك تارك، فرصتهم يدخّنوا أقل.', 'You become a role model: children who see you quit are less likely to smoke.'),
  tr('كل يوم بدون دخان، صحتك كسبته وما حدا بياخده منك.', 'Every smoke-free day is a gain for your health that no one can take from you.'),
];

const LS = 'tafiha.spark';

// tip, gain, tip, gain…; n is a running count kept on the device
export function sparkAt(n) {
  const gain = n % 2 === 1;
  const list = gain ? GAINS : TIPS;
  return { kind: gain ? 'gain' : 'tip', label: gain ? tr('شو بتكسب', 'What you gain') : tr('نصيحة', 'Tip'), text: list[Math.floor(n / 2) % list.length] };
}

export function loadSpark() {
  try { const n = Number(localStorage.getItem(LS)); return Number.isInteger(n) && n >= 0 ? n : 0; } catch { return 0; }
}

export function saveSpark(n) {
  try { localStorage.setItem(LS, String(n % (2 * TIPS.length * GAINS.length))); } catch { /* starts from the first next time */ }
}

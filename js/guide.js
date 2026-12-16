// طفّيها — the quit guide: practical advice by topic, written in our own words from the sources
// below. General information, not a prescription: no doses, and anything medical points to a
// doctor or pharmacist.

import { tr } from './i18n.js';

export const SOURCES = tr('منظمة الصحة العالمية، مركز الحسين للسرطان (مكتب مكافحة السرطان)، مركز ميموريال سلون كيترينغ للسرطان، ومعهد تريمبوس الهولندي.', 'World Health Organization, King Hussein Cancer Center (Cancer Control Office), Memorial Sloan Kettering Cancer Center, and the Trimbos Institute (Netherlands).');

export const GUIDE = [
  {
    id: 'ready', title: tr('قبل يوم الإقلاع', 'Before quit day'),
    items: [
      [tr('حدّد يوم واكتبه', 'Set a day and write it down'), tr('اختار يوم خلال الأسبوعين الجايين، ويا ريت يكون يوم إله معنى عندك: عيد ميلادك، أول رمضان، ذكرى بتحبها. اكتبه واحكي لحالك: «بهاليوم بطفّيها».', 'Pick a day within the next two weeks, ideally one that means something to you: your birthday, the start of Ramadan, an anniversary you love. Write it down and tell yourself: “On this day, I quit.”')],
      [tr('اعرف ليش بدك تترك', 'Know why you want to quit'), tr('اختار أهم ثلاث أسباب إلك: صحتك، أولادك، مصاريك، نفَسك، ريحتك. خلّيهم قدّامك، لأنك رح ترجعلهم بكل لحظة صعبة.', 'Pick your three most important reasons: your health, your children, your money, your breath, your smell. Keep them in front of you, because you’ll come back to them in every hard moment.')],
      [tr('احكي للي حواليك', 'Tell the people around you'), tr('خبّر أهلك وأصحابك وزملاءك عن يومك. واطلب منهم طلبات واضحة: ما يدخنوا قدّامك، ما يعزموك على سيجارة، ويصبروا عليك أول كم يوم.', 'Tell your family, friends and colleagues about your day. And ask them for clear things: not to smoke in front of you, not to offer you a cigarette, and to be patient with you in the first few days.')],
      [tr('نظّف مكانك', 'Clear your space'), tr('ليلة يوم الإقلاع ارمي السجاير والولّاعات والمنافض، من البيت والسيارة والشغل وجيوب الأواعي. وما تخلّي إشي «للضيوف».', 'On the night before quit day, throw out cigarettes, lighters and ashtrays from your home, car, workplace and clothes pockets. And don’t keep anything “for guests”.')],
      [tr('جهّز بدائلك', 'Prepare your alternatives'), tr('فكّر بأهم ثلاث سجاير بيومك، واكتب شو رح تعمل بدال كل وحدة: مشي، دُش، كاسة مي، تلفون لصاحب.', 'Think of the three most important cigarettes of your day, and write down what you’ll do instead of each: a walk, a shower, a glass of water, a call to a friend.')],
      [tr('اطلب مساعدة مختص', 'Get help from a specialist'), tr('الدراسات بتقول إنه بس حوالي ٥ من كل ١٠٠ بينجحوا لحالهم بدون أي مساعدة. المشورة مع العلاج البديل بترفع فرصتك كتير. شوف «عيادات الإقلاع المعتمدة» بهالصفحة.', 'Studies say that only about 5 in every 100 people succeed on their own without any help. Counselling together with nicotine replacement raises your chances a lot. See “Official quit clinics” on this page.')],
      [tr('إذا جرّبت قبل وما زبطت', 'If you tried before and it didn’t work'), tr('هاي مش خسارة، هاي خبرة. اسأل حالك: شو اللي مشي منيح؟ شو اللي رجّعك؟ وشو رح تغيّر هالمرة؟', 'That isn’t a loss, it’s experience. Ask yourself: what went well? What brought you back? And what will you change this time?')],
    ],
  },
  {
    id: 'urge', title: tr('لحظة الرغبة', 'The moment of a craving'),
    items: [
      [tr('الرغبة موجة وبتعدّي', 'A craving is a wave, and it passes'), tr('الرغبة بتعلى وبتنزل خلال دقايق، حتى لو ما دخّنت. مهمتك بس تستنى لحد ما تنزل.', 'A craving rises and falls within minutes, even if you don’t smoke. Your only job is to wait until it drops.')],
      [tr('أربع خطوات', 'Four steps'), tr('استنى شوي وما تتحرك عليها. اشرب مي على مهلك. خد نفَس عميق وبطيء. واشغل حالك بإشي ثاني أو غيّر مكانك.', 'Delay a little and don’t act on it. Sip some water slowly. Take a deep, slow breath. And keep yourself busy with something else, or change where you are.')],
      [tr('اشغل إيديك وتمّك', 'Keep your hands and mouth busy'), tr('علكة بدون سكر، مسبحة، قلم، جزرة، مكسرات نيّة. نص السيجارة عادة بالإيد والتم.', 'Sugar-free gum, prayer beads, a pen, a carrot, raw nuts. Half of smoking is a habit of the hand and the mouth.')],
      [tr('احكي مع حدا', 'Talk to someone'), tr('ابعت مسج أو اتصل بحدا عارف إنك عم تترك. دقيقتين حكي بيعدّوا الموجة.', 'Send a message to, or call, someone who knows you’re quitting. Two minutes of talking gets you past the wave.')],
      [tr('اسأل حالك سؤال واحد', 'Ask yourself one question'), tr('«هل هالسيجارة بتستاهل أرجع للصفر عشانها؟» وافتكر: سيجارة وحدة «بس هالمرة» بتصحّي الإدمان من أول وجديد.', '“Is this cigarette worth going back to zero for?” And remember: one cigarette “just this once” wakes the addiction up all over again.')],
      [tr('استعمل الزر', 'Use the button'), tr('اكبس «عندي رغبة» بالتطبيق. بيتنفّس معك ثلاث دقايق وبيعطيك خطة للحظة نفسها.', 'Tap “Craving” in the app. It breathes with you for three minutes and gives you a plan for that very moment.')],
    ],
  },
  {
    id: 'withdrawal', title: tr('أعراض الانسحاب', 'Withdrawal symptoms'),
    intro: tr('الأعراض علامة إنه جسمك عم يتعوّد يعيش بدون نيكوتين. أقوى إشي بأول أسبوع وأسبوعين، وبعدها بتخف. ومش كل الناس بتحس فيها. بدائل النيكوتين بتخففها، اسأل الصيدلي أو الدكتور.', 'The symptoms are a sign that your body is getting used to living without nicotine. They are strongest in the first week or two, then they ease. Not everyone feels them. Nicotine replacement eases them; ask a pharmacist or doctor.'),
    items: [
      [tr('عصبية وتوتر', 'Irritability and tension'), tr('خبّر اللي حواليك إنها فترة وبتعدّي. امشي عشر دقايق، خد عشر أنفاس عميقة، واعمل إشي بتحبه. الرياضة أحسن دوا للتوتر.', 'Tell the people around you that it’s a phase and it will pass. Walk for ten minutes, take ten deep breaths, and do something you enjoy. Exercise is the best medicine for tension.')],
      [tr('صداع', 'Headaches'), tr('اشرب مي، ارتاح بمكان هادي، وخد دُش دافي. إذا احتجت مسكّن اسأل الصيدلي.', 'Drink water, rest somewhere quiet, and take a warm shower. If you need a painkiller, ask a pharmacist.')],
      [tr('صعوبة بالنوم', 'Trouble sleeping'), tr('خفّف القهوة والشاي من بعد العصر، وما تتعشى ثقيل ومتأخر. اترك التلفون ساعة قبل النوم. دُش دافي أو كتاب أو كاسة يانسون بيساعدوا.', 'Cut down on coffee and tea from the afternoon on, and don’t eat a heavy, late dinner. Put your phone away an hour before bed. A warm shower, a book or a cup of aniseed tea helps.')],
      [tr('قلة تركيز', 'Poor concentration'), tr('طبيعي أول كم يوم. قسّم شغلك لمهمات صغيرة، خد استراحات قصيرة، واكتب قائمة باللي عليك. وخفّف برنامجك شوي بهالأيام.', 'It’s normal for the first few days. Break your work into small tasks, take short breaks, and write a list of what you have to do. And lighten your schedule a little during these days.')],
      [tr('جوع زايد', 'Extra hunger'), tr('النيكوتين كان بيسكّر شهيتك. اشرب مي، وخلّي حواليك أكل خفيف صحي. شوف قسم «الأكل والوزن».', 'Nicotine used to suppress your appetite. Drink water, and keep light, healthy food around you. See the “Food and weight” section.')],
      [tr('إمساك', 'Constipation'), tr('اشرب مي كتير، كُل خضار وفواكه وحبوب كاملة، وامشي كل يوم.', 'Drink plenty of water, eat vegetables, fruit and whole grains, and walk every day.')],
      [tr('سعلة أو نشفان بالحلق', 'A cough or a dry throat'), tr('السعلة ممكن تزيد شوي بالأول لأنه رئتك عم تنظّف حالها، وبعدين بتخف. اشرب مي، ومصّ ملبّس بدون سكر.', 'The cough may get a little worse at first because your lungs are clearing themselves, then it eases. Drink water, and suck sugar-free sweets.')],
      [tr('تعب ودوخة', 'Tiredness and dizziness'), tr('نام منيح، اطلع شمّ هوا وامشي مشاوير قصيرة، وما تحمّل حالك فوق طاقتك أول أسبوع.', 'Sleep well, get some fresh air and take short walks, and don’t push yourself beyond your limits in the first week.')],
      [tr('حزن أو ضيقة', 'Sadness or low mood'), tr('اعمل إشي بتحبه واقعد مع ناس بتحبهم. بس إذا الحزن أو القلق قوي، أو مطوّل، أو مانعك تعيش يومك، راجع الدكتور وما تستنى.', 'Do something you enjoy and spend time with people you love. But if the sadness or anxiety is strong, lasts a long time, or stops you living your day, see a doctor and don’t wait.')],
    ],
  },
  {
    id: 'moments', title: tr('المواقف الصعبة', 'Hard situations'),
    items: [
      [tr('مع القهوة والشاي', 'With coffee and tea'), tr('غيّر الطقس: مكان ثاني، كاسة ثانية، أو بدّل القهوة بمشروب ثاني أول أسبوعين. واشربها وإيدك مشغولة بإشي.', 'Change the ritual: another place, another cup, or swap coffee for another drink for the first two weeks. And drink it with your hand busy holding something.')],
      [tr('بعد الأكل', 'After eating'), tr('قوم عن السفرة على طول. فرشي أسنانك، اغسل الصحون، أو امشي خمس دقايق.', 'Get up from the table straight away. Brush your teeth, wash the dishes, or walk for five minutes.')],
      [tr('بالسيارة', 'In the car'), tr('نظّف السيارة وشيل المنفضة والولّاعة. حط علكة ومي جنبك، وشغّل إشي تسمعه.', 'Clean the car and take out the ashtray and the lighter. Keep gum and water next to you, and put on something to listen to.')],
      [tr('مع الأصحاب المدخنين', 'With friends who smoke'), tr('أول كم أسبوع خفّف القعدات اللي كلها دخان، أو اقعد بمكان ممنوع فيه التدخين. احكيلهم من أول القعدة إنك تركت، وإذا اشتدّت الرغبة استأذن وامشي. بعد كم أسبوع بتصير أسهل بكتير.', 'For the first few weeks, cut down on smoky gatherings, or sit somewhere smoking isn’t allowed. Tell them at the start that you’ve quit, and if the craving gets strong, excuse yourself and leave. After a few weeks it gets much easier.')],
      [tr('وقت التوتر', 'When you’re stressed'), tr('السيجارة ما بتحل المشكلة. هي بس بتريّحك من توتر النيكوتين اللي هي نفسها عملته. جرّب نفَس عميق، مشي، أو احكي مع حدا.', 'A cigarette doesn’t solve the problem. It only relieves the nicotine tension that it caused in the first place. Try a deep breath, a walk, or talking to someone.')],
      [tr('وقت الملل', 'When you’re bored'), tr('املا وقتك قبل ما يفضى: هواية، رياضة، مشوار، شغلة بالبيت مأجّلها.', 'Fill your time before it empties: a hobby, exercise, an outing, a job at home you’ve been putting off.')],
      [tr('لما تكون مبسوط', 'When you’re happy'), tr('كتير ناس بيرجعوا بلحظة فرح: «بستاهل سيجارة». كافئ حالك بإشي ثاني. شوف قسم «كافئ حالك».', 'Many people go back in a happy moment: “I deserve a cigarette.” Reward yourself with something else. See the “Reward yourself” section.')],
      [tr('الأرجيلة والفيب', 'Shisha and vaping'), tr('مش بديل آمن. الأرجيلة دخان وتبغ، والفيب نيكوتين بيخلّي الإدمان شغّال. إذا بدك بديل، اسأل عن علكة النيكوتين.', 'They’re not a safe substitute. Shisha is smoke and tobacco, and vaping is nicotine that keeps the addiction going. If you want a substitute, ask about nicotine gum.')],
    ],
  },
  {
    id: 'food', title: tr('الأكل والوزن', 'Food and weight'),
    intro: tr('طبيعي تحس بجوع أكتر ويزيد وزنك شوي بعد الترك. مع أكل صحي وحركة، الزيادة بتضل قليلة، وفائدة الترك أكبر منها بكتير.', 'It’s normal to feel hungrier and gain a little weight after quitting. With healthy food and activity the gain stays small, and the benefit of quitting is far greater.'),
    items: [
      [tr('أكل خفيف بين الوجبات', 'Light snacks between meals'), tr('لبن، حبة فاكهة، خيار وجزر وبندورة، بيضة مسلوقة، كمشة مكسرات نيّة بدون ملح.', 'Yoghurt, a piece of fruit, cucumber, carrots and tomatoes, a boiled egg, a handful of raw unsalted nuts.')],
      [tr('المي أول إشي', 'Water first'), tr('كتير مرات اللي بتحسه جوع هو رغبة. اشرب كاسة مي واستنى خمس دقايق.', 'Often what feels like hunger is a craving. Drink a glass of water and wait five minutes.')],
      [tr('تحرّك كل يوم', 'Move every day'), tr('مشي ربع ساعة لنص ساعة باليوم بيخفف الرغبة، وبيحسّن مزاجك ونومك، وبيمسك وزنك.', 'Walking for 15 to 30 minutes a day eases cravings, improves your mood and sleep, and keeps your weight in check.')],
      [tr('انتبه للحلو', 'Watch the sweets'), tr('تمّك رح يطلب إشي بدال السيجارة. خلّي البديل علكة بدون سكر أو فاكهة، مش شوكولاتة وبسكوت.', 'Your mouth will want something in place of the cigarette. Make it sugar-free gum or fruit, not chocolate and biscuits.')],
    ],
  },
  {
    id: 'slip', title: tr('إذا دخّنت سيجارة', 'If you smoke a cigarette'),
    items: [
      [tr('ما خسرت كل إشي', 'You haven’t lost everything'), tr('سيجارة أو ثنتين زلّة، مش نهاية الطريق. الخطر إنك تحكي «خلص خربت» وتكمّل. ارمي الباقي وارجع من هاللحظة.', 'One or two cigarettes are a slip, not the end of the road. The danger is telling yourself “that’s it, I’ve blown it” and carrying on. Throw the rest away and start again from this moment.')],
      [tr('افهم شو صار', 'Understand what happened'), tr('وين كنت؟ مع مين؟ شو كان شعورك؟ ومن وين جبت السيجارة؟ اكتب الجواب، وجهّز خطة لنفس الموقف المرة الجاية.', 'Where were you? Who with? How were you feeling? And where did you get the cigarette? Write down the answer, and prepare a plan for the same situation next time.')],
      [tr('بلا جلد ذات', 'Don’t beat yourself up'), tr('ترك الدخان مهارة بتتعلّمها بالتكرار. معظم اللي تركوا جرّبوا أكتر من مرة قبل ما تزبط.', 'Quitting smoking is a skill you learn by repeating it. Most people who quit tried more than once before it worked.')],
      [tr('احكي وما تخبّي', 'Talk about it, don’t hide it'), tr('خبّر حدا بيدعمك أو الدكتور، وراجع إذا العلاج البديل ماشي عليه صح. وسجّل الزلّة بالتطبيق عشان خطتك تتعدّل.', 'Tell someone who supports you, or your doctor, and check that you’re using your nicotine replacement correctly. And log the slip in the app so your plan adjusts.')],
      [tr('إذا رجعت تدخّن كل يوم', 'If you’re back to smoking every day'), tr('حدّد يوم إقلاع جديد وما تأجّله كتير. وكل يوم بدون دخان عشته، صحتك كسبته.', 'Set a new quit day and don’t put it off too long. Every smoke-free day you lived was a gain for your health.')],
    ],
  },
  {
    id: 'myths', title: tr('صح ولا غلط', 'True or false'),
    items: [
      [tr('«فات الأوان، صرلي سنين بدخّن»', '“It’s too late, I’ve smoked for years”'), tr('غلط. جسمك ببلّش يتصلّح من أول عشرين دقيقة. حسب منظمة الصحة العالمية، اللي بيترك وهو بعمر الثلاثين بيكسب حوالي عشر سنين من عمره، وبالأربعين حوالي تسع، وبالخمسين حوالي ست، وبالستين حوالي ثلاث.', 'False. Your body starts to repair itself within the first twenty minutes. According to the World Health Organization, quitting at 30 gains you about ten years of life, at 40 about nine, at 50 about six, and at 60 about three.')],
      [tr('«أنا مريض أصلاً، شو رح يفرق»', '“I’m already ill, what difference will it make?”'), tr('غلط. اللي بيترك بعد جلطة قلبية بتنزل فرصة الجلطة الثانية عنده للنص. والترك بيخلّي العلاج والعمليات تنجح أكتر والجروح تلتئم أسرع.', 'False. Quitting after a heart attack cuts the chance of another one by half. And quitting makes treatments and operations more successful, and wounds heal faster.')],
      [tr('«سيجارة وحدة كل فترة ما بتأثر»', '“One cigarette now and then doesn’t matter”'), tr('غلط. حتى السيجارة المتباعدة بتخلّي جسمك معلّق بالنيكوتين.', 'False. Even an occasional cigarette keeps your body hooked on nicotine.')],
      [tr('«السيجارة بتروّق أعصابي»', '“Smoking calms my nerves”'), tr('غلط. هي بتريّحك من توتر نقص النيكوتين اللي هي سببه. بعد الترك التوتر نفسه بيقل.', 'False. It only relieves the tension of nicotine withdrawal, which it causes itself. After quitting, the tension itself goes down.')],
      [tr('«الترك سهل، بس بدها إرادة»', '“Quitting is easy, it just takes willpower”'), tr('غلط. هذا إدمان حقيقي، وطلب المساعدة مش ضعف. المشورة والعلاج البديل بيزيدوا فرصة النجاح.', 'False. This is a real addiction, and asking for help isn’t weakness. Counselling and nicotine replacement increase the chance of success.')],
      [tr('«دخاني بيضرّني أنا بس»', '“My smoking only harms me”'), tr('غلط. الدخان اللي بيتنفّسوه أولادك بيزيد عندهم الربو والتهابات الصدر والأذن. تركك حماية إلهم.', 'False. The smoke your children breathe in increases their asthma, chest infections and ear infections. Quitting protects them.')],
    ],
  },
  {
    id: 'reward', title: tr('كافئ حالك', 'Reward yourself'),
    intro: tr('كل يوم بدون دخان إنجاز حقيقي. المكافأة بتخلّي مخّك يربط الترك بإشي حلو، فما تستخسرها بحالك.', 'Every smoke-free day is a real achievement. A reward makes your brain link quitting with something good, so don’t hold back on treating yourself.'),
    items: [
      [tr('مكافآت صغيرة كل كم يوم', 'Small rewards every few days'), tr('أكلة بتحبها، فيلم أو مسلسل، دُش دافي طويل، مشوار حلو، قعدة مع صاحب، كتاب.', 'A meal you love, a film or a series, a long warm shower, a nice outing, time with a friend, a book.')],
      [tr('مكافأة كبيرة كل شهر', 'A big reward every month'), tr('حطّ توفيرك بالحصّالة لهدف واضح: رحلة، جهاز، هدية إلك أو لحدا بتحبه.', 'Put your savings in the savings jar towards a clear goal: a trip, a device, a gift for yourself or someone you love.')],
      [tr('تحدّي ٢٨ يوم', 'The 28-day challenge'), tr('علّم كل يوم بدون دخان. وقرّر من هلّق شو مكافأتك لما تكمّل ٢٨ يوم.', 'Mark every smoke-free day. And decide now what your reward will be when you complete 28 days.')],
      [tr('احتفل بالمحطات', 'Celebrate the milestones'), tr('أول يوم، أول أسبوع، أول شهر. خبّر اللي بيحبوك وخلّيهم يفرحوا معك.', 'The first day, the first week, the first month. Tell the people who love you and let them celebrate with you.')],
    ],
  },
];

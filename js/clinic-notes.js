// طفّيها — «من عيادة الإقلاع»: what the quit-smoking clinic hands out, rewritten in our own words.
// From the clinic's brochures and the Greater Amman Municipality's cards, collected on a real
// visit. General information, not a prescription.

import { tr } from './i18n.js';

export const SOURCE = tr('بروشورات عيادة الإقلاع عن التدخين، وبطاقات أمانة عمّان الكبرى للتوعية.', 'Brochures from the stop-smoking clinic, and the Greater Amman Municipality’s awareness cards.');

export const CLINIC_NOTES = [
  {
    id: 'visit', title: tr('زيارة العيادة', 'Visiting the clinic'),
    intro: tr('بالأردن في حوالي ٢٧ عيادة إقلاع عن التدخين، والخدمة فيها ببلاش. الزيارة بسيطة وما بدها تحضير.', 'Jordan has about 27 stop-smoking clinics, and the service is free. The visit is simple and needs no preparation.'),
    items: [
      [tr('شو بيصير بأول زيارة', 'What happens at the first visit'), tr('بيسجّلوا اسمك ومعلوماتك، وبيسألوك عن تدخينك: قديش، ومن أيمتى، وأول سيجارة بالصبح. بعدين الدكتور بيشرحلك شو بالسيجارة وليش بتضر، وبيعملولك فحص النَفَس.', 'They register your name and details, and ask about your smoking: how much, since when, and your first cigarette in the morning. Then the doctor explains what is in a cigarette and why it harms you, and they do a breath test.')],
      [tr('فحص أول أكسيد الكربون', 'The carbon monoxide test'), tr('بتنفخ بجهاز صغير بيقيس قديش في أول أكسيد الكربون بنَفَسك. تقريباً: تحت ٧ مستوى اللي ما بيدخّن، ومن ٧ لـ١٠ نص نص، وفوق ١٠ مستوى مدخّن. والأرقام بتختلف شوي من جهاز لجهاز.', 'You blow into a small device that measures how much carbon monoxide is in your breath. Roughly: below 7 is a non-smoker’s level, 7 to 10 is borderline, and above 10 is a smoker’s level. The numbers vary a little from device to device.')],
      [tr('ليش الفحص بيحمّس', 'Why the test is motivating'), tr('الرقم بينزل بسرعة: خلال يوم أو يومين من آخر سيجارة بتشوف الفرق. سجّل رقمك بكل زيارة، وشوفه وهو نازل.', 'The number drops fast: within a day or two of your last cigarette you see the difference. Record your number at every visit, and watch it go down.')],
      [tr('إذا ما دخّنت والرقم عالي', 'If you haven’t smoked and the number is high'), tr('في أشياء تانية بتعلّيه: صوبة غاز أو كاز بغرفة مسكّرة، قعدة مع مدخنين، أو دخان سيارات. افتح شباك وانت مشغّل الصوبة، لأنه هالغاز ما إله ريحة وخطير.', 'Other things raise it: a gas or kerosene heater in a closed room, sitting with smokers, or car exhaust. Open a window while the heater is on, because this gas has no smell and is dangerous.')],
      [tr('العلاج البديل', 'Nicotine replacement'), tr('العيادة ممكن تعطيك علكة أو لصقات نيكوتين ببلاش، وبتشرحلك كيف تستعملها. إذا أخدت علكة ببلاش، حط سعر العلبة صفر بإعدادات العلكة بطفّيها، حتى توفيرك يضل صح.', 'The clinic may give you nicotine gum or patches for free, and explain how to use them. If you got gum for free, set the box price to zero in Tafiha’s gum settings, so your savings stay accurate.')],
      [tr('خد تقريرك معك', 'Take your report with you'), tr('تقرير طفّيها بيعطي الدكتور صورة سريعة عن وضعك. وشوف «عيادات الإقلاع المعتمدة» حتى تلاقي أقرب عيادة إلك.', 'The Tafiha report gives the doctor a quick picture of your situation. And see “Official quit clinics” to find the clinic nearest to you.')],
    ],
  },
  {
    id: 'body', title: tr('شو بيصير لجسمك', 'What happens to your body'),
    intro: tr('من أول دقايق بعد آخر سيجارة، جسمك ببلّش يصلّح حاله:', 'From the first minutes after your last cigarette, your body starts to repair itself:'),
    items: [
      [tr('بعد ٢٠ دقيقة', 'After 20 minutes'), tr('ضغطك ونبضك بينزلوا، وإيديك وإجريك بيدفوا.', 'Your blood pressure and pulse come down, and your hands and feet warm up.')],
      [tr('بعد ٨ ساعات', 'After 8 hours'), tr('أول أكسيد الكربون بدمّك بيرجع لطبيعته، والأكسجين بيزيد.', 'The carbon monoxide in your blood returns to normal, and oxygen rises.')],
      [tr('بعد يوم', 'After one day'), tr('احتمال النوبة القلبية ببلّش يقل.', 'The chance of a heart attack starts to fall.')],
      [tr('بعد يومين', 'After two days'), tr('أعصابك بتتعوّد على غياب النيكوتين، والطعم والريحة ببلّشوا يرجعولك.', 'Your nerves adjust to the absence of nicotine, and your sense of taste and smell start to come back.')],
      [tr('بعد ٣ أيام', 'After 3 days'), tr('القصبات الهوائية بترتخي، والنَفَس بيصير أسهل.', 'Your airways relax, and breathing gets easier.')],
      [tr('من شهر لـ٣ شهور', 'From 1 to 3 months'), tr('الدورة الدموية بتتحسن، والرياضة والدرج بيصيروا أسهل.', 'Your circulation improves, and exercise and stairs get easier.')],
      [tr('من شهر لـ٩ شهور', 'From 1 to 9 months'), tr('السعلة واحتقان الجيوب والتعب وضيق النفَس بيخفّوا، وطاقتك بتزيد. والشعيرات الصغيرة بالقصبات بترجع تنمو، فرئتك بتصير تنظّف حالها وبتقاوم الالتهابات أحسن.', 'Coughing, sinus congestion, tiredness and shortness of breath ease, and your energy rises. The tiny hairs (cilia) in your airways grow back, so your lungs clean themselves and fight infection better.')],
      [tr('بعد ٥ سنين', 'After 5 years'), tr('خطر الجلطة الدماغية بينزل وبيقرب من خطر اللي عمره ما دخّن.', 'Your risk of stroke falls and approaches that of someone who has never smoked.')],
      [tr('بعد ١٠ سنين', 'After 10 years'), tr('خطر الوفاة بسرطان الرئة بينزل للنص، وبتقل سرطانات التم والحنجرة والمري والمثانة والكلى والبنكرياس.', 'Your risk of dying from lung cancer falls by half, and cancers of the mouth, throat, oesophagus, bladder, kidney and pancreas become less likely.')],
    ],
  },
  {
    id: 'harm', title: tr('ليش السيجارة بتضر', 'Why cigarettes harm you'),
    intro: tr('الدخان بيوصل لكل الجسم، فبيقدر يضر أي جزء فيه. بالدخان حوالي ٧٠٠٠ مادة كيميائية، منها ٦٩ معروف إنها بتسبب السرطان.', 'Smoke reaches the whole body, so it can harm any part of it. Smoke contains about 7,000 chemicals, 69 of which are known to cause cancer.'),
    items: [
      [tr('أمراض مزمنة', 'Chronic diseases'), tr('جلطة دماغية، ضعف نظر لحد العمى، التهاب اللثة، أمراض الرئة المزمنة والربو، التهاب رئوي، أمراض القلب، تصلّب الشرايين، تمزّق الشريان الأبهر، ضعف الخصوبة، وكسر الورك.', 'Stroke, loss of vision up to blindness, gum disease, chronic lung disease and asthma, pneumonia, heart disease, hardening of the arteries, aortic rupture, reduced fertility, and hip fracture.')],
      [tr('السرطان', 'Cancer'), tr('الرأس والرقبة، الرئة، الدم (اللوكيميا)، المعدة، الكلى، البنكرياس، القولون، المثانة، وعنق الرحم.', 'Head and neck, lung, blood (leukaemia), stomach, kidney, pancreas, colon, bladder, and cervix.')],
      [tr('على مظهرك', 'On your appearance'), tr('أسنان مصفرّة وريحة تم كريهة.', 'Yellowed teeth and bad breath.')],
      [tr('على تركيزك', 'On your concentration'), tr('التدخين بيأثر على التركيز والذاكرة، وعند الطلاب بيضعّف الدراسة.', 'Smoking affects concentration and memory, and in students it weakens their studies.')],
    ],
  },
  {
    id: 'withdrawal', title: tr('أعراض الانسحاب', 'Withdrawal symptoms'),
    intro: tr('هاي الأعراض طبيعية ومؤقتة. قوتها بتعتمد على قديش صرلك بتدخّن وقديش باليوم.', 'These symptoms are normal and temporary. How strong they are depends on how long you’ve smoked and how much a day.'),
    items: [
      [tr('بالنفسية', 'In your mind'), tr('رغبة قوية بالنيكوتين، عصبية، توتر، أرق، ضيقة أو اكتئاب، وضعف بالتركيز والذاكرة.', 'Strong cravings for nicotine, irritability, tension, insomnia, low mood or depression, and poorer concentration and memory.')],
      [tr('بالجسم', 'In your body'), tr('صداع، تعب وإرهاق، إمساك، وخز بالإيدين والإجرين، ونبض أبطأ من العادة.', 'Headaches, tiredness and fatigue, constipation, tingling in the hands and feet, and a slower pulse than usual.')],
      [tr('كيف تخففها', 'How to ease them'), tr('افتح «دليل الترك» وشوف قسم «أعراض الانسحاب»: لكل عرض نصيحة. وإذا الأعراض قوية، اسأل العيادة عن العلاج البديل.', 'Open the “Quitting guide” and see the “Withdrawal symptoms” section: there is advice for each symptom. And if the symptoms are strong, ask the clinic about nicotine replacement.')],
    ],
  },
  {
    id: 'mind', title: tr('الدعم النفسي', 'Emotional support'),
    intro: tr('نفسيتك مفتاح الترك. هاي ست مهارات بتنصح فيها العيادة:', 'Your state of mind is the key to quitting. Here are six skills the clinic recommends:'),
    items: [
      [tr('غيّر الفكرة', 'Change the thought'), tr('لاحظ الأفكار اللي بتطلع لحالها، متل «السيجارة بتروّقني». الحقيقة إنه التدخين بيزيد التوتر، مش بيقلله.', 'Notice the thoughts that pop up on their own, like “a cigarette calms me down”. The truth is that smoking increases stress, it doesn’t reduce it.')],
      [tr('الخطوات الأربع للرغبة', 'The four steps for a craving'), tr('أجّل عشر دقايق، تنفّس بعمق، اشرب مي، واعمل إشي تاني. لحد ما تعدّي الرغبة.', 'Delay for ten minutes, breathe deeply, drink water, and do something else, until the craving passes.')],
      [tr('راقب الرغبة', 'Watch the craving'), tr('تعامل مع الرغبة كموجة مؤقتة، وراقبها بدون ما تلوم حالك. وتنفّس من بطنك حتى يهدى القلق.', 'Treat the craving as a passing wave, and watch it without blaming yourself. And breathe from your belly until the anxiety settles.')],
      [tr('ارحم حالك', 'Be kind to yourself'), tr('إذا زلّيت، ما تجلد حالك. اعتبرها درس، واحكي مع حالك بكلام بيشجعك.', 'If you slip, don’t beat yourself up. Treat it as a lesson, and talk to yourself with encouraging words.')],
      [tr('اطلب الدعم', 'Ask for support'), tr('احكي مع أهلك وأصحابك، أو مع مختص نفسي، أو انضم لمجموعة دعم.', 'Talk to your family and friends, or to a mental health professional, or join a support group.')],
      [tr('ابني عادات جديدة', 'Build new habits'), tr('بدّل طقوس التدخين بأشياء حلوة: مشي، قراية، رياضة. وكافئ حالك على كل يوم بدون دخان.', 'Replace your smoking rituals with good things: walking, reading, exercise. And reward yourself for every smoke-free day.')],
    ],
  },
  {
    id: 'steps', title: tr('خطوات الترك', 'Steps to quitting'),
    items: [
      [tr('حدّد يوم قريب', 'Set a day soon'), tr('اختار تاريخ واضح وقريب. وإذا بدك تخفّف قبله، خفّف بالتدريج، بس خلّي يوم الترك الكامل ثابت.', 'Choose a clear date, soon. And if you want to cut down before it, cut down gradually, but keep the day you stop completely fixed.')],
      [tr('اكتب أسبابك', 'Write down your reasons'), tr('صحتك، مصاريك، عيلتك. وحط أهداف قصيرة، يوم بيوم، بدل ما تعدّ قديش ضايل.', 'Your health, your money, your family. And set short goals, day by day, instead of counting how long is left.')],
      [tr('اعرف أوقاتك', 'Know your moments'), tr('شو الأوقات والأماكن والمشاعر اللي بتخلّيك تدخّن؟ جهّز خطة بديلة لكل وحدة.', 'Which times, places and feelings make you smoke? Prepare an alternative plan for each one.')],
      [tr('نظّف كل إشي', 'Clear everything out'), tr('قبل اليوم، ارمي كل السجاير، وأولها اللي بالسيارة.', 'Before the day, throw away all your cigarettes, starting with the ones in the car.')],
      [tr('اطلب المساعدة', 'Ask for help'), tr('خبّر أهلك وأصحابك، وانضم لبرنامج إقلاع طبي. العيادة والعلاج البديل بيرفعوا فرصتك.', 'Tell your family and friends, and join a medical quit programme. The clinic and nicotine replacement raise your chances.')],
      [tr('بدّل السيجارة', 'Replace the cigarette'), tr('علكة، أكلة خفيفة، أو رياضة. وزيد الحركة ببرنامجك اليومي.', 'Gum, a light snack, or exercise. And add more movement to your daily routine.')],
      [tr('جمّع مصاري الدخان', 'Save your smoking money'), tr('حط حق السجاير على جنب، وكافئ حالك فيه بإشي بدك إياه. وهاد اللي بتعمله حصّالة طفّيها.', 'Put the cost of your cigarettes aside, and reward yourself with something you want. That’s what Tafiha’s savings jar does.')],
      [tr('بعد ما تترك', 'After you quit'), tr('نام منيح، كُل صحي، ابعد عن الأماكن اللي بتشجّعك، قعّد حالك مع ناس ما بيدخّنوا، تذكّر أسبابك، واحتفل بنجاحك.', 'Sleep well, eat healthily, stay away from places that tempt you, spend time with people who don’t smoke, remember your reasons, and celebrate your success.')],
    ],
  },
  {
    id: 'food', title: tr('الأكل', 'Food'),
    items: [
      [tr('اشرب مي كتير', 'Drink plenty of water'), tr('بتساعد جسمك يطرد النيكوتين، وبتخفف الرغبة.', 'It helps your body flush out nicotine, and eases cravings.')],
      [tr('فواكه وخضار', 'Fruit and vegetables'), tr('فيها فيتامين C ومضادات أكسدة، وبتخلّي طعم السيجارة أبشع.', 'They contain vitamin C and antioxidants, and make cigarettes taste worse.')],
      [tr('أكل خفيف صحي', 'Healthy snacks'), tr('مكسرات، جزر، أو علكة بدون سكر. بيشغلوا إيدك وتمّك.', 'Nuts, carrots, or sugar-free gum. They keep your hands and mouth busy.')],
      [tr('خفّف القهوة والسكر', 'Cut down on coffee and sugar'), tr('بيقللوا القلق، وبيبعدوك عن المواقف اللي بتذكّرك بالسيجارة.', 'It reduces anxiety, and keeps you away from moments that remind you of smoking.')],
    ],
  },
  {
    id: 'vape', title: tr('الفيب', 'Vaping'),
    intro: tr('الفيب جهاز بيسخّن سائل فيه نيكوتين ونكهات ومواد كيميائية، وبيحوّله لبخار بتسحبه. فيه بطارية، وسخّان، وخزّان للسائل، وفوهة.', 'A vape is a device that heats a liquid containing nicotine, flavourings and chemicals, and turns it into a vapour you inhale. It has a battery, a heater, a tank for the liquid, and a mouthpiece.'),
    items: [
      [tr('النيكوتين نفسه', 'Nicotine itself'), tr('بيعمل إدمان، وبيضر القلب والشرايين. والسوائل فيها مواد متل البروبيلين غلايكول والغليسرين، وهاي ممكن تهيّج الصدر.', 'It is addictive, and harms the heart and arteries. The liquids contain substances such as propylene glycol and glycerine, which can irritate the chest.')],
      [tr('على الرئة', 'On the lungs'), tr('ممكن يعمل التهاب قصبات وربو، وفي حالات مرض رئة مرتبط بالفيب.', 'It can cause bronchitis and asthma, and there are cases of vaping-associated lung injury.')],
      [tr('على الشباب', 'On young people'), tr('المراهق اللي بيفيّب بيزيد احتمال يصير يدخّن سجاير. والنيكوتين ممكن يأثر على نمو الدماغ بهالعمر.', 'A teenager who vapes is more likely to start smoking cigarettes. And nicotine can affect brain development at that age.')],
      [tr('على المدى الطويل', 'In the long term'), tr('الأبحاث لسّا شغّالة، بس في مخاوف من مشاكل صحية خطيرة. الفيب مش بديل آمن.', 'Research is still ongoing, but there are concerns about serious health problems. Vaping is not a safe substitute.')],
    ],
  },
  {
    id: 'others', title: tr('دخانك على غيرك', 'Your smoke and other people'),
    intro: tr('التدخين السلبي هو الدخان اللي بيتنفّسه اللي حواليك: من نَفَسك، ومن طرف السيجارة المولّعة. وفيه نفس المواد السامة والمسرطنة.', 'Second-hand smoke is the smoke the people around you breathe in: from your breath, and from the burning end of the cigarette. It contains the same toxic and cancer-causing substances.'),
    items: [
      [tr('على الحامل', 'On pregnant women'), tr('وزن المولود بيطلع أقل من ٢.٥ كيلو، وبيزيد خطر الإجهاض والولادة المبكرة والتشوهات وضعف رئتين الجنين.', 'The baby’s birth weight comes out under 2.5 kg, and the risk of miscarriage, premature birth, birth defects and weak foetal lungs rises.')],
      [tr('على المرضعة', 'On breastfeeding mothers'), tr('الالتهابات التنفسية بتزيد، والحليب بيقل.', 'Respiratory infections increase, and milk supply drops.')],
      [tr('على الأطفال', 'On children'), tr('ربو، التهابات أذن وصدر، أمراض قلب، مشاكل بالنمو، وزيادة خطر الموت المفاجئ للرضّع.', 'Asthma, ear and chest infections, heart disease, growth problems, and a higher risk of sudden infant death.')],
      [tr('على الكبار', 'On adults'), tr('أمراض تنفسية وقلب وجلطات، وسرطان رئة عند ناس عمرهم ما دخّنوا.', 'Respiratory and heart disease and strokes, and lung cancer in people who have never smoked.')],
      [tr('كيف تحميهم', 'How to protect them'), tr('ما تدخّن جوّا البيت ولا السيارة. ابعد عن الأماكن المسكّرة اللي فيها دخان. وأحسن حماية إلهم إنك تترك.', 'Don’t smoke inside the home or the car. Stay away from enclosed places with smoke. And the best protection for them is for you to quit.')],
    ],
  },
  {
    id: 'money', title: tr('المصاري', 'Money'),
    intro: tr('الدخان مش بس حق الباكيت. هاي كل الأشياء اللي بتدفعها، وكلها بترجعلك لما تترك:', 'Smoking isn’t just the price of the pack. Here is everything you pay for, and all of it comes back to you when you quit:'),
    items: [
      [tr('حق الدخان', 'The cost of smoking'), tr('مصروف يومي صغير بيكبر بسرعة على الشهر والسنة. اللي بيدخّن باكيت باليوم بيحس بالفرق من أول شهر.', 'A small daily expense that grows fast over a month and a year. Someone who smokes a pack a day feels the difference from the first month.')],
      [tr('الدكاترة والأدوية', 'Doctors and medicines'), tr('أمراض القلب والرئة والسرطان بتكلّف علاج وأدوية. الترك بيقلل هالمصاريف.', 'Heart disease, lung disease and cancer cost money in treatment and medicines. Quitting reduces these costs.')],
      [tr('التأمين الصحي', 'Health insurance'), tr('شركات تأمين كتير بتعطي غير المدخّن سعر أرخص.', 'Many insurance companies give non-smokers a cheaper price.')],
      [tr('الشغل', 'Work'), tr('المدخن بيمرض أكتر وبيغيب أكتر، وبيضيّع وقت باستراحات الدخان. بعد الترك بتزيد إنتاجيتك.', 'Smokers get ill more often and take more days off, and lose time on smoking breaks. After quitting, your productivity goes up.')],
      [tr('مصاريف صغيرة', 'Small expenses'), tr('تنظيف ريحة الدخان من الأواعي والبيت والسيارة.', 'Cleaning the smell of smoke out of your clothes, home and car.')],
      [tr('وين تحطها', 'Where to put it'), tr('رياضة، سفر، تعليم، هواية جديدة. حدّد هدف بحصّالة طفّيها، وشوف توفيرك وهو بيقرّبك منه.', 'Sport, travel, education, a new hobby. Set a goal in Tafiha’s savings jar, and watch your savings bring you closer to it.')],
    ],
  },
];

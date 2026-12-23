// طفّيها — the road up the stairs of the Arab world: one step for every smoke-free day, a country at every station.
// Only data and counting live here (tests/stations.test.mjs); js/home-stairs.js draws the page around them.
import { DAY, daysFloat, slipsNow, checkedToday } from './store.js';
import { tr, EN } from './i18n.js';

export const LAST = 365;

// day, id (the model and the picture), then country, landmark, town and one line in each language.
// `the` is the landmark's name inside an English sentence ("5 steps to the Treasury").
const ROAD = [
  [1, 'petra', ['الأردن', 'الخزنة', 'البترا', 'واجهة منحوتة بالصخر الوردي.'], ['Jordan', 'The Treasury', 'Petra', 'A façade carved into rose-red rock.'], 'the Treasury'],
  [3, 'quds', ['فلسطين', 'قبة الصخرة', 'القدس', 'قبة ذهبية فوق مبنى بثماني أضلاع.'], ['Palestine', 'Dome of the Rock', 'Jerusalem', 'A golden dome over an eight-sided building.'], 'the Dome of the Rock'],
  [7, 'baalbek', ['لبنان', 'أعمدة بعلبك', 'بعلبك', 'ستة أعمدة رومانية لسا واقفة.'], ['Lebanon', 'Columns of Baalbek', 'Baalbek', 'Six Roman columns, still standing.'], 'the columns of Baalbek'],
  [14, 'hama', ['سوريا', 'نواعير حماة', 'حماة', 'دواليب خشب بتدور على نهر العاصي.'], ['Syria', 'Norias of Hama', 'Hama', 'Wooden wheels turning on the Orontes River.'], 'the norias of Hama'],
  [21, 'samarra', ['العراق', 'الملوية', 'سامراء', 'مئذنة دربها بيلفّ حواليها من برّا.'], ['Iraq', 'Malwiya Minaret', 'Samarra', 'A minaret whose path winds around the outside.'], 'the Malwiya Minaret'],
  [30, 'kuwait', ['الكويت', 'أبراج الكويت', 'مدينة الكويت', 'ثلاثة أبراج على الخليج.'], ['Kuwait', 'Kuwait Towers', 'Kuwait City', 'Three towers on the Gulf.'], 'the Kuwait Towers'],
  [45, 'riyadh', ['السعودية', 'برج المملكة', 'الرياض', 'برج مفتوح من فوق، وجسر بيوصل بين طرفيه.'], ['Saudi Arabia', 'Kingdom Tower', 'Riyadh', 'A tower open at the top, with a bridge joining its two sides.'], 'Kingdom Tower'],
  [60, 'bahrain', ['البحرين', 'مركز التجارة العالمي', 'المنامة', 'برجين بينهم مراوح بتدور مع الهوا.'], ['Bahrain', 'World Trade Center', 'Manama', 'Two towers with wind turbines between them.'], 'the World Trade Center'],
  [75, 'doha', ['قطر', 'متحف الفن الإسلامي', 'الدوحة', 'مكعبات حجر فوق بعض، على البحر.'], ['Qatar', 'Museum of Islamic Art', 'Doha', 'Stone cubes stacked beside the sea.'], 'the Museum of Islamic Art'],
  [90, 'dubai', ['الإمارات', 'برج خليفة', 'دبي', 'أعلى برج بالعالم.'], ['The UAE', 'Burj Khalifa', 'Dubai', 'The tallest tower in the world.'], 'Burj Khalifa'],
  [105, 'nizwa', ['عُمان', 'قلعة نزوى', 'نزوى', 'قلعة ببرج مدوّر كبير.'], ['Oman', 'Nizwa Fort', 'Nizwa', 'A fort with one huge round tower.'], 'Nizwa Fort'],
  [120, 'sanaa', ['اليمن', 'دار الحجر', 'وادي ظهر', 'قصر مبني فوق صخرة.'], ['Yemen', 'Dar al-Hajar', 'Wadi Dhahr', 'A palace built on top of a rock.'], 'Dar al-Hajar'],
  [135, 'djibouti', ['جيبوتي', 'مسجد حمودي', 'مدينة جيبوتي', 'مئذنة بيضا بقلب المدينة.'], ['Djibouti', 'Hamoudi Mosque', 'Djibouti City', 'A white minaret in the heart of the city.'], 'Hamoudi Mosque'],
  [150, 'mogadishu', ['الصومال', 'مسجد فخر الدين', 'مقديشو', 'من أقدم مساجد مقديشو.'], ['Somalia', 'Fakhr al-Din Mosque', 'Mogadishu', 'One of the oldest mosques in Mogadishu.'], 'Fakhr al-Din Mosque'],
  [165, 'moroni', ['جزر القمر', 'مسجد الجمعة القديم', 'موروني', 'أقواس بيضا على المينا.'], ['The Comoros', 'Old Friday Mosque', 'Moroni', 'White arches beside the harbour.'], 'the Old Friday Mosque'],
  [180, 'meroe', ['السودان', 'أهرامات مروي', 'مروي', 'أهرامات رفيعة بقلب الصحرا.'], ['Sudan', 'Pyramids of Meroë', 'Meroë', 'Slender pyramids in the heart of the desert.'], 'the Pyramids of Meroë'],
  [210, 'giza', ['مصر', 'الأهرامات وأبو الهول', 'الجيزة', 'عمرهم أكثر من أربعة آلاف سنة.'], ['Egypt', 'Pyramids and Sphinx', 'Giza', 'More than four thousand years old.'], 'the Pyramids and the Sphinx'],
  [240, 'leptis', ['ليبيا', 'قوس سبتيموس سيفيروس', 'لبدة الكبرى', 'قوس مفتوح من أربع جهات.'], ['Libya', 'Arch of Septimius Severus', 'Leptis Magna', 'An arch open on four sides.'], 'the Arch of Septimius Severus'],
  [270, 'eljem', ['تونس', 'مسرح الجم', 'الجم', 'مدرّج روماني بثلاث طوابق أقواس.'], ['Tunisia', 'Amphitheatre of El Jem', 'El Jem', 'A Roman amphitheatre with three tiers of arches.'], 'the amphitheatre of El Jem'],
  [300, 'algiers', ['الجزائر', 'مقام الشهيد', 'الجزائر العاصمة', 'ثلاث سعفات نخل بيلتقوا فوق.'], ['Algeria', 'Martyrs’ Memorial', 'Algiers', 'Three palm fronds that meet at the top.'], 'the Martyrs’ Memorial'],
  [330, 'fes', ['المغرب', 'باب بوجلود', 'فاس', 'باب المدينة القديمة، مغطّى بالزليج.'], ['Morocco', 'Bab Bou Jeloud', 'Fes', 'The gate to the old city, covered in zellij tiles.'], 'Bab Bou Jeloud'],
  [365, 'chinguetti', ['موريتانيا', 'مسجد شنقيط', 'شنقيط', 'مئذنة حجر بنص الصحرا.'], ['Mauritania', 'Chinguetti Mosque', 'Chinguetti', 'A stone minaret in the middle of the desert.'], 'Chinguetti Mosque'],
];

// the pattern painted on each country's steps: assets/stairs/craft/<number>.webp (from stairs/src/lands.ts)
const CRAFT = [0, 0, 1, 2, 2, 3, 3, 3, 6, 3, 6, 7, 4, 6, 4, 7, 7, 1, 2, 2, 2, 7];

const lil = (name) => (name.startsWith('ال') ? `لل${name.slice(2)}` : `ل${name}`); // لبرج المملكة، للخزنة
export const STATIONS = ROAD.map(([day, id, ar, en, the], i) => {
  const [country, name, town, text] = EN ? en : ar;
  return {
    day, id, country, name, town, text, craft: CRAFT[i],
    /** «لبرج المملكة» / "to Kingdom Tower" */ to: tr(lil(ar[1]), `to ${the}`),
    /** «إنت بالسعودية» / "You’re in Saudi Arabia" */ here: tr(`إنت ب${ar[0]}`, `You’re in ${en[0].replace(/^The /, 'the ')}`),
  };
});

/** full days behind them, and the step they stand on: the first day is spent at the foot of the stairs */
export const daysOf = (s, now = Date.now()) => Math.floor(daysFloat(s, now));
export const stepOf = (s, now) => Math.min(LAST, daysOf(s, now));
/** a slip never sends anyone back down; that day's step just stays without paint */
export const bareSteps = (s) => [...new Set(slipsNow(s).map((x) => Math.floor((x.at - s.quitAt) / DAY)))].filter((d) => d >= 0 && d <= LAST).sort((a, b) => a - b);
export const cleanToday = (s, now = Date.now()) => s.quitAt <= now && checkedToday(s, now);

export const reached = (step) => STATIONS.filter((x) => x.day <= step);
export const stationAt = (step) => STATIONS.find((x) => x.day === step);
/** the next station from this step; nothing after the last one */
export const nextFrom = (step) => STATIONS.find((x) => x.day > step);
/** whose land a step is in: the country whose landmark is coming up */
export const landOf = (step) => STATIONS.find((x) => x.day >= step) || STATIONS[STATIONS.length - 1];

// the first weeks have many stations and the last months few, so the rail gives the early days more room
export const toRail = (step) => Math.sqrt(step / LAST);
export const fromRail = (u) => Math.round(u * u * LAST);

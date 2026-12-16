// طفّيها — the quit-smoking clinics the Jordanian Ministry of Health has approved, by governorate.
// Source: the Ministry's list «المراكز الصحية المعتمدة لتقديم خدمات الإقلاع عن التدخين».
// Each place opens in the phone's maps app as a search; nothing about the person is sent.

import { tr, EN } from './i18n.js';

export const SOURCE = tr('وزارة الصحة الأردنية: المراكز الصحية المعتمدة لتقديم خدمات الإقلاع عن التدخين', 'Jordanian Ministry of Health: health centres approved to provide stop-smoking services');

// English names for the list; the maps search keeps the Arabic names, which the maps know best
const NAMES_EN = {
  'العاصمة': 'Amman (the capital)', 'وزارة الصحة': 'Ministry of Health', 'البلقاء': 'Balqa', 'الزرقاء': 'Zarqa', 'مأدبا': 'Madaba',
  'إربد': 'Irbid', 'لواء الرمثا': 'Ramtha District', 'جرش': 'Jerash', 'عجلون': 'Ajloun', 'المفرق': 'Mafraq', 'الكرك': 'Karak',
  'الطفيلة': 'Tafilah', 'معان': 'Ma\u2019an', 'لواء البتراء': 'Petra District', 'العقبة': 'Aqaba',
  'مركز صحي عمان الشامل': 'Amman Comprehensive Health Centre', 'مركز صحي ماركا الشامل': 'Marka Comprehensive Health Centre',
  'مركز صحي مرج الحمام الشامل': 'Marj Al-Hamam Comprehensive Health Centre', 'مركز صحي المقابلين الشامل': 'Al-Muqabalain Comprehensive Health Centre',
  'مركز صحي الجبيهة الشامل': 'Al-Jubeiha Comprehensive Health Centre', 'مركز صحي النصر الشامل': 'Al-Nasr Comprehensive Health Centre',
  'مستشفى البشير': 'Al-Bashir Hospital', 'مركز سميح دروزة للأورام': 'Samih Darwazah Oncology Centre', 'عيادة الوزارة': 'The Ministry\u2019s clinic',
  'مركز صحي السلط الأولي': 'Salt Primary Health Centre', 'مركز صحي زي الشامل': 'Zay Comprehensive Health Centre', 'مركز صحي عين الباشا': 'Ain Al-Basha Health Centre',
  'مركز صحي وادي الحجر': 'Wadi Al-Hajar Health Centre', 'مركز صحي خادم الحرمين': 'Khadim Al-Haramain Health Centre', 'مركز صحي الرشيد': 'Al-Rasheed Health Centre',
  'مديرية صحة محافظة مأدبا': 'Madaba Governorate Health Directorate', 'مركز صحي الصريح': 'Al-Sareeh Health Centre',
  'مركز صحي ضاحية الحسين': 'Dahiyat Al-Hussein Health Centre', 'مركز صحي قميم': 'Qumaim Health Centre', 'مركز صحي سهل حوران': 'Sahl Horan Health Centre',
  'مركز صحي جرش الشامل': 'Jerash Comprehensive Health Centre', 'مركز صحي الرازي الشامل': 'Al-Razi Comprehensive Health Centre',
  'مركز صحي عجلون الشامل': 'Ajloun Comprehensive Health Centre', 'مركز صحي المفرق الشامل': 'Mafraq Comprehensive Health Centre',
  'مركز صحي البادية الشمالية': 'Northern Badia Health Centre', 'مركز صحي المرج الأولي': 'Al-Marj Primary Health Centre',
  'مركز صحي طلال شمال الكرك': 'Talal Health Centre (North Karak)', 'مركز صحي المزار': 'Al-Mazar Health Centre',
  'مركز صحي الطفيلة الشامل': 'Tafilah Comprehensive Health Centre', 'مركز صحي معان': 'Ma\u2019an Health Centre',
  'مركز صحي البتراء': 'Petra Health Centre', 'مركز صحي الأميرة بسمة': 'Princess Basma Health Centre',
};
export const clinicName = (s) => (EN ? NAMES_EN[s] || s : s);

export const CLINICS = [
  { area: 'العاصمة', places: ['مركز صحي عمان الشامل', 'مركز صحي ماركا الشامل', 'مركز صحي مرج الحمام الشامل', 'مركز صحي المقابلين الشامل', 'مركز صحي الجبيهة الشامل', 'مركز صحي النصر الشامل', 'مستشفى البشير', 'مركز سميح دروزة للأورام'] },
  { area: 'وزارة الصحة', places: ['عيادة الوزارة'] },
  { area: 'البلقاء', places: ['مركز صحي السلط الأولي', 'مركز صحي زي الشامل', 'مركز صحي عين الباشا'] },
  { area: 'الزرقاء', places: ['مركز صحي وادي الحجر', 'مركز صحي خادم الحرمين', 'مركز صحي الرشيد'] },
  { area: 'مأدبا', places: ['مديرية صحة محافظة مأدبا'] },
  { area: 'إربد', places: ['مركز صحي الصريح', 'مركز صحي ضاحية الحسين', 'مركز صحي قميم'] },
  { area: 'لواء الرمثا', places: ['مركز صحي سهل حوران'] },
  { area: 'جرش', places: ['مركز صحي جرش الشامل', 'مركز صحي الرازي الشامل'] },
  { area: 'عجلون', places: ['مركز صحي عجلون الشامل'] },
  { area: 'المفرق', places: ['مركز صحي المفرق الشامل', 'مركز صحي البادية الشمالية'] },
  { area: 'الكرك', places: ['مركز صحي المرج الأولي', 'مركز صحي طلال شمال الكرك', 'مركز صحي المزار'] },
  { area: 'الطفيلة', places: ['مركز صحي الطفيلة الشامل'] },
  { area: 'معان', places: ['مركز صحي معان'] },
  { area: 'لواء البتراء', places: ['مركز صحي البتراء'] },
  { area: 'العقبة', places: ['مركز صحي الأميرة بسمة'] },
];

export const clinicCount = () => CLINICS.reduce((n, g) => n + g.places.length, 0);

// a maps search for the place, in its governorate
export function mapLink(place, area) {
  const where = area === 'وزارة الصحة' ? 'وزارة الصحة عمان' : area.replace(/^لواء /, '');
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${place} ${where} الأردن`)}`;
}

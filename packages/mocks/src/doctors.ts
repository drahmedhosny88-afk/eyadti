import type { AreaId, Doctor, SpecialtyId } from '@eyadti/types';

/**
 * Physician roster — imported from "Telemedicine leads" sheet (51 doctors: name, specialty, territory, onboarded).
 * Only those facts come from the sheet. Everything else here is DEMO data and must be replaced with
 * what each physician provides at onboarding: fees, availability, clinic address.
 * Deliberately NOT invented for real people: ratings, reviews, syndicate number, years of experience, title.
 * Gender is inferred from the first name only to pick a man/woman avatar icon — confirm with each physician.
 * Arabic spellings are transliterations — confirm with each physician.
 * Doctors not yet onboarded are listed but not bookable.
 */
type Row = [en: string, ar: string, sp: SpecialtyId, area: AreaId, onboarded: boolean, gender: 'male' | 'female'];
const rows: Row[] = [
  ['Heba Antar', 'هبة عنتر', 'dermatology', 'nasr_city', true, 'female'],
  ['Mohamed Magdy Basal', 'محمد مجدي بصل', 'gynecology', 'damanhour', true, 'male'],
  ['Mai El Malla', 'مي الملا', 'dermatology', 'damietta', true, 'female'],
  ['Tarek Shafea', 'طارق شافع', 'general', 'alexandria', false, 'male'],
  ['Mahmoud Nageh', 'محمود ناجح', 'pediatrics', 'qena', false, 'male'],
  ['Abdel Gawad El Aghory', 'عبد الجواد الأغوري', 'endocrinology', 'kafr_elsheikh', false, 'male'],
  ['Mohamed Sabry', 'محمد صبري', 'gynecology', 'menoufia', true, 'male'],
  ['Asmaa Abdallah', 'أسماء عبد الله', 'dermatology', 'canal', true, 'female'],
  ['Abbas El Massah', 'عباس المساح', 'gynecology', 'sharkia', true, 'male'],
  ['Ahmed Soror', 'أحمد سرور', 'gynecology', 'damanhour', false, 'male'],
  ['Dina Hijazy', 'دينا حجازي', 'gynecology', 'tanta', false, 'female'],
  ['Dina El Najjar', 'دينا النجار', 'gynecology', 'tanta', false, 'female'],
  ['Alice Bassem', 'أليس باسم', 'dermatology', 'mataria', true, 'female'],
  ['Ahmed El Moazen', 'أحمد المؤذن', 'pediatrics', 'kom_hamada', true, 'male'],
  ['Ahmed Abo Omar', 'أحمد أبو عمر', 'internal', 'kafr_elsheikh', false, 'male'],
  ['Mohamed El Maadawy', 'محمد المعداوي', 'internal', 'alexandria', false, 'male'],
  ['Mohamed El Sheikh', 'محمد الشيخ', 'chest', 'baltim', true, 'male'],
  ['Ahmed Belal', 'أحمد بلال', 'internal', 'damanhour', false, 'male'],
  ['Mohamed Metwally', 'محمد متولي', 'internal', 'alexandria', false, 'male'],
  ['Ahmed Ragab Eissa', 'أحمد رجب عيسى', 'internal', 'beheira', false, 'male'],
  ['Hossam El Esawy', 'حسام العيسوي', 'chest', 'nasr_city', false, 'male'],
  ['Saad El Gamal', 'سعد الجمال', 'pediatrics', 'mahalla', false, 'male'],
  ['Amina El Karouty', 'أمينة الكروتي', 'dermatology', 'qutur', false, 'female'],
  ['Mohamed Farouk', 'محمد فاروق', 'surgery', 'alexandria', false, 'male'],
  ['Mohamed Abdallah', 'محمد عبد الله', 'internal', 'kafr_elsheikh', false, 'male'],
  ['Motaz Khatab', 'معتز خطاب', 'surgery', 'kafr_elsheikh', true, 'male'],
  ['Mohamed El Kady', 'محمد القاضي', 'gastro', 'kafr_elsheikh', false, 'male'],
  ['Eman El Attar', 'إيمان العطار', 'pediatrics', 'sharkia', false, 'female'],
  ['Alaa El Kadeem', 'علاء القديم', 'gynecology', 'desouk', true, 'male'],
  ['Hossam Dowair', 'حسام دوير', 'gynecology', 'desouk', true, 'male'],
  ['Huda Abuzeid', 'هدى أبو زيد', 'gynecology', 'desouk', false, 'female'],
  ['Mohamed Salem', 'محمد سالم', 'gynecology', 'desouk', true, 'male'],
  ['Ahmed Shouman', 'أحمد شومان', 'chest', 'sharkia', false, 'male'],
  ['Rasha Sarhan', 'رشا سرحان', 'dermatology', 'canal', false, 'female'],
  ['Mohamed El Sharkawy', 'محمد الشرقاوي', 'gastro', 'mahalla', true, 'male'],
  ['Mohammed Hesham', 'محمد هشام', 'internal', 'sohag', false, 'male'],
  ['Mohamed Kamal Darweesh', 'محمد كمال درويش', 'chest', 'assiut', false, 'male'],
  ['Ahmed Mohamed Yousry', 'أحمد محمد يسري', 'internal', 'beni_suef', false, 'male'],
  ['Ahmed Sherin', 'أحمد شيرين', 'cardiology', 'alexandria', false, 'male'],
  ['Mohamed Naguib', 'محمد نجيب', 'gynecology', 'sharkia', true, 'male'],
  ['Ebtsaam Ahmed Marey', 'ابتسام أحمد مرعي', 'dermatology', 'beni_suef', true, 'female'],
  ['Ehab El Said', 'إيهاب السعيد', 'chest', 'sharkia', true, 'male'],
  ['Mohamed El Selsely', 'محمد السلسيلي', 'chest', 'kafr_elzayat', false, 'male'],
  ['Mahmoud Nagy', 'محمود ناجي', 'internal', 'mahalla', false, 'male'],
  ['Mohamed Haidar', 'محمد حيدر', 'gastro', 'mahalla', false, 'male'],
  ['Omar Hamdy', 'عمر حمدي', 'pediatrics', 'itay_elbaroud', true, 'male'],
  ['Anwar Naseef', 'أنور نصيف', 'cardiology', 'damanhour', true, 'male'],
  ['Mostafa Ghazy', 'مصطفى غازي', 'gastro', 'mahalla', false, 'male'],
  ['Tarek Ewais', 'طارق عويس', 'pediatrics', 'desouk', true, 'male'],
  ['Ahmed Ghanem', 'أحمد غانم', 'pediatrics', 'sharkia', true, 'male'],
  ['Walid Seif', 'وليد سيف', 'gastro', 'kom_hamada', true, 'male'],
  // Added on request (outside Egypt): bookable + fees are assumptions until confirmed with the physician
  ['Bahaa El Tormal', 'بهاء الطرمال', 'pediatrics', 'libya', true, 'male'],
  // Added on request (Iraq): bookable + fees are assumptions until confirmed with the physician
  ['Zeina Helmy', 'زينة حلمي', 'gynecology', 'baghdad', true, 'female'],
];

export const areaCoords: Record<AreaId, [number, number]> = {
  nasr_city: [30.0561, 31.3301], mataria: [30.1215, 31.3138], alexandria: [31.2001, 29.9187], damanhour: [31.0341, 30.4682],
  kom_hamada: [30.7614, 30.6987], itay_elbaroud: [30.8833, 30.6667], beheira: [30.85, 30.35], kafr_elsheikh: [31.1107, 30.9388],
  desouk: [31.1325, 30.6478], baltim: [31.5546, 31.092], tanta: [30.7865, 31.0004], mahalla: [30.9706, 31.1669], qutur: [30.972, 30.955],
  kafr_elzayat: [30.8248, 30.815], menoufia: [30.5586, 31.01], sharkia: [30.5877, 31.502], damietta: [31.4165, 31.8133],
  canal: [30.5965, 32.2715], beni_suef: [29.0661, 31.0994], assiut: [27.1801, 31.1837], sohag: [26.5591, 31.6957], qena: [26.1551, 32.716],
  libya: [32.8872, 13.1913], baghdad: [33.3152, 44.3661],
};
const areaAr: Record<AreaId, string> = {
  nasr_city: 'مدينة نصر', mataria: 'المطرية', alexandria: 'الإسكندرية', damanhour: 'دمنهور', kom_hamada: 'كوم حمادة', itay_elbaroud: 'إيتاي البارود',
  beheira: 'البحيرة', kafr_elsheikh: 'كفر الشيخ', desouk: 'دسوق', baltim: 'بلطيم', tanta: 'طنطا', mahalla: 'المحلة الكبرى', qutur: 'قطور',
  kafr_elzayat: 'كفر الزيات', menoufia: 'المنوفية', sharkia: 'الشرقية', damietta: 'دمياط', canal: 'مدن القناة', beni_suef: 'بني سويف',
  assiut: 'أسيوط', sohag: 'سوهاج', qena: 'قنا', libya: 'ليبيا', baghdad: 'بغداد',
};
const areaEn: Record<AreaId, string> = {
  nasr_city: 'Nasr City', mataria: 'El Mataria', alexandria: 'Alexandria', damanhour: 'Damanhour', kom_hamada: 'Kom Hamada', itay_elbaroud: 'Itay El Baroud',
  beheira: 'Beheira', kafr_elsheikh: 'Kafr El Sheikh', desouk: 'Desouk', baltim: 'Baltim', tanta: 'Tanta', mahalla: 'El Mahalla El Kubra', qutur: 'Qutur',
  kafr_elzayat: 'Kafr El Zayat', menoufia: 'Menoufia', sharkia: 'Sharkia', damietta: 'Damietta', canal: 'Canal cities', beni_suef: 'Beni Suef',
  assiut: 'Assiut', sohag: 'Sohag', qena: 'Qena', libya: 'Libya', baghdad: 'Baghdad',
};
const spAr: Record<SpecialtyId, string> = { general: 'ممارس عام', internal: 'باطنة', pediatrics: 'أطفال', dermatology: 'جلدية', gynecology: 'نساء وتوليد', cardiology: 'قلب', chest: 'صدر', gastro: 'جهاز هضمي وكبد', endocrinology: 'غدد صماء وسكر', surgery: 'جراحة' };
const spEn: Record<SpecialtyId, string> = { general: 'General practice', internal: 'Internal medicine', pediatrics: 'Pediatrics', dermatology: 'Dermatology', gynecology: 'Obstetrics & gynecology', cardiology: 'Cardiology', chest: 'Chest diseases', gastro: 'Gastroenterology & hepatology', endocrinology: 'Endocrinology & diabetes', surgery: 'Surgery' };

/** DEMO fee per specialty (EGP) — placeholder until each physician sets their own */
const demoFee: Record<SpecialtyId, number> = { general: 200, internal: 300, pediatrics: 300, dermatology: 350, gynecology: 400, cardiology: 450, chest: 350, gastro: 400, endocrinology: 400, surgery: 400 };
const slug = (s: string) => s.toLowerCase().replace(/[^a-z]+/g, '-').replace(/^-|-$/g, '');

export const doctors: Doctor[] = rows.map(([en, ar, specialty, area, onboarded, gender], i) => {
  const [lat, lng] = areaCoords[area];
  // DEMO fee placeholders in local currency until each physician confirms their fee
  const local = { libya: { fee: 50, extra: 20, currency: 'LYD' }, baghdad: { fee: 25000, extra: 10000, currency: 'IQD' } }[area as 'libya' | 'baghdad'];
  const fee = local ? local.fee : demoFee[specialty];
  return {
    id: `d${i + 1}`, slug: slug(en),
    name: { ar: `د. ${ar}`, en: `Dr. ${en}` },
    specialty, gender, onlineNow: onboarded && i % 3 === 0, rating: 0, reviewsCount: 0,
    verified: false, photoUrl: '',
    fees: { virtual: fee, physical: fee + (local ? local.extra : 50) }, currency: (local?.currency ?? 'EGP') as Doctor['currency'],
    languages: ['ar'],
    about: { ar: `${spAr[specialty]} — ${areaAr[area]}.`, en: `${spEn[specialty]} — ${areaEn[area]}.` },
    clinic: { name: { ar: `عيادة ${ar}`, en: `${en} Clinic` }, address: { ar: areaAr[area], en: areaEn[area] }, area, lat, lng },
    usesEyadtiErp: false, requiresPrepayment: false, acceptingBookings: onboarded,
    followUp: { freeChatDays: 7, visitWithinDays: 14, visitPrice: Math.round(fee * 0.5) },
  } satisfies Doctor;
});

/** Fictional demo physician that owns the sample patient's history (visits, e-prescription). Not listed in the directory. */
export const demoDoctor: Doctor = {
  id: 'd0', slug: 'demo-doctor', demo: true,
  name: { ar: 'د. طبيب تجريبي', en: 'Dr. Demo Physician' }, title: { ar: 'حساب تجريبي', en: 'Demo account' },
  specialty: 'internal', onlineNow: true, rating: 0, reviewsCount: 0, verified: false, photoUrl: '',
  fees: { virtual: 350, physical: 450 }, languages: ['ar', 'en'],
  about: { ar: 'حساب تجريبي لعرض رحلة المريض كاملة. ليس طبيبًا حقيقيًا.', en: 'Demo account used to show the full patient journey. Not a real physician.' },
  clinic: { name: { ar: 'عيادة تجريبية', en: 'Demo clinic' }, address: { ar: areaAr.nasr_city, en: areaEn.nasr_city }, area: 'nasr_city', lat: 30.0561, lng: 31.3301 },
  usesEyadtiErp: true, requiresPrepayment: false, acceptingBookings: true,
  followUp: { freeChatDays: 7, visitWithinDays: 14, visitPrice: 0 },
};

export const areaNames = { ar: areaAr, en: areaEn };
export const specialtyNames = { ar: spAr, en: spEn };

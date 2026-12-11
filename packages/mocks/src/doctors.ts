import type { AreaId, Doctor, SpecialtyId } from '@eyadti/types';

type Row = [slug: string, ar: string, en: string, sp: SpecialtyId, g: 'male' | 'female', area: AreaId,
  virtual: number | null, physical: number | null, rating: number, reviews: number, online: boolean, erp: boolean, prepay?: boolean];

// 25 doctors · 10 specialties · Greater Cairo + Alexandria · 200–900 EGP · ~60% ERP (15/25)
const rows: Row[] = [
  ['ahmed-saleh', 'أحمد صالح', 'Ahmed Saleh', 'internal', 'male', 'sheikh_zayed', 350, 400, 4.8, 212, true, true],
  ['mona-farouk', 'منى فاروق', 'Mona Farouk', 'internal', 'female', 'nasr_city', 300, 350, 4.6, 98, false, false],
  ['karim-adel', 'كريم عادل', 'Karim Adel', 'internal', 'male', 'alexandria', 250, 300, 4.4, 61, true, true],
  ['nour-elsayed', 'نور السيد', 'Nour El-Sayed', 'pediatrics', 'female', 'maadi', 400, 450, 4.9, 340, true, true],
  ['tarek-hamdy', 'طارق حمدي', 'Tarek Hamdy', 'pediatrics', 'male', 'october', null, 350, 4.5, 120, false, true],
  ['salma-ibrahim', 'سلمى إبراهيم', 'Salma Ibrahim', 'pediatrics', 'female', 'new_cairo', 450, 500, 4.7, 188, false, false],
  ['yasmin-nabil', 'ياسمين نبيل', 'Yasmin Nabil', 'dermatology', 'female', 'heliopolis', 500, 600, 4.8, 275, true, true],
  ['omar-khaled', 'عمر خالد', 'Omar Khaled', 'dermatology', 'male', 'sheikh_zayed', 450, 550, 4.3, 77, false, false],
  ['heba-mostafa', 'هبة مصطفى', 'Heba Mostafa', 'gynecology', 'female', 'maadi', 500, 600, 4.9, 410, false, true, true],
  ['rania-fathy', 'رانيا فتحي', 'Rania Fathy', 'gynecology', 'female', 'alexandria', 350, 400, 4.6, 133, true, false],
  ['hossam-ragab', 'حسام رجب', 'Hossam Ragab', 'cardiology', 'male', 'new_cairo', 700, 800, 4.9, 256, true, true],
  ['magdy-aziz', 'مجدي عزيز', 'Magdy Aziz', 'cardiology', 'male', 'heliopolis', null, 900, 4.7, 190, false, true, true],
  ['sherif-lotfy', 'شريف لطفي', 'Sherif Lotfy', 'orthopedics', 'male', 'october', 450, 550, 4.5, 102, false, true],
  ['dina-samir', 'دينا سمير', 'Dina Samir', 'orthopedics', 'female', 'nasr_city', 400, 500, 4.4, 58, true, false],
  ['walid-gamal', 'وليد جمال', 'Walid Gamal', 'ent', 'male', 'maadi', 300, 400, 4.6, 144, false, true],
  ['amira-hassan', 'أميرة حسن', 'Amira Hassan', 'ent', 'female', 'sheikh_zayed', 350, 450, 4.8, 167, true, false],
  ['mahmoud-fawzy', 'محمود فوزي', 'Mahmoud Fawzy', 'psychiatry', 'male', 'heliopolis', 600, 700, 4.9, 302, true, true],
  ['laila-ashraf', 'ليلى أشرف', 'Laila Ashraf', 'psychiatry', 'female', 'new_cairo', 650, 750, 4.7, 121, false, false],
  ['bassem-youssef', 'باسم يوسف', 'Bassem Youssef', 'neurology', 'male', 'alexandria', 500, 600, 4.5, 89, false, true],
  ['ghada-ali', 'غادة علي', 'Ghada Ali', 'neurology', 'female', 'nasr_city', 550, 650, 4.6, 94, true, false],
  ['mostafa-zaki', 'مصطفى زكي', 'Mostafa Zaki', 'dentistry', 'male', 'october', 200, 300, 4.4, 210, false, true],
  ['reem-tawfik', 'ريم توفيق', 'Reem Tawfik', 'dentistry', 'female', 'maadi', 250, 350, 4.7, 155, true, false],
  ['hany-shaker', 'هاني شاكر', 'Hany Shaker', 'internal', 'male', 'new_cairo', 400, 500, 4.2, 40, false, false],
  ['esraa-magdy', 'إسراء مجدي', 'Esraa Magdy', 'dermatology', 'female', 'alexandria', 300, 400, 4.6, 72, false, true],
  ['ayman-said', 'أيمن سعيد', 'Ayman Said', 'pediatrics', 'male', 'heliopolis', 350, 400, 4.3, 66, true, false],
];

export const areaCoords: Record<AreaId, [number, number]> = {
  sheikh_zayed: [30.0444, 30.9817], october: [29.9285, 30.9188], nasr_city: [30.0561, 31.3301],
  maadi: [29.9602, 31.2569], heliopolis: [30.0911, 31.3220], new_cairo: [30.0300, 31.4700], alexandria: [31.2001, 29.9187],
};
const areaAr: Record<AreaId, string> = { sheikh_zayed: 'الشيخ زايد', october: '٦ أكتوبر', nasr_city: 'مدينة نصر', maadi: 'المعادي', heliopolis: 'مصر الجديدة', new_cairo: 'القاهرة الجديدة', alexandria: 'الإسكندرية' };
const areaEn: Record<AreaId, string> = { sheikh_zayed: 'Sheikh Zayed', october: '6th of October', nasr_city: 'Nasr City', maadi: 'Maadi', heliopolis: 'Heliopolis', new_cairo: 'New Cairo', alexandria: 'Alexandria' };

const titles = [
  { ar: 'استشاري', en: 'Consultant' }, { ar: 'أخصائي', en: 'Specialist' }, { ar: 'أستاذ مساعد', en: 'Associate Professor' },
];

export const doctors: Doctor[] = rows.map((r, i) => {
  const [slug, ar, en, specialty, gender, area, v, p, rating, reviewsCount, onlineNow, erp, prepay] = r;
  const [lat, lng] = areaCoords[area];
  const prefixAr = gender === 'female' ? 'د.' : 'د.';
  return {
    id: `d${i + 1}`, slug,
    name: { ar: `${prefixAr} ${ar}`, en: `Dr. ${en}` },
    title: titles[i % 3]!,
    specialty, gender, onlineNow, rating, reviewsCount,
    syndicateNo: String(48213 + i * 731),
    verified: true,
    photoUrl: '',
    fees: { ...(v ? { virtual: v } : {}), ...(p ? { physical: p } : {}) },
    languages: i % 4 === 0 ? ['ar'] : ['ar', 'en'],
    yearsExperience: 6 + ((i * 7) % 20),
    about: {
      ar: `${gender === 'female' ? 'طبيبة' : 'طبيب'} بخبرة ${6 + ((i * 7) % 20)} سنة. ${gender === 'female' ? 'تهتم' : 'يهتم'} بشرح الحالة بوضوح ومتابعة المريض بعد الزيارة.`,
      en: `${6 + ((i * 7) % 20)} years of experience. Focused on clear explanations and close follow-up after every visit.`,
    },
    clinic: p ? {
      name: { ar: `عيادة ${ar}`, en: `${en} Clinic` },
      address: { ar: `${12 + i} شارع التسعين، ${areaAr[area]}`, en: `${12 + i} Al-Tisseen St, ${areaEn[area]}` },
      area, lat: lat + (i % 5) * 0.003, lng: lng + (i % 3) * 0.003,
    } : undefined,
    usesEyadtiErp: erp,
    requiresPrepayment: !!prepay,
    followUp: erp ? { freeChatDays: 7, visitWithinDays: 14, visitPrice: i % 2 === 0 ? 0 : Math.round((p ?? v ?? 300) * 0.5) } : { freeChatDays: 7, visitWithinDays: 14, visitPrice: Math.round((p ?? v ?? 300) * 0.6) },
  } satisfies Doctor;
});

export const areaNames = { ar: areaAr, en: areaEn };

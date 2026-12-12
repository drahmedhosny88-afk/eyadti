import type { CountryId, CurrencyCode } from '@eyadti/types';

/**
 * Arab League countries offered in the country selector.
 * Only Egypt and Libya have physicians listed today; others show "doctors coming soon".
 */
export const countries: Record<CountryId, { dial: string; flag: string; currency: CurrencyCode; example: string; mobile: RegExp }> = {
  eg: { dial: '+20', flag: '🇪🇬', currency: 'EGP', example: '10 1234 5678', mobile: /^1[0125]\d{8}$/ },
  ly: { dial: '+218', flag: '🇱🇾', currency: 'LYD', example: '91 234 5678', mobile: /^9[1-5]\d{7}$/ },
  sa: { dial: '+966', flag: '🇸🇦', currency: 'SAR', example: '50 123 4567', mobile: /^5\d{8}$/ },
  ae: { dial: '+971', flag: '🇦🇪', currency: 'AED', example: '50 123 4567', mobile: /^5\d{8}$/ },
  kw: { dial: '+965', flag: '🇰🇼', currency: 'KWD', example: '5001 2345', mobile: /^[569]\d{7}$/ },
  qa: { dial: '+974', flag: '🇶🇦', currency: 'QAR', example: '3312 3456', mobile: /^[3567]\d{7}$/ },
  bh: { dial: '+973', flag: '🇧🇭', currency: 'BHD', example: '3600 1234', mobile: /^3\d{7}$/ },
  om: { dial: '+968', flag: '🇴🇲', currency: 'OMR', example: '9212 3456', mobile: /^[79]\d{7}$/ },
  jo: { dial: '+962', flag: '🇯🇴', currency: 'JOD', example: '7 9012 3456', mobile: /^7[789]\d{7}$/ },
  lb: { dial: '+961', flag: '🇱🇧', currency: 'LBP', example: '71 123 456', mobile: /^(3\d{6}|7[01689]\d{6}|81\d{6})$/ },
  sy: { dial: '+963', flag: '🇸🇾', currency: 'SYP', example: '944 567 890', mobile: /^9\d{8}$/ },
  iq: { dial: '+964', flag: '🇮🇶', currency: 'IQD', example: '790 123 4567', mobile: /^7\d{9}$/ },
  ps: { dial: '+970', flag: '🇵🇸', currency: 'ILS', example: '599 123 456', mobile: /^5[69]\d{7}$/ },
  ye: { dial: '+967', flag: '🇾🇪', currency: 'YER', example: '712 345 678', mobile: /^7\d{8}$/ },
  sd: { dial: '+249', flag: '🇸🇩', currency: 'SDG', example: '91 123 1234', mobile: /^[19]\d{8}$/ },
  tn: { dial: '+216', flag: '🇹🇳', currency: 'TND', example: '20 123 456', mobile: /^[2459]\d{7}$/ },
  dz: { dial: '+213', flag: '🇩🇿', currency: 'DZD', example: '551 23 45 67', mobile: /^[567]\d{8}$/ },
  ma: { dial: '+212', flag: '🇲🇦', currency: 'MAD', example: '650 123 456', mobile: /^[67]\d{8}$/ },
  mr: { dial: '+222', flag: '🇲🇷', currency: 'MRU', example: '22 12 34 56', mobile: /^[234]\d{7}$/ },
  so: { dial: '+252', flag: '🇸🇴', currency: 'SOS', example: '61 123 4567', mobile: /^[67]\d{7,8}$/ },
  dj: { dial: '+253', flag: '🇩🇯', currency: 'DJF', example: '77 83 10 01', mobile: /^77\d{6}$/ },
  km: { dial: '+269', flag: '🇰🇲', currency: 'KMF', example: '321 23 45', mobile: /^[34]\d{6}$/ },
};
/** Countries offered in the selector right now (others stay configured for later) */
export const countryIds: CountryId[] = ['eg', 'ly', 'iq'];
export const isAvailableCountry = (c: unknown): c is CountryId => countryIds.includes(c as CountryId);

/** Currency labels (Arabic symbol / ISO code) */
export const currencyLabel: Record<CurrencyCode, { ar: string; en: string }> = {
  EGP: { ar: 'ج.م', en: 'EGP' }, LYD: { ar: 'د.ل', en: 'LYD' }, SAR: { ar: 'ر.س', en: 'SAR' }, AED: { ar: 'د.إ', en: 'AED' },
  KWD: { ar: 'د.ك', en: 'KWD' }, QAR: { ar: 'ر.ق', en: 'QAR' }, BHD: { ar: 'د.ب', en: 'BHD' }, OMR: { ar: 'ر.ع', en: 'OMR' },
  JOD: { ar: 'د.أ', en: 'JOD' }, LBP: { ar: 'ل.ل', en: 'LBP' }, SYP: { ar: 'ل.س', en: 'SYP' }, IQD: { ar: 'د.ع', en: 'IQD' },
  ILS: { ar: '₪', en: 'ILS' }, YER: { ar: 'ر.ي', en: 'YER' }, SDG: { ar: 'ج.س', en: 'SDG' }, TND: { ar: 'د.ت', en: 'TND' },
  DZD: { ar: 'د.ج', en: 'DZD' }, MAD: { ar: 'د.م', en: 'MAD' }, MRU: { ar: 'أ.م', en: 'MRU' }, SOS: { ar: 'ش.ص', en: 'SOS' },
  DJF: { ar: 'ف.ج', en: 'DJF' }, KMF: { ar: 'ف.ق', en: 'KMF' },
};

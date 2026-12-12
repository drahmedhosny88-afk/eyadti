import { format, isToday, isTomorrow } from 'date-fns';
import { arEG, enUS } from 'date-fns/locale';
import type { Locale, Localized } from '@eyadti/types';

export type DigitStyle = 'western' | 'arabic';
const AR_DIGITS = '٠١٢٣٤٥٦٧٨٩';
export function toDigits(s: string, style: DigitStyle) {
  return style === 'arabic' ? s.replace(/[0-9]/g, (d) => AR_DIGITS[Number(d)]!) : s.replace(/[٠-٩]/g, (d) => String(AR_DIGITS.indexOf(d)));
}

export interface FormatCtx { locale: Locale; digits: DigitStyle }

export const loc = (v: Localized, l: Locale) => v[l];

export function money(amount: number, c: FormatCtx) {
  const n = new Intl.NumberFormat('en-US').format(amount);
  return toDigits(c.locale === 'ar' ? `${n} ج.م` : `EGP ${n}`, c.digits);
}

/** 12h time; Arabic uses ص / م (Brief §2). */
export function time(iso: string | Date, c: FormatCtx) {
  const d = typeof iso === 'string' ? new Date(iso) : iso;
  const h = d.getHours(); const m = d.getMinutes();
  const h12 = h % 12 === 0 ? 12 : h % 12;
  const mm = String(m).padStart(2, '0');
  const suffix = c.locale === 'ar' ? (h < 12 ? 'ص' : 'م') : h < 12 ? 'AM' : 'PM';
  return toDigits(`${h12}:${mm} ${suffix}`, c.digits);
}

export function date(iso: string | Date, c: FormatCtx, pattern = 'EEEE d MMMM') {
  const d = typeof iso === 'string' ? new Date(iso) : iso;
  return toDigits(format(d, pattern, { locale: c.locale === 'ar' ? arEG : enUS }), c.digits);
}

export function dayLabel(iso: string | Date, c: FormatCtx, todayLabel: string, tomorrowLabel: string) {
  const d = typeof iso === 'string' ? new Date(iso) : iso;
  if (isToday(d)) return todayLabel;
  if (isTomorrow(d)) return tomorrowLabel;
  return date(d, c, 'EEE d MMM');
}

export function dateTime(iso: string, c: FormatCtx) {
  return `${date(iso, c, 'EEE d MMM')} · ${time(iso, c)}`;
}

export function num(n: number | string, c: FormatCtx) { return toDigits(String(n), c.digits); }

export function countdown(ms: number, c: FormatCtx) {
  const s = Math.max(0, Math.floor(ms / 1000));
  const hh = Math.floor(s / 3600); const mm = Math.floor((s % 3600) / 60); const ss = s % 60;
  const out = hh > 0 ? `${hh}:${String(mm).padStart(2, '0')}:${String(ss).padStart(2, '0')}` : `${String(mm).padStart(2, '0')}:${String(ss).padStart(2, '0')}`;
  return toDigits(out, c.digits);
}

/** Dialling code + example per country */
export const phoneCountry = {
  eg: { code: '+20', flag: '🇪🇬', example: '10 1234 5678' },
  ly: { code: '+218', flag: '🇱🇾', example: '91 234 5678' },
} as const;
/** Egyptian mobile: +20 1X XXXX XXXX · Libyan mobile: +218 9X XXX XXXX */
export function formatPhone(local: string, country: 'eg' | 'ly' = 'eg') {
  const d = local.replace(/\D/g, '').replace(/^0/, '');
  const p = country === 'ly' ? [d.slice(0, 2), d.slice(2, 5), d.slice(5, 9)] : [d.slice(0, 2), d.slice(2, 6), d.slice(6, 10)];
  return `${phoneCountry[country].code} ${p.filter(Boolean).join(' ')}`.trim();
}
export const isValidEgMobile = (local: string) => /^1[0125]\d{8}$/.test(local.replace(/\D/g, '').replace(/^0/, ''));
export const isValidLyMobile = (local: string) => /^9[1-5]\d{7}$/.test(local.replace(/\D/g, '').replace(/^0/, ''));
export const isValidMobile = (local: string, country: 'eg' | 'ly' = 'eg') => (country === 'ly' ? isValidLyMobile(local) : isValidEgMobile(local));

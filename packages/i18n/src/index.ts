import i18next, { type i18n as I18n } from 'i18next';
import ar from './ar.json';
import en from './en.json';

export type Locale = 'ar' | 'en';
export const defaultLocale: Locale = 'ar';
export const locales: Locale[] = ['ar', 'en'];
export const resources = { ar: { translation: ar }, en: { translation: en } } as const;
export const dir = (l: Locale) => (l === 'ar' ? 'rtl' : 'ltr');
export const isRtl = (l: Locale) => l === 'ar';
/** Font stack: Cairo first in Arabic, Plus Jakarta Sans first in English (Brief §3.2) */
export const fontStack = (l: Locale) =>
  l === 'ar' ? 'Cairo, "Plus Jakarta Sans", system-ui, sans-serif' : '"Plus Jakarta Sans", Cairo, system-ui, sans-serif';

export function createI18n(lng: Locale = defaultLocale, init?: (i: I18n) => I18n): I18n {
  const inst = i18next.createInstance();
  (init ? init(inst) : inst).init({ resources, lng, fallbackLng: 'ar', interpolation: { escapeValue: false }, returnNull: false, initAsync: false } as never);
  return inst;
}
export { ar, en };

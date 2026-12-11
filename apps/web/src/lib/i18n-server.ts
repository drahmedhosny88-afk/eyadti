import { createI18n, type Locale } from '@eyadti/i18n';

const cache = new Map<Locale, ReturnType<typeof createI18n>>();
export function getT(lang: Locale) {
  if (!cache.has(lang)) cache.set(lang, createI18n(lang));
  return cache.get(lang)!.t;
}
export const asLocale = (l: string): Locale => (l === 'en' ? 'en' : 'ar');
/** Arabic is default (no prefix); English lives under /en */
export const lp = (lang: Locale, path: string) => (lang === 'en' ? `/en${path === '/' ? '' : path}` : path);

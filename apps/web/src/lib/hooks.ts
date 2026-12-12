'use client';
import type { CurrencyCode } from '@eyadti/types';
import { useEffect, useState } from 'react';
import { useApp, type FormatCtx } from '@eyadti/core';
import * as F from '@eyadti/core';
import { useLang } from './providers';

/** Formatting bound to the current locale + digit setting */
export function useFmt() {
  const locale = useLang();
  const digits = useApp((s) => s.digits);
  const c: FormatCtx = { locale, digits };
  return {
    c, locale,
    money: (n: number, cur?: CurrencyCode) => F.money(n, c, cur), time: (d: string | Date) => F.time(d, c), date: (d: string | Date, p?: string) => F.date(d, c, p),
    dateTime: (d: string) => F.dateTime(d, c), num: (n: number | string) => F.num(n, c), countdown: (ms: number) => F.countdown(ms, c),
    loc: (v: { ar: string; en: string }) => v[locale],
  };
}

export function useNow(intervalMs = 1000) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => { const id = setInterval(() => setNow(Date.now()), intervalMs); return () => clearInterval(id); }, [intervalMs]);
  return now;
}

export function useHref() {
  const lang = useLang();
  return (path: string) => (lang === 'en' ? `/en${path === '/' ? '' : path}` : path);
}

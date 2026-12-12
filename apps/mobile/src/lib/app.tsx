import { useEffect, useMemo, useState, type ReactNode } from 'react';
import type { CurrencyCode } from '@eyadti/types';
import { Platform, View } from 'react-native';
import { I18nextProvider, initReactI18next, useTranslation } from 'react-i18next';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { useFonts, Cairo_400Regular, Cairo_600SemiBold, Cairo_700Bold, Cairo_800ExtraBold } from '@expo-google-fonts/cairo';
import { PlusJakartaSans_400Regular, PlusJakartaSans_600SemiBold, PlusJakartaSans_700Bold, PlusJakartaSans_800ExtraBold } from '@expo-google-fonts/plus-jakarta-sans';
import { createI18n } from '@eyadti/i18n';
import * as F from '@eyadti/core';
import { hydrateApp, track, useApp } from '@eyadti/core';
import { ToastHost, UiProvider } from '@eyadti/ui-mobile';

const i18n = createI18n('ar', (i) => i.use(initReactI18next));
const qc = new QueryClient({ defaultOptions: { queries: { retry: 0, staleTime: 15_000 } } });

export function AppProviders({ children }: { children: ReactNode }) {
  const [fontsLoaded] = useFonts({ Cairo_400Regular, Cairo_600SemiBold, Cairo_700Bold, Cairo_800ExtraBold, PlusJakartaSans_400Regular, PlusJakartaSans_600SemiBold, PlusJakartaSans_700Bold, PlusJakartaSans_800ExtraBold });
  const locale = useApp((s) => s.locale); const theme = useApp((s) => s.theme); const hydrated = useApp((s) => s.hydrated);
  useEffect(() => { let u: (() => void) | undefined; void hydrateApp(AsyncStorage).then((x) => (u = x)); track('app_open', { surface: Platform.OS }); return () => u?.(); }, []);
  useEffect(() => {
    void i18n.changeLanguage(locale);
    if (Platform.OS === 'web' && typeof document !== 'undefined') { document.documentElement.lang = locale; document.documentElement.dir = locale === 'ar' ? 'rtl' : 'ltr'; }
  }, [locale]);
  const ui = useMemo(() => ({ rtl: locale === 'ar', locale, dark: theme === 'dark' }), [locale, theme]);
  if (!fontsLoaded || !hydrated) return <View style={{ flex: 1, backgroundColor: '#042F2E' }} />;
  return (
    <SafeAreaProvider>
      <I18nextProvider i18n={i18n}>
        <QueryClientProvider client={qc}>
          <UiProvider value={ui}>
            {/* direction style mirrors the whole layout instantly — no app restart needed */}
            <View style={{ flex: 1, direction: ui.rtl ? 'rtl' : 'ltr' }} className={`bg-bg ${ui.dark ? 'dark' : ''}`}>
              {children}
              <ToastHost />
            </View>
          </UiProvider>
        </QueryClientProvider>
      </I18nextProvider>
    </SafeAreaProvider>
  );
}

export const useT = () => useTranslation().t;
export function useFmt() {
  const locale = useApp((s) => s.locale); const digits = useApp((s) => s.digits);
  const c: F.FormatCtx = { locale, digits };
  return {
    c, locale, money: (n: number, cur?: CurrencyCode) => F.money(n, c, cur), time: (d: string | Date) => F.time(d, c), date: (d: string | Date, p?: string) => F.date(d, c, p),
    dateTime: (d: string) => F.dateTime(d, c), num: (n: number | string) => F.num(n, c), countdown: (ms: number) => F.countdown(ms, c), loc: (v: { ar: string; en: string }) => v[locale],
  };
}
export function useNow(ms = 1000) { const [n, setN] = useState(Date.now()); useEffect(() => { const i = setInterval(() => setN(Date.now()), ms); return () => clearInterval(i); }, [ms]); return n; }

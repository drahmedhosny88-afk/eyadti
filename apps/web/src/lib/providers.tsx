'use client';
import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { I18nextProvider, initReactI18next, useTranslation } from 'react-i18next';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { createI18n, type Locale } from '@eyadti/i18n';
import { hydrateApp, setAnalyticsSink, track, useApp } from '@eyadti/core';
import { ToastHost } from '@/components/ui/toast';

const LangCtx = createContext<Locale>('ar');
export const useLang = () => useContext(LangCtx);

export function Providers({ lang, children }: { lang: Locale; children: ReactNode }) {
  const i18n = useMemo(() => createI18n(lang, (i) => i.use(initReactI18next)), [lang]);
  const [qc] = useState(() => new QueryClient({ defaultOptions: { queries: { retry: 0, staleTime: 15_000, refetchOnWindowFocus: false } } }));
  useEffect(() => {
    useApp.setState({ locale: lang });
    let unsub: (() => void) | undefined;
    void hydrateApp(window.localStorage).then((u) => { unsub = u; useApp.setState({ locale: lang }); });
    if (process.env.NODE_ENV !== 'production') setAnalyticsSink((e, p) => console.debug('[track]', e, p ?? ''));
    track('app_open', { surface: 'web' });
    return () => unsub?.();
  }, [lang]);
  const theme = useApp((s) => s.theme);
  useEffect(() => { document.documentElement.classList.toggle('dark', theme === 'dark'); }, [theme]);
  return (
    <LangCtx.Provider value={lang}>
      <I18nextProvider i18n={i18n}>
        <QueryClientProvider client={qc}>
          {children}
          <ToastHost />
        </QueryClientProvider>
      </I18nextProvider>
    </LangCtx.Provider>
  );
}

export function useT() { return useTranslation().t; }

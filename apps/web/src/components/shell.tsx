'use client';
import { Suspense, useEffect, useState, type ReactNode } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { Bell, LayoutGrid, LogIn, Phone } from 'lucide-react';
import { useQuery } from '@tanstack/react-query';
import { api } from '@eyadti/mocks';
import { useApp } from '@eyadti/core';
import { useHref } from '@/lib/hooks';
import { useLang, useT } from '@/lib/providers';
import { Button, Logo } from './ui/primitives';
import { BottomSheet } from './ui/overlays';
import { LanguageToggle, TabBar } from './domain';

/** Patient web app chrome: sidebar on desktop, bottom tabs on mobile web (Brief §7.2) */
export function AppShell({ children }: { children: ReactNode }) {
  const lang = useLang(); const href = useHref(); const t = useT();
  const notifs = useQuery({ queryKey: ['notifications'], queryFn: api.listNotifications });
  const unread = notifs.data?.filter((n) => !n.read).length ?? 0;
  return (
    <div className="min-h-screen">
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:start-2 focus:top-2 focus:z-50 focus:rounded-lg focus:bg-surface focus:p-2">{t('a11y.skipToContent')}</a>
      <div className="mx-auto flex max-w-6xl gap-8 md:px-6">
        <aside className="sticky top-0 hidden h-screen w-56 flex-none flex-col py-6 md:flex">
          <Link href={href('/')} className="mb-8 px-3"><Logo lang={lang} /></Link>
          <TabBar variant="side" />
          <div className="mt-auto space-y-1 border-t border-border pt-4">
            <Link href={href('/app/notifications')} className="flex min-h-[44px] items-center gap-3 rounded-xl px-3 text-sm font-semibold text-ink-500 hover:bg-bg-alt">
              <Bell className="h-5 w-5" aria-hidden />{t('nav.notifications')}{unread > 0 && <span className="ms-auto rounded-full bg-danger px-2 text-xs text-white">{unread}</span>}
            </Link>
            <Link href={href('/gallery')} className="flex min-h-[44px] items-center gap-3 rounded-xl px-3 text-sm font-semibold text-ink-500 hover:bg-bg-alt"><LayoutGrid className="h-5 w-5" aria-hidden />{t('nav.gallery')}</Link>
            <LanguageToggle className="w-full justify-start px-3" />
          </div>
        </aside>
        <main id="main" className="min-w-0 flex-1 pb-28 md:py-6 md:pb-10">
          <Suspense>{children}</Suspense>
        </main>
      </div>
      <TabBar />
    </div>
  );
}

/** Bare flow layout (onboarding, auth, call): centered column, no tabs */
export function FlowShell({ children, wide }: { children: ReactNode; wide?: boolean }) {
  return <main id="main" className={wide ? 'min-h-screen' : 'mx-auto min-h-screen max-w-md px-4 pb-10 md:max-w-lg md:pt-6'}><Suspense>{children}</Suspense></main>;
}

/** Guest gate: shows a sign-in sheet and returns to the same step after sign-in (Brief §8.10) */
export function RequireAuth({ children }: { children: ReactNode }) {
  const signedIn = useApp((s) => s.signedIn); const hydrated = useApp((s) => s.hydrated);
  const t = useT(); const router = useRouter(); const href = useHref(); const pathname = usePathname();
  const [open, setOpen] = useState(true);
  useEffect(() => { if (hydrated && !signedIn) setOpen(true); }, [hydrated, signedIn]);
  if (!hydrated) return null;
  if (signedIn) return <>{children}</>;
  const go = () => { useApp.getState().setReturnTo(pathname + window.location.search); router.push(href('/app/auth/phone')); };
  return (
    <>
      <div className="flex flex-col items-center px-6 py-20 text-center">
        <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-primary-50 text-primary-600"><LogIn className="h-8 w-8" aria-hidden /></div>
        <h2 className="text-h2">{t('auth.signInRequired')}</h2>
        <p className="mt-1.5 max-w-xs text-sm text-ink-500">{t('auth.signInRequiredBody')}</p>
        <Button className="mt-5" icon={Phone} onClick={go}>{t('welcome.continuePhone')}</Button>
      </div>
      <BottomSheet open={open} onClose={() => setOpen(false)} title={t('auth.signInRequired')} closeLabel={t('a11y.close')}>
        <p className="mb-4 text-sm text-ink-500">{t('auth.signInRequiredBody')}</p>
        <Button block size="lg" icon={Phone} onClick={go}>{t('welcome.continuePhone')}</Button>
        <Button block variant="ghost" className="mt-2" onClick={() => router.back()}>{t('common.back')}</Button>
      </BottomSheet>
    </>
  );
}

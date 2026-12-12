import Link from 'next/link';
import { Download, Menu, Phone } from 'lucide-react';
import type { Locale } from '@eyadti/i18n';
import { getT, lp } from '@/lib/i18n-server';
import { Logo } from '@/components/ui/static';
import { LanguageToggle } from '@/components/domain';

export function SiteHeader({ lang, dark }: { lang: Locale; dark?: boolean }) {
  const t = getT(lang);
  const links = [['/doctors', 'web.nav.doctors'], ['/specialties/internal', 'web.nav.specialties'], ['/#how', 'web.nav.how'], ['/for-doctors', 'web.nav.forDoctors'], ['/help', 'web.nav.help']] as const;
  return (
    <header className={dark ? 'absolute inset-x-0 top-0 z-30 text-white' : 'sticky top-0 z-30 border-b border-border bg-surface/90 backdrop-blur'}>
      <div className="mx-auto flex h-16 max-w-6xl items-center gap-2 px-3 md:gap-6 md:px-6">
        <Link href={lp(lang, '/')} aria-label={t('brand.name')}><Logo lang={lang} light={dark} /></Link>
        <nav aria-label="Primary" className="hidden flex-1 items-center gap-1 lg:flex">
          {links.map(([p, k]) => <Link key={p} href={lp(lang, p)} className={`rounded-lg px-3 py-2 text-sm font-semibold ${dark ? 'text-white/85 hover:bg-white/10' : 'text-ink-700 hover:bg-bg-alt dark:text-ink-900'}`}>{t(k)}</Link>)}
        </nav>
        <div className="ms-auto flex items-center gap-1">
          <LanguageToggle light={dark} />
          <Link href={lp(lang, '/app')} className="inline-flex min-h-[44px] items-center whitespace-nowrap rounded-button bg-gradient-brand px-3 text-sm font-bold text-white shadow-sm md:px-4">{t('web.nav.openApp')}</Link>
          <details className="relative lg:hidden">
            <summary aria-label={t('a11y.openMenu')} className={`flex h-11 w-11 cursor-pointer list-none items-center justify-center rounded-full ${dark ? 'hover:bg-white/10' : 'hover:bg-bg-alt'}`}><Menu className="h-5 w-5" aria-hidden /></summary>
            <div className="absolute end-0 mt-2 w-56 rounded-card border border-border bg-surface p-2 text-ink-900 shadow-xl">
              {links.map(([p, k]) => <Link key={p} href={lp(lang, p)} className="block rounded-lg px-3 py-2.5 text-sm font-semibold hover:bg-bg-alt">{t(k)}</Link>)}
              <Link href={lp(lang, '/download')} className="block rounded-lg px-3 py-2.5 text-sm font-semibold hover:bg-bg-alt">{t('web.nav.download')}</Link>
            </div>
          </details>
        </div>
      </div>
    </header>
  );
}

export function SiteFooter({ lang }: { lang: Locale }) {
  const t = getT(lang);
  const cols: [string, [string, string][]][] = [
    ['web.footer.patients', [['/doctors', 'web.nav.doctors'], ['/#how', 'web.nav.how'], ['/help', 'web.nav.help'], ['/download', 'web.nav.download']]],
    ['web.footer.doctors', [['/for-doctors', 'web.nav.forDoctors']]],
    ['web.footer.legal', [['/legal/privacy', 'web.legal.privacy'], ['/legal/terms', 'web.legal.terms'], ['/legal/consent', 'web.legal.consent'], ['/legal/refund', 'web.legal.refund']]],
  ];
  return (
    <footer className="bg-gradient-hero text-white">
      <div className="mx-auto grid max-w-6xl gap-10 px-4 py-14 md:grid-cols-[1.4fr_1fr_1fr_1fr] md:px-6">
        <div><Logo lang={lang} light /><p className="mt-4 max-w-xs text-sm text-white/75">{t('web.footer.about')}</p>
          <p className="mt-4 inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1.5 text-sm font-semibold"><Phone className="h-4 w-4 text-[#FDA4AF]" aria-hidden />{t('web.footer.emergency')}</p></div>
        {cols.map(([h, ls]) => (
          <div key={h}><h2 className="text-sm font-bold text-primary-300">{t(h)}</h2>
            <ul className="mt-3 space-y-1">{ls.map(([p, k]) => <li key={p}><Link href={lp(lang, p)} className="inline-flex min-h-[36px] items-center text-sm text-white/80 hover:text-white">{t(k)}</Link></li>)}</ul></div>
        ))}
      </div>
      <div className="border-t border-white/10"><div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-5 text-xs text-white/60 md:px-6"><span>{t('web.footer.rights')}</span><Link href={lp(lang, '/gallery')} className="hover:text-white">{t('nav.gallery')}</Link></div></div>
    </footer>
  );
}

export function StoreBadges({ lang, light }: { lang: Locale; light?: boolean }) {
  const t = getT(lang);
  const cls = `inline-flex min-h-[52px] items-center gap-3 rounded-xl px-4 ${light ? 'bg-white text-ink-900' : 'bg-ink-900 text-white dark:bg-white dark:text-slate-900'}`;
  return (
    <div className="flex flex-wrap gap-3">
      <a href="#" className={cls} aria-label={t('web.app.appStore')}><svg viewBox="0 0 24 24" className="h-7 w-7" fill="currentColor" aria-hidden><path d="M16.4 12.6c0-2.5 2-3.6 2.1-3.7-1.2-1.7-3-1.9-3.6-2-1.5-.2-3 .9-3.8.9-.8 0-2-.9-3.3-.9-1.7 0-3.3 1-4.2 2.6-1.8 3.1-.5 7.7 1.3 10.2.9 1.2 1.9 2.6 3.2 2.6 1.3-.1 1.8-.8 3.3-.8s2 .8 3.3.8c1.4 0 2.3-1.3 3.1-2.5 1-1.4 1.4-2.8 1.4-2.9 0 0-2.8-1.1-2.8-4.3zM13.9 5.1c.7-.9 1.2-2 1-3.1-1 0-2.2.7-2.9 1.5-.6.7-1.2 1.9-1 3 1.1.1 2.2-.6 2.9-1.4z" /></svg>
        <span className="text-start leading-tight"><span className="block text-[10px] opacity-75">Download on the</span><span className="block text-base font-bold">App Store</span></span></a>
      <a href="#" className={cls} aria-label={t('web.app.googlePlay')}><svg viewBox="0 0 24 24" className="h-6 w-6" aria-hidden><path fill="#34A853" d="M3.6 1.8 13.5 12 3.6 22.2c-.4-.2-.6-.7-.6-1.2V3c0-.5.2-1 .6-1.2z" /><path fill="#FBBC04" d="m17 8.4-3.5 3.6 3.5 3.6 4-2.3c.9-.5.9-2 0-2.5z" /><path fill="#4285F4" d="M3.6 22.2 13.5 12l3.5 3.6L5.3 22.4c-.6.3-1.2.2-1.7-.2z" /><path fill="#EA4335" d="M3.6 1.8c.5-.4 1.1-.5 1.7-.2L17 8.4 13.5 12z" /></svg>
        <span className="text-start leading-tight"><span className="block text-[10px] opacity-75">GET IT ON</span><span className="block text-base font-bold">Google Play</span></span></a>
    </div>
  );
}
export { Download };

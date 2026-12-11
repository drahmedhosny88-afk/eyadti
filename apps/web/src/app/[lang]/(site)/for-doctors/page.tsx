import type { Metadata } from 'next';
import { CalendarSync, FileCheck2, QrCode, ShieldCheck, Users, Wallet } from 'lucide-react';
import { asLocale, getT } from '@/lib/i18n-server';
import { SiteFooter, SiteHeader } from '@/components/site/chrome';
import { IconTile } from '@/components/ui/static';
import { LeadForm } from '@/components/site/lead-form';

export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }): Promise<Metadata> {
  const t = getT(asLocale((await params).lang)); return { title: t('web.nav.forDoctors'), description: t('web.forDoctors.body') };
}
export default async function ForDoctors({ params }: { params: Promise<{ lang: string }> }) {
  const lang = asLocale((await params).lang); const t = getT(lang); const ar = getT('ar'); const en = getT('en');
  const feats = [[CalendarSync, 'teal', 1], [ShieldCheck, 'blue', 2], [FileCheck2, 'tealBlue', 3], [Wallet, 'amber', 4], [QrCode, 'rose', 5], [Users, 'teal', 6]] as const;
  return (
    <>
      <SiteHeader lang={lang} dark />
      <section className="relative overflow-hidden bg-gradient-hero pb-16 pt-32 text-white">
        <div aria-hidden className="absolute -end-24 top-10 h-96 w-96 rounded-full bg-[rgba(45,212,191,.55)] opacity-40 blur-3xl" />
        <div className="relative mx-auto grid max-w-6xl gap-10 px-4 md:px-6 lg:grid-cols-[1.2fr_1fr]">
          <div>
            {/* Bilingual labels allowed only here, echoing the ERP (Brief §3.2) */}
            <p className="text-sm font-semibold text-primary-300">{en('web.nav.forDoctors')} <span className="text-white/60">/ {ar('web.nav.forDoctors')}</span></p>
            <h1 className="mt-3 text-[40px] font-extrabold leading-tight md:text-[52px]">{t('web.forDoctors.title')}</h1>
            <p className="mt-4 max-w-xl text-lg text-white/80">{t('web.forDoctors.body')}</p>
          </div>
          <div className="glass rounded-3xl p-6"><h2 className="text-h2">{t('web.forDoctors.leadTitle')}</h2><p className="mt-1 text-sm text-white/75">{t('web.forDoctors.leadBody')}</p><div className="mt-5"><LeadForm /></div></div>
        </div>
      </section>
      <main id="main" className="mx-auto max-w-6xl px-4 py-20 md:px-6">
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {feats.map(([I, tone, n]) => (
            <div key={n} className="rounded-card border border-border bg-surface p-6 shadow-card">
              <IconTile icon={I} tone={tone} size={48} />
              <h2 className="mt-4 text-h2">{t(`web.forDoctors.f${n}`)}</h2>
              <p className="text-xs font-semibold text-ink-400">{lang === 'ar' ? en(`web.forDoctors.f${n}`) : ar(`web.forDoctors.f${n}`)}</p>
              <p className="mt-2 text-ink-500">{t(`web.forDoctors.f${n}b`)}</p>
            </div>
          ))}
        </div>
      </main>
      <SiteFooter lang={lang} />
    </>
  );
}

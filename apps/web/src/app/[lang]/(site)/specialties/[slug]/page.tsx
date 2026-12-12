import { isAvailableCountry } from '@eyadti/core';
import { CountrySync } from '@/components/domain';
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { api, specialtyIds } from '@eyadti/mocks';
import type { SpecialtyId } from '@eyadti/types';
import { asLocale, getT, lp } from '@/lib/i18n-server';
import { SiteFooter, SiteHeader } from '@/components/site/chrome';
import { DirectoryCard } from '@/components/site/directory';
import { IconTile } from '@/components/ui/static';
import { specialtyMeta } from '@/components/specialty-meta';

export function generateStaticParams() { return specialtyIds.flatMap((s) => [{ lang: 'ar', slug: s }, { lang: 'en', slug: s }]); }
export async function generateMetadata({ params }: { params: Promise<{ lang: string; slug: string }> }): Promise<Metadata> {
  const p = await params; const t = getT(asLocale(p.lang)); const sp = t(`specialty.${p.slug}`);
  return { title: t('web.specPage.doctors', { specialty: sp }), description: t('web.specPage.book', { specialty: sp }) };
}
export default async function Specialty({ params, searchParams }: { params: Promise<{ lang: string; slug: string }>; searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const p = await params; const lang = asLocale(p.lang); const t = getT(lang);
  const urlCountry = (await searchParams).country; const country = isAvailableCountry(urlCountry) ? urlCountry : 'eg';
  if (!(specialtyIds as readonly string[]).includes(p.slug)) notFound();
  const s = p.slug as SpecialtyId; const res = await api.listDoctors({ specialty: s, country });
  return (
    <>
      <SiteHeader lang={lang} /><CountrySync urlCountry={typeof urlCountry === 'string' ? urlCountry : undefined} />
      <main id="main" className="mx-auto max-w-6xl px-4 py-10 md:px-6">
        <div className="flex flex-wrap items-center gap-5 rounded-3xl bg-gradient-hero p-8 text-white">
          <IconTile icon={specialtyMeta[s].icon} tone={specialtyMeta[s].tone} size={64} />
          <div className="max-w-2xl"><h1 className="text-[32px]">{t('web.specPage.doctors', { specialty: t(`specialty.${s}`) })}</h1><p className="mt-2 text-white/80">{t(`specialtyDesc.${s}`)}</p></div>
        </div>
        <nav aria-label={t('web.specs.title')} className="no-scrollbar mt-6 flex gap-2 overflow-x-auto">
          {specialtyIds.map((x) => <Link key={x} href={lp(lang, `/specialties/${x}`)} aria-current={x === s ? 'page' : undefined} className={`inline-flex min-h-[40px] flex-none items-center rounded-full border px-4 text-sm font-semibold ${x === s ? 'border-primary-600 bg-primary-50 text-primary-700' : 'border-border bg-surface'}`}>{t(`specialty.${x}`)}</Link>)}
        </nav>
        <p className="mt-6 text-sm font-semibold text-ink-500">{t('search.results', { count: res.total })}</p>
        <div className="mt-3 grid gap-3 lg:grid-cols-2">{res.items.map((d) => <DirectoryCard key={d.id} d={d} lang={lang} />)}</div>
      </main>
      <SiteFooter lang={lang} />
    </>
  );
}

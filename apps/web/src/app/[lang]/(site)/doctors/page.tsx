import type { Metadata } from 'next';
import Link from 'next/link';
import { api } from '@eyadti/mocks';
import { asLocale, getT, lp } from '@/lib/i18n-server';
import { SiteFooter, SiteHeader } from '@/components/site/chrome';
import { DirectoryCard, DirectoryFilters, parseFilters } from '@/components/site/directory';
import { CountrySync } from '@/components/domain';

export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }): Promise<Metadata> {
  const t = getT(asLocale((await params).lang)); return { title: t('web.directory.title'), description: t('web.directory.body') };
}

export default async function Directory({ params, searchParams }: { params: Promise<{ lang: string }>; searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const lang = asLocale((await params).lang); const t = getT(lang); const sp = await searchParams;
  const f = parseFilters(sp); const res = await api.listDoctors(f);
  const pages = Math.max(1, Math.ceil(res.total / res.pageSize));
  const qs = (page: number) => { const u = new URLSearchParams(Object.entries(sp).filter(([, v]) => typeof v === 'string') as [string, string][]); u.set('page', String(page)); return `?${u}`; };
  return (
    <>
      <SiteHeader lang={lang} /><CountrySync urlCountry={typeof sp.country === 'string' ? sp.country : undefined} />
      <main id="main" className="mx-auto max-w-6xl px-4 py-10 md:px-6">
        <h1 className="text-[32px]">{t('web.directory.title')}</h1><p className="mt-1 text-ink-500">{t('web.directory.body')}</p>
        <div className="mt-8 grid gap-6 lg:grid-cols-[280px_1fr]">
          <aside className="lg:sticky lg:top-24 lg:self-start"><DirectoryFilters lang={lang} f={f} action={lp(lang, '/doctors')} /></aside>
          <section aria-live="polite">
            <p className="mb-3 text-sm font-semibold text-ink-500">{t('search.results', { count: res.total })}</p>
            {res.items.length === 0 ? (
              <div className="rounded-card border border-dashed border-border p-10 text-center"><p className="text-h2">{t('search.emptyTitle')}</p><p className="mt-1 text-ink-500">{t('search.emptyBody')}</p><Link href={lp(lang, '/doctors')} className="mt-4 inline-flex min-h-[44px] items-center font-bold text-cyan-700">{t('common.clearFilters')}</Link></div>
            ) : <div className="space-y-3">{res.items.map((d) => <DirectoryCard key={d.id} d={d} lang={lang} />)}</div>}
            {pages > 1 && (
              <nav aria-label="Pagination" className="mt-6 flex items-center justify-between">
                {res.page > 1 ? <Link rel="prev" href={qs(res.page - 1)} className="inline-flex min-h-[44px] items-center rounded-button border border-border px-4 font-semibold">{t('web.directory.prev')}</Link> : <span />}
                <span className="text-sm text-ink-500">{t('web.directory.page', { n: res.page, total: pages })}</span>
                {res.page < pages ? <Link rel="next" href={qs(res.page + 1)} className="inline-flex min-h-[44px] items-center rounded-button border border-border px-4 font-semibold">{t('web.directory.nextPage')}</Link> : <span />}
              </nav>
            )}
          </section>
        </div>
      </main>
      <SiteFooter lang={lang} />
    </>
  );
}

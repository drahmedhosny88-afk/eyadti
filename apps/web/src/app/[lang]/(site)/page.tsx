import Link from 'next/link';
import { QRCodeSVG } from 'qrcode.react';
import { CalendarCheck, ChevronDown, CreditCard, HeartPulse, Lock, MapPin, ReceiptText, Search, ShieldCheck, Stethoscope, Video, Zap } from 'lucide-react';
import { api, areaIds, countryOf, doctors, specialtyIds } from '@eyadti/mocks';
import { isAvailableCountry, money, num } from '@eyadti/core';
import { CountrySync } from '@/components/domain';
import { asLocale, getT, lp } from '@/lib/i18n-server';
import { SiteFooter, SiteHeader, StoreBadges } from '@/components/site/chrome';
import { Avatar, Badge, IconTile } from '@/components/ui/static';
import { specialtyMeta } from '@/components/specialty-meta';

export default async function Home({ params, searchParams }: { params: Promise<{ lang: string }>; searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const lang = asLocale((await params).lang); const t = getT(lang); const c = { locale: lang, digits: 'western' as const };
  const urlCountry = (await searchParams).country; const country = isAvailableCountry(urlCountry) ? urlCountry : 'eg';
  const inCountry = doctors.filter((d) => countryOf(d.clinic?.area) === country);
  const online = (await api.listDoctors({ onlineNow: true, pageSize: 4, country })).items;
  return (
    <>
      <SiteHeader lang={lang} dark /><CountrySync urlCountry={typeof urlCountry === 'string' ? urlCountry : undefined} />
      {/* Hero */}
      <section className="relative overflow-hidden bg-gradient-hero pb-20 pt-32 text-white">
        <div aria-hidden className="absolute -start-24 top-10 h-96 w-96 rounded-full bg-[rgba(45,212,191,.55)] opacity-40 blur-3xl" />
        <div aria-hidden className="absolute -end-24 top-40 h-96 w-96 rounded-full bg-[rgba(59,130,246,.55)] opacity-40 blur-3xl" />
        <div aria-hidden className="absolute bottom-0 start-1/3 h-64 w-64 rounded-full bg-[rgba(251,191,36,.22)] blur-3xl" />
        <div className="relative mx-auto grid max-w-6xl items-center gap-12 px-4 md:px-6 lg:grid-cols-[1.15fr_1fr]">
          <div>
            <Badge tone="dark" icon={ShieldCheck}>{t('badges.notRecorded')}</Badge>
            <h1 className="mt-5 text-[40px] font-extrabold leading-[1.15] md:text-[56px]">{t('web.hero.title')}<br /><span className="text-gradient-highlight">{t('web.hero.titleHl')}</span></h1>
            <p className="mt-5 max-w-xl text-lg text-white/80">{t('web.hero.body')}</p>
            <form action={lp(lang, '/doctors')} className="glass mt-8 grid gap-2 rounded-2xl p-2 sm:grid-cols-[1fr_1fr_auto]" role="search">
              <input type="hidden" name="country" value={country} />
              <label className="sr-only" htmlFor="h-sp">{t('web.hero.specialty')}</label>
              <select id="h-sp" name="specialty" className="min-h-[52px] rounded-xl bg-white px-3 font-semibold text-ink-900 outline-none focus:ring-4 focus:ring-primary-300/50">
                <option value="">{t('web.hero.anySpecialty')}</option>{specialtyIds.filter((s) => inCountry.some((d) => d.specialty === s)).map((s) => <option key={s} value={s}>{t(`specialty.${s}`)}</option>)}
              </select>
              <label className="sr-only" htmlFor="h-ar">{t('web.hero.area')}</label>
              <select id="h-ar" name="area" className="min-h-[52px] rounded-xl bg-white px-3 font-semibold text-ink-900 outline-none focus:ring-4 focus:ring-primary-300/50">
                <option value="">{t('web.hero.anyArea')}</option>{areaIds.filter((a) => countryOf(a) === country).map((a) => <option key={a} value={a}>{t(`area.${a}`)}</option>)}
              </select>
              <button className="inline-flex min-h-[52px] items-center justify-center gap-2 rounded-xl bg-gradient-brand px-6 font-bold text-white"><Search className="h-5 w-5" aria-hidden />{t('web.hero.search')}</button>
            </form>
            <dl className="mt-8 flex flex-wrap gap-8">
              {([[String(doctors.length), 'web.hero.stat1'], ['0', 'web.hero.stat2'], [lang === 'ar' ? '٦٠ ث' : '60s', 'web.hero.stat3']] as const).map(([v, k]) => <div key={k}><dt className="text-sm text-white/70">{t(k)}</dt><dd className="text-h1 text-primary-300">{v}</dd></div>)}
            </dl>
          </div>
          {/* Hero visual: phone mock */}
          <div className="relative mx-auto hidden w-[320px] lg:block" aria-hidden>
            <div className="rounded-[44px] border border-white/15 bg-white/5 p-3 shadow-2xl backdrop-blur">
              <div className="overflow-hidden rounded-[34px] bg-bg text-ink-900">
                <div className="bg-gradient-hero px-5 pb-6 pt-8 text-white"><p className="text-sm text-white/70">{t('home.upcoming')}</p><p className="text-h2">{online[0] ? online[0].name[lang] : ''}</p>
                  <p className="mt-1 inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs"><Video className="h-3.5 w-3.5" />{t('visitType.virtual')}</p></div>
                <div className="space-y-3 p-4">
                  {online.slice(0, 3).map((d) => (
                    <div key={d.id} className="flex items-center gap-3 rounded-2xl border border-border bg-surface p-3"><Avatar gender={d.gender} name={d.name[lang]} size={40} online />
                      <div className="flex-1"><p className="text-sm font-bold">{d.name[lang]}</p><p className="text-xs text-ink-500">{t(`specialty.${d.specialty}`)}</p></div><span className="text-xs font-bold text-primary-700">{money(d.fees.virtual ?? 0, c, d.currency)}</span></div>
                  ))}
                </div>
              </div>
            </div>
            <div className="glass absolute -start-16 bottom-16 flex items-center gap-2 rounded-2xl px-4 py-3 text-sm font-semibold text-white"><ShieldCheck className="h-5 w-5 text-primary-300" />{t('badges.notRecorded')}</div>
          </div>
        </div>
      </section>

      <main id="main">
        {/* How it works */}
        <section id="how" className="mx-auto max-w-6xl scroll-mt-20 px-4 py-20 md:px-6">
          <h2 className="text-center text-[32px]">{t('web.how.title')}</h2>
          <ol className="mt-12 grid gap-6 md:grid-cols-3">
            {([[Search, 'teal', 1], [CalendarCheck, 'blue', 2], [HeartPulse, 'tealBlue', 3]] as const).map(([I, tone, n]) => (
              <li key={n} className="relative rounded-card border border-border bg-surface p-6 shadow-card">
                <span className="absolute end-5 top-5 text-[40px] font-extrabold text-border">{num(n, c)}</span>
                <IconTile icon={I} tone={tone} size={52} />
                <h3 className="mt-5 text-h2">{t(`web.how.s${n}`)}</h3><p className="mt-2 text-ink-500">{t(`web.how.s${n}b`)}</p>
              </li>
            ))}
          </ol>
        </section>

        {/* Online now */}
        <section className="bg-bg-alt py-20">
          <div className="mx-auto max-w-6xl px-4 md:px-6">
            <div className="flex flex-wrap items-end justify-between gap-4"><div><h2 className="text-[32px]">{t('web.online.title')}</h2><p className="mt-1 text-ink-500">{t('web.online.body')}</p></div>
              <Link href={lp(lang, '/doctors?online=1')} className="inline-flex min-h-[44px] items-center font-bold text-cyan-700">{t('common.seeAll')} →</Link></div>
            <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {online.map((d) => (
                <Link key={d.id} href={lp(lang, `/doctors/${d.slug}`)} className="rounded-card border border-border bg-surface p-5 shadow-card transition hover:-translate-y-0.5 hover:border-primary-300">
                  <Avatar gender={d.gender} name={d.name[lang]} size={64} online />
                  <h3 className="mt-3 font-extrabold">{d.name[lang]}</h3><p className="text-sm text-ink-500">{t(`specialty.${d.specialty}`)}</p>
                  <div className="mt-3 flex flex-wrap gap-1.5"><Badge tone="online" dot>{t('badges.onlineNow')}</Badge>{d.usesEyadtiErp && <Badge tone="eyadti" icon={Zap}>{t('badges.eyadti')}</Badge>}</div>
                  <p className="mt-3 flex items-center justify-between text-sm"><span className="font-bold text-amber-500">★ {d.rating}</span><span className="font-bold">{money(d.fees.virtual ?? d.fees.physical ?? 0, c, d.currency)}</span></p>
                </Link>
              ))}
            </div>
          </div>
        </section>

        {/* Specialties */}
        <section className="mx-auto max-w-6xl px-4 py-20 md:px-6">
          <h2 className="text-[32px]">{t('web.specs.title')}</h2>
          <div className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
            {specialtyIds.map((s) => (
              <Link key={s} href={lp(lang, `/specialties/${s}`)} className="flex items-center gap-3 rounded-card border border-border bg-surface p-4 transition hover:border-primary-300">
                <IconTile icon={specialtyMeta[s].icon} tone={specialtyMeta[s].tone} size={44} /><span className="font-bold">{t(`specialty.${s}`)}</span>
              </Link>
            ))}
          </div>
        </section>

        {/* ERP connection */}
        <section className="mx-auto max-w-6xl px-4 md:px-6">
          <div className="relative overflow-hidden rounded-3xl bg-gradient-brand p-8 text-white md:p-12">
            <div aria-hidden className="absolute -end-20 -top-20 h-72 w-72 rounded-full bg-white/10" />
            <div className="relative max-w-2xl"><Badge tone="dark" icon={Zap}>{t('badges.eyadti')}</Badge><h2 className="mt-4 text-[32px]">{t('web.erp.title')}</h2><p className="mt-3 text-lg text-white/90">{t('web.erp.body')}</p></div>
          </div>
        </section>

        {/* Trust */}
        <section className="mx-auto max-w-6xl px-4 py-20 md:px-6">
          <h2 className="text-center text-[32px]">{t('web.trust.title')}</h2>
          <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {([[ShieldCheck, 'teal', 1], [Lock, 'blue', 2], [CreditCard, 'amber', 3], [ReceiptText, 'tealBlue', 4]] as const).map(([I, tone, n]) => (
              <div key={n} className="rounded-card border border-border bg-surface p-6"><IconTile icon={I} tone={tone} size={48} /><h3 className="mt-4 text-h2">{t(`web.trust.t${n}`)}</h3><p className="mt-1.5 text-sm text-ink-500">{t(`web.trust.t${n}b`)}</p></div>
            ))}
          </div>
        </section>

        {/* App download */}
        <section className="bg-gradient-hero text-white">
          <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-10 px-4 py-16 md:px-6">
            <div className="max-w-lg"><h2 className="text-[32px]">{t('web.app.title')}</h2><p className="mt-3 text-white/80">{t('web.app.body')}</p><div className="mt-6"><StoreBadges lang={lang} light /></div></div>
            <div className="glass flex flex-col items-center rounded-3xl p-5"><div className="rounded-xl bg-white p-3"><QRCodeSVG value="https://eyadti.app/download" size={132} /></div><p className="mt-3 text-sm text-white/80">{t('web.app.scan')}</p></div>
          </div>
        </section>

        {/* FAQ */}
        <section className="mx-auto max-w-3xl px-4 py-20 md:px-6">
          <h2 className="text-center text-[32px]">{t('web.faq.title')}</h2>
          <div className="mt-8 space-y-3">
            {[1, 2, 3, 4, 5, 6].map((n) => (
              <details key={n} className="group rounded-card border border-border bg-surface px-5 open:shadow-card">
                <summary className="flex min-h-[60px] cursor-pointer list-none items-center justify-between gap-3 font-bold">{t(`web.faq.q${n}`)}<ChevronDown className="h-5 w-5 flex-none text-ink-400 transition group-open:rotate-180" aria-hidden /></summary>
                <p className="pb-5 text-ink-500">{t(`web.faq.a${n}`)}</p>
              </details>
            ))}
          </div>
        </section>
      </main>
      <SiteFooter lang={lang} />
    </>
  );
}
export { MapPin, Stethoscope };

import Link from 'next/link';
import { MapPin, ShieldCheck, Stethoscope, Video, Zap } from 'lucide-react';
import type { Doctor, DoctorFilters } from '@eyadti/types';
import { areaIds, countryOf, specialtyIds } from '@eyadti/mocks';
import { countries, isAvailableCountry, money } from '@eyadti/core';
import type { Locale } from '@eyadti/i18n';
import { getT, lp } from '@/lib/i18n-server';
import { Avatar, Badge } from '@/components/ui/static';

export function DirectoryFilters({ lang, f, action }: { lang: Locale; f: DoctorFilters; action: string }) {
  const t = getT(lang);
  const sel = 'min-h-[44px] w-full rounded-input border border-border bg-bg-alt px-3 text-sm font-semibold outline-none focus:border-primary-600';
  return (
    <form action={action} className="grid gap-3 rounded-card border border-border bg-surface p-4 sm:grid-cols-2 lg:grid-cols-1" aria-label={t('common.filters')}>
      <input type="hidden" name="country" value={f.country ?? 'eg'} />
      <label className="text-sm font-semibold">{t('search.specialty')}<select name="specialty" defaultValue={f.specialty ?? ''} className={sel + ' mt-1'}><option value="">{t('search.any')}</option>{specialtyIds.map((s) => <option key={s} value={s}>{t(`specialty.${s}`)}</option>)}</select></label>
      <label className="text-sm font-semibold">{t('search.area')}<select name="area" defaultValue={f.area ?? ''} className={sel + ' mt-1'}><option value="">{t('search.any')}</option>{areaIds.filter((a) => countryOf(a) === (f.country ?? 'eg')).map((a) => <option key={a} value={a}>{t(`area.${a}`)}</option>)}</select></label>
      <label className="text-sm font-semibold">{t('finder.s3')}<input type="search" name="q" defaultValue={f.q ?? ''} placeholder={t('finder.nameSearch')} className={sel + ' mt-1'} /></label>
      <label className="text-sm font-semibold">{t('search.visitType')}<select name="type" defaultValue={f.visitType ?? ''} className={sel + ' mt-1'}><option value="">{t('search.any')}</option><option value="virtual">{t('visitType.virtual')}</option><option value="physical">{t('visitType.physical')}</option></select></label>
      <label className="text-sm font-semibold">{t('search.price')}<select name="price" defaultValue={f.priceMax ?? ''} className={sel + ' mt-1'}><option value="">{t('search.any')}</option>{[300, 500, 700, 900].map((p) => <option key={p} value={p}>{t('search.priceUpTo', { p: money(p, { locale: lang, digits: 'western' }, countries[f.country ?? 'eg'].currency) })}</option>)}</select></label>
      <label className="text-sm font-semibold">{t('search.sort')}<select name="sort" defaultValue={f.sort ?? 'soonest'} className={sel + ' mt-1'}><option value="soonest">{t('search.sortSoonest')}</option><option value="price">{t('search.sortPrice')}</option><option value="rating">{t('search.sortRating')}</option></select></label>
      <div className="flex flex-wrap gap-x-4">
        <label className="flex min-h-[44px] items-center gap-2 text-sm font-semibold"><input type="checkbox" name="online" value="1" defaultChecked={!!f.onlineNow} className="h-5 w-5 accent-primary-600" />{t('search.onlineNow')}</label>
        <label className="flex min-h-[44px] items-center gap-2 text-sm font-semibold"><input type="checkbox" name="eyadti" value="1" defaultChecked={!!f.eyadtiOnly} className="h-5 w-5 accent-primary-600" />{t('search.eyadti')}</label>
      </div>
      <div className="flex gap-2 sm:col-span-2 lg:col-span-1"><button className="min-h-[44px] flex-1 rounded-button bg-gradient-brand font-bold text-white">{t('common.apply')}</button><Link href={action} className="inline-flex min-h-[44px] items-center rounded-button border border-border px-4 text-sm font-semibold text-cyan-700">{t('common.clearFilters')}</Link></div>
    </form>
  );
}

export function DirectoryCard({ d, lang }: { d: Doctor; lang: Locale }) {
  const t = getT(lang); const c = { locale: lang, digits: 'western' as const };
  return (
    <article className="flex gap-4 rounded-card border border-border bg-surface p-5 shadow-card">
      <Avatar gender={d.gender} name={d.name[lang]} size={72} online={d.onlineNow} />
      <div className="min-w-0 flex-1">
        <h3 className="text-h2"><Link href={lp(lang, `/doctors/${d.slug}`)} className="hover:text-primary-700">{d.name[lang]}</Link></h3>
        <p className="text-sm text-ink-500">{d.title ? `${d.title[lang]} · ` : ''}{t(`specialty.${d.specialty}`)}</p>
        <div className="mt-2 flex flex-wrap gap-1.5">
          {d.onlineNow && <Badge tone="online" dot>{t('badges.onlineNow')}</Badge>}{d.verified && <Badge tone="verified" icon={ShieldCheck}>{t('badges.verified')}</Badge>}{!d.acceptingBookings ? <Badge tone="warning">{t('badges.joiningSoon')}</Badge> : d.reviewsCount === 0 && <Badge tone="new">{t('badges.newOnEyadti')}</Badge>}{d.usesEyadtiErp && <Badge tone="eyadti" icon={Zap}>{t('badges.eyadti')}</Badge>}
        </div>
        <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm">
          {d.reviewsCount > 0 && <span className="font-bold text-amber-500">★ {d.rating} <span className="font-normal text-ink-500">({d.reviewsCount})</span></span>}
          {d.clinic && <span className="inline-flex items-center gap-1 text-ink-500"><MapPin className="h-4 w-4" aria-hidden />{t(`area.${d.clinic.area}`)}</span>}
          {d.fees.virtual != null && <span className="inline-flex items-center gap-1"><Video className="h-4 w-4 text-primary-600" aria-hidden />{money(d.fees.virtual, c, d.currency)}</span>}
          {d.fees.physical != null && <span className="inline-flex items-center gap-1"><Stethoscope className="h-4 w-4 text-primary-600" aria-hidden />{money(d.fees.physical, c, d.currency)}</span>}
        </div>
      </div>
      {d.acceptingBookings && <Link href={lp(lang, `/app/book/${d.id}/type`)} className="hidden min-h-[44px] items-center self-center rounded-button bg-gradient-brand px-5 text-sm font-bold text-white sm:inline-flex">{t('web.nav.openApp')}</Link>}
    </article>
  );
}

export function parseFilters(sp: Record<string, string | string[] | undefined>): DoctorFilters {
  const g = (k: string) => (typeof sp[k] === 'string' && sp[k] ? (sp[k] as string) : undefined);
  return {
    q: g('q'), specialty: g('specialty') as DoctorFilters['specialty'], area: g('area') as DoctorFilters['area'], country: isAvailableCountry(g('country')) ? (g('country') as DoctorFilters['country']) : 'eg', visitType: g('type') as DoctorFilters['visitType'],
    priceMax: g('price') ? Number(g('price')) : undefined, onlineNow: g('online') === '1' || undefined,
    eyadtiOnly: g('eyadti') === '1' || undefined, sort: (g('sort') as DoctorFilters['sort']) ?? 'soonest', page: Number(g('page') ?? 1), pageSize: 8,
  };
}

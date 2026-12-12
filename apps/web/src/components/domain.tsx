'use client';
import { useEffect, useMemo, useState, type ReactNode } from 'react';
import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import { usePathname, useRouter } from 'next/navigation';
import {
  Activity, ArrowLeft, Baby, Bell, Bone, Brain, BrainCircuit, CalendarDays, Camera, Check, ChevronDown, ChevronRight, Clock, CreditCard, Ear,
  FileText, Flower2, Globe, HeartPulse, Home, Landmark, Loader2, MapPin, Phone, Receipt, ShieldCheck, Smartphone, Smile, Sparkles, Stethoscope,
  Upload, User, Users, Video, Wallet, X, Zap, FolderHeart, type LucideIcon,
} from 'lucide-react';
import { addDays, startOfDay } from 'date-fns';
import type { Appointment, Doctor, PaymentMethod, Slot, SpecialtyId, VisitType } from '@eyadti/types';
import { api, doctorById } from '@eyadti/mocks';
import { canJoin, countryIds, isAvailableCountry, policyConfig, useApp } from '@eyadti/core';
import { cn } from '@/lib/cn';
import { useFmt, useHref, useNow } from '@/lib/hooks';
import { useLang, useT } from '@/lib/providers';
import { Avatar, Badge, Button, Chip, IconTile, RatingStars, Skeleton, type TileTone } from './ui/primitives';
import { BottomSheet } from './ui/overlays';

export { specialtyMeta } from './specialty-meta';

/* ───────── TopBar ───────── */
export function TopBar({ title, back, end, transparent }: { title?: string; back?: string | true; end?: ReactNode; transparent?: boolean }) {
  const router = useRouter(); const t = useT();
  return (
    <header className={cn('sticky top-0 z-30 flex min-h-[56px] items-center gap-2 px-2 md:px-0', transparent ? '' : 'border-b border-border bg-surface/90 backdrop-blur md:static md:border-0 md:bg-transparent md:backdrop-blur-0')}>
      {back && (
        <button onClick={() => (back === true ? router.back() : router.push(back))} aria-label={t('a11y.back')} className="flex h-11 w-11 items-center justify-center rounded-full hover:bg-bg-alt">
          <ArrowLeft className="rtl-flip h-5 w-5" aria-hidden />
        </button>
      )}
      {title && <h1 className="flex-1 truncate text-[18px] font-extrabold md:text-h1">{title}</h1>}
      {!title && <div className="flex-1" />}
      {end}
    </header>
  );
}

/* ───────── LanguageToggle ───────── */
/** Website pages that are server-rendered per country: they carry the country in the URL (?country=) */
const countryPage = /^(\/en)?(\/doctors|\/specialties\/[^/]+)?\/?$/;

/**
 * Keeps a server-rendered website page in step with the country chosen in the header:
 * a ?country= in the URL wins; otherwise the saved choice is added to the URL.
 */
export function CountrySync({ urlCountry }: { urlCountry?: string }) {
  const hydrated = useApp((s) => s.hydrated); const router = useRouter();
  useEffect(() => {
    if (!hydrated) return;
    const saved = useApp.getState().country;
    if (urlCountry && isAvailableCountry(urlCountry)) { if (urlCountry !== saved) useApp.getState().setCountry(urlCountry); return; }
    if (saved !== 'eg') { const u = new URL(window.location.href); u.searchParams.set('country', saved); router.replace(u.pathname + u.search); }
  }, [hydrated, urlCountry, router]);
  return null;
}

/** Country selector: filters doctors + sets the phone dialling code. Sits next to the language switch. */
export function CountrySelect({ light }: { light?: boolean }) {
  const t = useT(); const country = useApp((s) => s.country); const pathname = usePathname(); const router = useRouter();
  const change = (c: 'eg' | 'ly') => {
    useApp.getState().setCountry(c);
    // website directory is server-rendered: carry the country in the URL
    if (countryPage.test(pathname)) { const u = new URL(window.location.href); u.searchParams.set('country', c); router.push(u.pathname + u.search); }
  };
  return (
    <label className={cn('relative inline-flex min-h-[44px] cursor-pointer items-center gap-1 whitespace-nowrap rounded-full ps-2 pe-6 text-sm font-semibold', light ? 'text-white hover:bg-white/10' : 'text-ink-700 hover:bg-bg-alt dark:text-ink-900')}>
      <MapPin className="h-4 w-4 flex-none" aria-hidden />
      <span className="sr-only">{t('country.label')}</span>
      <select value={country} onChange={(e) => change(e.target.value as 'eg' | 'ly')} aria-label={t('country.label')} className="cursor-pointer appearance-none bg-transparent outline-none">
        {countryIds.map((c) => <option key={c} value={c} className="text-ink-900">{t(`country.${c}`)}</option>)}
      </select>
      <ChevronDown className="pointer-events-none absolute end-2 h-3.5 w-3.5" aria-hidden />
    </label>
  );
}

export function LanguageToggle({ light, className }: { light?: boolean; className?: string }) {
  return <span className={cn('inline-flex flex-nowrap items-center', className)}><CountrySelect light={light} /><LangSwitch light={light} /></span>;
}
function LangSwitch({ light }: { light?: boolean }) {
  const lang = useLang(); const pathname = usePathname(); const t = useT();
  const target = lang === 'ar' ? `/en${pathname === '/' ? '' : pathname}` : pathname.replace(/^\/en/, '') || '/';
  return (
    <a href={target} hrefLang={lang === 'ar' ? 'en' : 'ar'} aria-label={t('a11y.langToggle')} onClick={() => useApp.getState().setLocale(lang === 'ar' ? 'en' : 'ar')}
      className={cn('inline-flex min-h-[44px] items-center gap-1 whitespace-nowrap rounded-full px-2 text-sm font-semibold', light ? 'text-white hover:bg-white/10' : 'text-ink-700 hover:bg-bg-alt dark:text-ink-900')}>
      <Globe className="h-4 w-4" aria-hidden />{lang === 'ar' ? 'English' : 'العربية'}
    </a>
  );
}

/* ───────── TabBar (patient app) ───────── */
const tabs: { key: string; path: string; icon: LucideIcon }[] = [
  { key: 'home', path: '/app', icon: Home }, { key: 'doctors', path: '/app/doctors', icon: Stethoscope },
  { key: 'appointments', path: '/app/appointments', icon: CalendarDays }, { key: 'records', path: '/app/records', icon: FolderHeart }, { key: 'account', path: '/app/account', icon: User },
];
export function TabBar({ variant = 'bottom' }: { variant?: 'bottom' | 'side' }) {
  const t = useT(); const href = useHref(); const pathname = usePathname().replace(/^\/en/, '') || '/';
  const isActive = (p: string) => (p === '/app' ? pathname === '/app' : pathname.startsWith(p));
  if (variant === 'side') return (
    <nav aria-label="Main" className="space-y-1">
      {tabs.map(({ key, path, icon: I }) => (
        <Link key={key} href={href(path)} aria-current={isActive(path) ? 'page' : undefined}
          className={cn('flex min-h-[44px] items-center gap-3 rounded-xl px-3 text-sm font-semibold', isActive(path) ? 'bg-primary-50 text-primary-700 dark:bg-primary-600/15 dark:text-primary-300' : 'text-ink-500 hover:bg-bg-alt')}>
          <I className="h-5 w-5" aria-hidden />{t(`nav.${key}`)}
        </Link>
      ))}
    </nav>
  );
  return (
    <nav aria-label="Main" className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-surface/95 pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden">
      <ul className="mx-auto flex max-w-lg">
        {tabs.map(({ key, path, icon: I }) => {
          const a = isActive(path);
          return (
            <li key={key} className="flex-1">
              <Link href={href(path)} aria-current={a ? 'page' : undefined} className={cn('flex min-h-[60px] flex-col items-center justify-center gap-0.5 text-[11px] font-semibold', a ? 'text-primary-600' : 'text-ink-400')}>
                <span className={cn('flex h-7 w-12 items-center justify-center rounded-full', a && 'bg-primary-50 dark:bg-primary-600/15')}><I className="h-[22px] w-[22px]" aria-hidden /></span>
                {t(`nav.${key}`)}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

/* ───────── StepProgress ───────── */
export function StepProgress({ steps, current }: { steps: string[]; current: number }) {
  const t = useT();
  return (
    <div>
      <p className="sr-only">{t('common.step', { n: current + 1, total: steps.length })}</p>
      <ol className="flex items-center gap-1.5" aria-hidden>
        {steps.map((s, i) => (
          <li key={s} className="flex flex-1 flex-col gap-1.5">
            <span className={cn('h-1.5 rounded-full', i < current ? 'bg-primary-600' : i === current ? 'bg-gradient-brand' : 'bg-border')} />
            <span className={cn('hidden truncate text-xs font-semibold md:block', i <= current ? 'text-ink-900' : 'text-ink-400')}>{s}</span>
          </li>
        ))}
      </ol>
    </div>
  );
}

/* ───────── DoctorCard ───────── */
export function DoctorCard({ d, href, compact }: { d: Doctor; href: string; compact?: boolean }) {
  const t = useT(); const f = useFmt();
  const minFee = Math.min(d.fees.virtual ?? 1e9, d.fees.physical ?? 1e9);
  if (compact) return (
    <Link href={href} className="block w-[220px] flex-none rounded-card border border-border bg-surface p-4 shadow-card transition hover:border-primary-300">
      <div className="flex items-center gap-3">
        <Avatar gender={d.gender} name={f.loc(d.name)} size={48} online={d.onlineNow} label={t('a11y.avatar', { name: f.loc(d.name) })} />
        <div className="min-w-0"><p className="truncate font-bold">{f.loc(d.name)}</p><p className="truncate text-xs text-ink-500">{t(`specialty.${d.specialty}`)}</p></div>
      </div>
      <div className="mt-3 flex items-center justify-between">
        {d.reviewsCount > 0 ? <RatingStars value={d.rating} label={t('a11y.rating', { r: d.rating })} size={14} /> : <span />}
        <span className="text-sm font-bold text-primary-700 dark:text-primary-300">{f.money(minFee, d?.currency)}</span>
      </div>
    </Link>
  );
  return (
    <Link href={href} className="group block rounded-card border border-border bg-surface p-4 shadow-card transition hover:border-primary-300 focus-visible:ring-4 focus-visible:ring-primary-600/20">
      <div className="flex gap-3.5">
        <Avatar gender={d.gender} name={f.loc(d.name)} size={64} online={d.onlineNow} label={t('a11y.avatar', { name: f.loc(d.name) })} />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-1.5">
            <h3 className="text-body font-extrabold">{f.loc(d.name)}</h3>
            {d.verified && <ShieldCheck className="h-4 w-4 text-secondary-600" aria-label={t('badges.verified')} />}
          </div>
          <p className="text-sm text-ink-500">{d.title ? `${f.loc(d.title)} · ` : ''}{t(`specialty.${d.specialty}`)}</p>
          <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1">
            {d.reviewsCount > 0 && <RatingStars value={d.rating} count={f.num(d.reviewsCount)} label={t('a11y.rating', { r: d.rating })} size={14} />}
            {d.clinic && <span className="inline-flex items-center gap-1 text-xs text-ink-500"><MapPin className="h-3.5 w-3.5" aria-hidden />{t(`area.${d.clinic.area}`)}</span>}
          </div>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {d.onlineNow && <Badge tone="online" dot>{t('badges.onlineNow')}</Badge>}
            {d.verified && <Badge tone="verified" icon={ShieldCheck}>{t('badges.verified')}</Badge>}
            {!d.acceptingBookings ? <Badge tone="warning">{t('badges.joiningSoon')}</Badge> : d.reviewsCount === 0 && !d.demo && <Badge tone="new">{t('badges.newOnEyadti')}</Badge>}
            {d.usesEyadtiErp && <Badge tone="eyadti" icon={Zap}>{t('badges.eyadti')}</Badge>}
          </div>
        </div>
      </div>
      {d.acceptingBookings && <div className="mt-3.5 flex items-center justify-between gap-3 border-t border-border pt-3 text-sm">
        <div className="flex items-center gap-1.5 text-ink-500"><Clock className="h-4 w-4 text-primary-600" aria-hidden />
          <span>{t('search.next')}: <b className="font-semibold text-ink-900">{d.nextAvailable ? f.dateTime(d.nextAvailable) : '—'}</b></span></div>
        <div className="flex items-center gap-2">
          {d.fees.virtual != null && <span className="inline-flex items-center gap-1 text-ink-500"><Video className="h-4 w-4" aria-hidden /><b className="text-ink-900">{f.money(d.fees.virtual, d?.currency)}</b></span>}
          {d.fees.physical != null && <span className="hidden items-center gap-1 text-ink-500 sm:inline-flex"><Stethoscope className="h-4 w-4" aria-hidden /><b className="text-ink-900">{f.money(d.fees.physical, d?.currency)}</b></span>}
        </div>
      </div>}
    </Link>
  );
}

/* ───────── SlotPicker ───────── */
export function SlotPicker({ doctor, type, value, onChange, refreshKey = 0 }: { doctor: Doctor; type: VisitType; value?: string; onChange: (iso: string) => void; refreshKey?: number }) {
  const t = useT(); const f = useFmt();
  const days = useMemo(() => Array.from({ length: 14 }, (_, i) => addDays(startOfDay(new Date()), i)), []);
  const [day, setDay] = useState(() => (value ? startOfDay(new Date(value)) : days.find((d) => d.getDay() !== 5)!));
  const q = useQuery({ queryKey: ['slots', doctor.id, day.toISOString(), type, refreshKey], queryFn: () => api.getSlots(doctor.id, day.toISOString(), type) });
  const groups = useMemo(() => {
    const s = q.data ?? [];
    return { morning: s.filter((x) => new Date(x.start).getHours() < 15), evening: s.filter((x) => new Date(x.start).getHours() >= 15) };
  }, [q.data]);
  const none = q.data && q.data.every((s) => !s.available);
  return (
    <div className="space-y-4">
      {doctor.usesEyadtiErp && <p className="flex items-center gap-1.5 text-sm font-semibold text-primary-700 dark:text-primary-300"><span className="relative flex h-2 w-2"><span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-primary-400 opacity-75" /><span className="relative inline-flex h-2 w-2 rounded-full bg-primary-600" /></span>{t('booking.liveFromClinic')}</p>}
      <div role="listbox" aria-label={t('booking.slotTitle')} className="no-scrollbar -mx-1 flex gap-2 overflow-x-auto px-1 pb-1">
        {days.map((d) => {
          const sel = d.getTime() === day.getTime();
          return (
            <button key={d.toISOString()} role="option" aria-selected={sel} onClick={() => setDay(d)}
              className={cn('flex min-h-[68px] w-[60px] flex-none flex-col items-center justify-center rounded-xl border text-center transition',
                sel ? 'border-transparent bg-gradient-brand text-white shadow-sm' : 'border-border bg-surface hover:border-primary-300')}>
              <span className={cn('text-[11px] font-semibold', sel ? 'text-white/85' : 'text-ink-500')}>{f.date(d, 'EEE')}</span>
              <span className="text-h2 font-extrabold leading-tight">{f.num(d.getDate())}</span>
              <span className={cn('text-[10px]', sel ? 'text-white/80' : 'text-ink-400')}>{d.getDay() === 5 ? t('booking.closed') : f.date(d, 'MMM')}</span>
            </button>
          );
        })}
      </div>
      {q.isLoading ? (
        <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">{Array.from({ length: 8 }).map((_, i) => <Skeleton key={i} className="h-11" />)}</div>
      ) : q.isError ? (
        <div className="text-center"><p className="text-sm text-danger">{t('states.errorTitle')}</p><Button variant="ghost" onClick={() => q.refetch()}>{t('common.retry')}</Button></div>
      ) : none || !q.data?.length ? (
        <div className="rounded-xl border border-dashed border-border p-6 text-center"><p className="font-bold">{t('booking.noSlots')}</p><p className="text-sm text-ink-500">{t('booking.noSlotsBody')}</p></div>
      ) : (
        (['morning', 'evening'] as const).map((g) => groups[g].length > 0 && (
          <div key={g}>
            <h3 className="mb-2 text-sm font-bold text-ink-500">{t(`booking.${g}`)}</h3>
            <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
              {groups[g].map((s: Slot) => {
                const sel = value === s.start;
                return (
                  <button key={s.start} disabled={!s.available} onClick={() => onChange(s.start)} aria-pressed={sel}
                    className={cn('min-h-[44px] rounded-xl border text-sm font-semibold transition',
                      !s.available ? 'cursor-not-allowed border-border bg-bg-alt text-ink-400 line-through' : sel ? 'border-primary-600 bg-primary-600 text-white' : 'border-border bg-surface hover:border-primary-600 hover:text-primary-700')}>
                    {f.time(s.start)}
                  </button>
                );
              })}
            </div>
          </div>
        ))
      )}
    </div>
  );
}

/* ───────── PriceRow ───────── */
export function PriceRow({ label, value, strong, tone }: { label: string; value: string; strong?: boolean; tone?: 'success' }) {
  return (
    <div className={cn('flex items-center justify-between gap-3 py-1.5', strong && 'border-t border-border pt-3 text-body')}>
      <span className={cn(strong ? 'font-bold' : 'text-sm text-ink-500')}>{label}</span>
      <span className={cn(strong ? 'text-h2 font-extrabold' : 'text-sm font-semibold', tone === 'success' && 'text-success-700')}>{value}</span>
    </div>
  );
}

/* ───────── PaymentMethodTile ───────── */
export const paymentIcons: Record<PaymentMethod | 'saved', LucideIcon> = { card: CreditCard, meeza: CreditCard, wallet: Smartphone, instapay: Landmark, fawry: Receipt, saved: Wallet };
export function PaymentMethodTile({ icon: I, title, sub, selected, onClick, badges }: { icon: LucideIcon; title: string; sub?: string; selected: boolean; onClick: () => void; badges?: ReactNode }) {
  return (
    <button type="button" role="radio" aria-checked={selected} onClick={onClick}
      className={cn('flex min-h-[64px] w-full items-center gap-3 rounded-xl border p-3.5 text-start transition', selected ? 'border-primary-600 bg-primary-50 ring-1 ring-primary-600 dark:bg-primary-600/10' : 'border-border bg-surface hover:border-primary-300')}>
      <span className={cn('flex h-11 w-11 flex-none items-center justify-center rounded-xl', selected ? 'bg-primary-600 text-white' : 'bg-bg-alt text-ink-700 dark:text-ink-500')}><I className="h-5 w-5" aria-hidden /></span>
      <span className="flex-1"><span className="block font-bold">{title}</span>{sub && <span className="block text-xs text-ink-500">{sub}</span>}</span>
      {badges}
      <span className={cn('flex h-6 w-6 flex-none items-center justify-center rounded-full border-2', selected ? 'border-primary-600 bg-primary-600' : 'border-ink-400')}>{selected && <Check className="h-3.5 w-3.5 text-white" strokeWidth={3} aria-hidden />}</span>
    </button>
  );
}

/* ───────── FileUploadTile ───────── */
export function FileUploadTile({ onPick, state, fileName, error, labels }: { onPick: (src: 'camera' | 'file', file?: File) => void; state: 'idle' | 'uploading' | 'done' | 'error'; fileName?: string; error?: string; labels: { title: string; body: string; camera: string; files: string; uploading: string } }) {
  return (
    <div className={cn('rounded-card border-2 border-dashed p-5 text-center', state === 'error' ? 'border-danger/50 bg-danger-50/50' : 'border-border bg-bg-alt/50')}>
      <div className="mx-auto mb-2 flex h-12 w-12 items-center justify-center rounded-xl bg-primary-50 text-primary-600 dark:bg-primary-600/15">
        {state === 'uploading' ? <Loader2 className="h-6 w-6 animate-spin" aria-hidden /> : state === 'done' ? <Check className="h-6 w-6" aria-hidden /> : <Upload className="h-6 w-6" aria-hidden />}
      </div>
      <p className="font-bold">{state === 'uploading' ? labels.uploading : state === 'done' && fileName ? fileName : labels.title}</p>
      <p className="text-xs text-ink-500">{labels.body}</p>
      {error && <p role="alert" className="mt-2 text-sm font-semibold text-danger">{error}</p>}
      <div className="mt-3 flex justify-center gap-2">
        <Button size="sm" variant="secondary" icon={Camera} onClick={() => onPick('camera')} disabled={state === 'uploading'}>{labels.camera}</Button>
        <label className={cn('inline-flex min-h-[40px] cursor-pointer items-center gap-2 rounded-button border border-border bg-surface px-3 text-sm font-semibold text-cyan-700 hover:bg-primary-50 dark:text-primary-300', state === 'uploading' && 'pointer-events-none opacity-50')}>
          <FileText className="h-[18px] w-[18px]" aria-hidden />{labels.files}
          <input type="file" className="sr-only" accept="image/*,.pdf" onChange={(e) => { const f = e.target.files?.[0]; if (f) onPick('file', f); e.target.value = ''; }} />
        </label>
      </div>
    </div>
  );
}

/* ───────── AppointmentCard ───────── */
export function AppointmentCard({ a, actions }: { a: Appointment; actions?: ReactNode }) {
  const t = useT(); const f = useFmt(); const now = useNow(30_000);
  const d = doctorById(a.doctorId)!;
  const tone = a.status === 'confirmed' || a.status === 'checked_in' ? 'success' : a.status === 'pending_payment' || a.status === 'held' ? 'warning' : a.status === 'cancelled' || a.status === 'no_show_doctor' || a.status === 'no_show_patient' ? 'danger' : 'neutral';
  const ms = new Date(a.start).getTime() - now;
  const member = useMemberName(a.forMemberId);
  return (
    <article className="rounded-card border border-border bg-surface p-4 shadow-card">
      <div className="flex items-start gap-3">
        <Avatar gender={d.gender} name={f.loc(d.name)} size={52} />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="font-extrabold">{f.loc(d.name)}</h3>
            <Badge tone={tone}>{t(`status.${a.status}`)}</Badge>
          </div>
          <p className="text-sm text-ink-500">{t(`specialty.${d.specialty}`)}</p>
          <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-sm">
            <span className="inline-flex items-center gap-1.5"><CalendarDays className="h-4 w-4 text-primary-600" aria-hidden />{f.dateTime(a.start)}</span>
            <span className="inline-flex items-center gap-1.5">{a.type === 'virtual' ? <Video className="h-4 w-4 text-primary-600" aria-hidden /> : <MapPin className="h-4 w-4 text-primary-600" aria-hidden />}{t(`visitType.${a.type}`)}</span>
            {member && <span className="inline-flex items-center gap-1.5"><Users className="h-4 w-4 text-primary-600" aria-hidden />{member}</span>}
          </div>
          {ms > 0 && ms < 864e5 && a.status === 'confirmed' && <p className="mt-1.5 text-xs font-semibold text-warning-700">{t('home.startsIn', { t: f.countdown(ms) })}</p>}
        </div>
      </div>
      {actions && <div className="mt-3.5 flex flex-wrap gap-2 border-t border-border pt-3.5">{actions}</div>}
    </article>
  );
}

export function useMemberName(id?: string) {
  const t = useT();
  const me = useQuery({ queryKey: ['me'], queryFn: api.getMe });
  if (!id) return null;
  const m = me.data?.familyMembers.find((x) => x.id === id);
  return m ? `${m.name} (${t(`relation.${m.relation}`)})` : null;
}

/** Standard actions for an appointment, used in list + detail */
export function apptActions(a: Appointment, href: (p: string) => string, t: (k: string) => string) {
  const now = new Date();
  const list: { label: string; href: string; primary?: boolean; disabled?: boolean; icon?: LucideIcon }[] = [];
  const upcoming = ['confirmed', 'held', 'pending_payment', 'checked_in'].includes(a.status) && new Date(a.start).getTime() > now.getTime() - 3600e3;
  if (upcoming) {
    if (a.status === 'pending_payment') list.push({ label: t('appts.pay'), href: href(`/app/book/${a.doctorId}/fawry?appt=${a.id}`), primary: true });
    if (a.type === 'virtual' && a.status === 'confirmed') list.push({ label: canJoin(a, now) ? t('appts.join') : t('appts.prep'), href: href(canJoin(a, now) ? `/app/visit/${a.id}/waiting` : `/app/visit/${a.id}/prep`), primary: true, icon: canJoin(a, now) ? Video : undefined });
    if (a.type === 'physical' && (a.status === 'confirmed' || a.status === 'checked_in')) list.push({ label: t('appts.checkIn'), href: href(`/app/visit/${a.id}/checkin`), primary: true }, { label: t('appts.directions'), href: `https://maps.google.com/?q=${doctorById(a.doctorId)?.clinic?.lat},${doctorById(a.doctorId)?.clinic?.lng}`, icon: MapPin });
    list.push({ label: t('appts.reschedule'), href: href(`/app/appointments/${a.id}?action=reschedule`) }, { label: t('appts.cancel'), href: href(`/app/appointments/${a.id}?action=cancel`) });
  } else if (a.status === 'completed') {
    list.push({ label: t('appts.summary'), href: href(`/app/visit/${a.id}/summary`), primary: true }, { label: t('appts.rate'), href: href(`/app/visit/${a.id}/review`) }, { label: t('appts.rebook'), href: href(`/app/doctors/${a.doctorId}`) });
  } else {
    list.push({ label: t('appts.rebook'), href: href(`/app/doctors/${a.doctorId}`) });
  }
  return list;
}

export function ActionLinks({ items }: { items: ReturnType<typeof apptActions> }) {
  return <>{items.map((x) => (
    <Link key={x.label} href={x.href} className={cn('inline-flex min-h-[40px] items-center gap-1.5 rounded-button px-3.5 text-sm font-semibold transition',
      x.primary ? 'bg-gradient-brand text-white hover:brightness-110' : 'border border-border bg-surface text-cyan-700 hover:bg-primary-50 dark:text-primary-300')}>
      {x.icon && <x.icon className="h-4 w-4" aria-hidden />}{x.label}
    </Link>
  ))}</>;
}

/* ───────── ProfileSwitcher ───────── */
export function ProfileSwitcher({ compact }: { compact?: boolean }) {
  const t = useT(); const [open, setOpen] = useState(false);
  const active = useApp((s) => s.activeProfile); const setActive = useApp((s) => s.setActiveProfile);
  const me = useQuery({ queryKey: ['me'], queryFn: api.getMe });
  const members = me.data?.familyMembers ?? [];
  const current = members.find((m) => m.id === active);
  const label = current ? current.name : me.data?.name ?? t('relation.self');
  return (
    <>
      <button onClick={() => setOpen(true)} aria-haspopup="dialog" className={cn('inline-flex min-h-[44px] items-center gap-2 rounded-full border border-border bg-surface pe-3 ps-1.5 text-sm font-semibold', compact && 'border-transparent bg-transparent')}>
        <Avatar name={label} size={32} />
        <span className="text-start"><span className="block text-[10px] font-medium leading-none text-ink-500">{t('home.bookingFor')}</span><span className="block leading-tight">{label}</span></span>
        <ChevronDown className="h-4 w-4 text-ink-400" aria-hidden />
      </button>
      <BottomSheet open={open} onClose={() => setOpen(false)} title={t('home.switchProfile')} closeLabel={t('a11y.close')}>
        <div className="space-y-2" role="radiogroup">
          {[{ id: undefined, name: me.data?.name ?? '', relation: 'self' as const }, ...members].map((m) => (
            <button key={m.id ?? 'self'} role="radio" aria-checked={active === m.id} onClick={() => { setActive(m.id); setOpen(false); }}
              className={cn('flex min-h-[56px] w-full items-center gap-3 rounded-xl border p-3 text-start', active === m.id ? 'border-primary-600 bg-primary-50 dark:bg-primary-600/10' : 'border-border')}>
              <Avatar name={m.name || '?'} size={40} />
              <span className="flex-1"><span className="block font-bold">{m.name}</span><span className="block text-xs text-ink-500">{t(`relation.${m.relation}`)}</span></span>
              {active === m.id && <Check className="h-5 w-5 text-primary-600" aria-hidden />}
            </button>
          ))}
          <Link href={useHref()('/app/account/family')} className="flex min-h-[48px] items-center justify-center gap-2 rounded-xl border border-dashed border-border text-sm font-semibold text-cyan-700 dark:text-primary-300">
            <Users className="h-4 w-4" aria-hidden />{t('family.add')}
          </Link>
        </div>
      </BottomSheet>
    </>
  );
}

/* ───────── PolicyBlock ───────── */
export function PolicyBlock({ defaultOpen, compact }: { defaultOpen?: boolean; compact?: boolean }) {
  const t = useT(); const [open, setOpen] = useState(!!defaultOpen);
  const items = ['full24', 'less24', 'noShow', 'doctor', 'tech', 'timing'];
  return (
    <section className="rounded-xl border border-border bg-bg-alt/60">
      <button onClick={() => setOpen(!open)} aria-expanded={open} className="flex min-h-[52px] w-full items-center justify-between gap-2 px-4 text-start font-bold">
        <span className="flex items-center gap-2"><ShieldCheck className="h-5 w-5 text-primary-600" aria-hidden />{t('booking.policyTitle')}</span>
        <ChevronDown className={cn('h-5 w-5 text-ink-400 transition', open && 'rotate-180')} aria-hidden />
      </button>
      {open && <ul className={cn('space-y-2 px-4 pb-4 text-sm text-ink-700 dark:text-ink-500', compact && 'text-xs')}>{items.map((k) => <li key={k} className="flex gap-2"><Check className="mt-0.5 h-4 w-4 flex-none text-primary-600" aria-hidden />{t(`policy.${k}`)}</li>)}</ul>}
    </section>
  );
}

/* ───────── EmergencyBanner (full-screen) ───────── */
export function EmergencyBanner({ onBack }: { onBack: () => void }) {
  const t = useT(); const lang = useLang();
  useEffect(() => { document.body.style.overflow = 'hidden'; return () => { document.body.style.overflow = ''; }; }, []);
  return (
    <div role="alertdialog" aria-modal="true" aria-labelledby="em-title" className="fixed inset-0 z-[70] flex flex-col bg-danger text-white">
      <div className="mx-auto flex w-full max-w-lg flex-1 flex-col justify-center px-6 py-10 text-center">
        <div className="mx-auto mb-6 flex h-20 w-20 items-center justify-center rounded-full bg-white/15"><Activity className="h-10 w-10" aria-hidden /></div>
        <h1 id="em-title" className="text-display">{t('emergency.title')}</h1>
        <p className="mt-4 text-h2 font-bold leading-relaxed" lang="ar" dir="rtl">{t('emergency.body')}</p>
        {lang === 'en' && <p className="mt-2 text-body text-white/90">{t('emergency.bodyEn')}</p>}
        <p className="mt-4 rounded-xl bg-white/10 p-3 text-sm">{t('emergency.note')}</p>
        <div className="mt-8 space-y-3">
          <a href="tel:123" className="flex min-h-[56px] items-center justify-center gap-2 rounded-button bg-white text-lg font-extrabold text-danger"><Phone className="h-5 w-5" aria-hidden />{t('emergency.call')}</a>
          <a href="https://www.google.com/maps/search/emergency+hospital/" target="_blank" rel="noreferrer" className="flex min-h-[56px] items-center justify-center gap-2 rounded-button border-2 border-white text-lg font-bold"><MapPin className="h-5 w-5" aria-hidden />{t('emergency.er')}</a>
        </div>
        <button onClick={onBack} className="mx-auto mt-6 min-h-[44px] text-sm font-semibold text-white/85 underline underline-offset-4">{t('emergency.back')}</button>
      </div>
    </div>
  );
}

/* ───────── SectionHeader ───────── */
export function SectionHeader({ title, href, linkLabel }: { title: string; href?: string; linkLabel?: string }) {
  return (
    <div className="mb-3 flex items-center justify-between">
      <h2 className="text-h2">{title}</h2>
      {href && <Link href={href} className="inline-flex min-h-[44px] items-center gap-1 text-sm font-semibold text-cyan-700 dark:text-primary-300">{linkLabel}<ChevronRight className="rtl-flip h-4 w-4" aria-hidden /></Link>}
    </div>
  );
}

/* ───────── NotRecorded badge ───────── */
export function NotRecorded({ dark }: { dark?: boolean }) {
  const t = useT();
  return <Badge tone={dark ? 'dark' : 'eyadti'} icon={ShieldCheck}>{t('badges.notRecorded')}</Badge>;
}

export { Bell, Chip, X };

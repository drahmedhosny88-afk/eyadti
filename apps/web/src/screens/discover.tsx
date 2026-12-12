'use client';
import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useParams, useRouter, useSearchParams } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import {
  ArrowRight, Bell, CalendarClock, ClipboardList, Globe, HeartPulse, Languages, MapPin, Navigation, Search, ShieldCheck, SlidersHorizontal, Star, Stethoscope, Video, X, Zap,
} from 'lucide-react';
import type { AreaId, Doctor, DoctorFilters, SpecialtyId, VisitType } from '@eyadti/types';
import { api, areaIds, countryOf, doctorById, specialtyIds } from '@eyadti/mocks';
import { canJoin, countries, durations, redFlags, severities, symptoms, track, triageResult, useApp, type RedFlag, type TriageAnswers } from '@eyadti/core';
import { cn } from '@/lib/cn';
import { useFmt, useHref, useNow } from '@/lib/hooks';
import { useLang, useT } from '@/lib/providers';
import { Avatar, Badge, Banner, Button, Card, Chip, IconTile, RatingStars, Skeleton } from '@/components/ui/primitives';
import { BottomSheet } from '@/components/ui/overlays';
import { EmptyState, ErrorState, ListSkeleton, QueryView } from '@/components/ui/states';
import { CountrySelect, DoctorCard, EmergencyBanner, LanguageToggle, PolicyBlock, ProfileSwitcher, SectionHeader, SlotPicker, specialtyMeta, StepProgress, TopBar } from '@/components/domain';

/* ───────── 8. Home ───────── */
export function HomeScreen() {
  const t = useT(); const f = useFmt(); const href = useHref(); const router = useRouter(); const now = useNow(1000);
  const signedIn = useApp((s) => s.signedIn); const medicalSkipped = useApp((s) => s.medicalSkipped);
  const me = useQuery({ queryKey: ['me'], queryFn: api.getMe, enabled: signedIn });
  const appts = useQuery({ queryKey: ['appointments'], queryFn: api.listAppointments, enabled: signedIn });
  const country = useApp((st) => st.country);
  const online = useQuery({ queryKey: ['doctors', { onlineNow: true, country }], queryFn: () => api.listDoctors({ onlineNow: true, country }) });
  const notifs = useQuery({ queryKey: ['notifications'], queryFn: api.listNotifications });
  const [q, setQ] = useState('');
  const hydrated = useApp((s) => s.hydrated); const guest = useApp((s) => s.guest);
  useEffect(() => { if (hydrated && !signedIn && !guest) router.replace(href('/app/welcome')); }, [hydrated, signedIn, guest]); // eslint-disable-line react-hooks/exhaustive-deps
  const upcoming = appts.data?.find((a) => ['confirmed', 'checked_in', 'pending_payment'].includes(a.status) && new Date(a.start).getTime() > now - 3600e3);
  const myDoctors = useMemo(() => [...new Set((appts.data ?? []).map((a) => a.doctorId))].map((id) => doctorById(id)!).slice(0, 6), [appts.data]);
  const isNew = signedIn && appts.data && appts.data.length === 0;
  const unread = notifs.data?.filter((n) => !n.read).length ?? 0;
  return (
    <div className="space-y-7 px-4 pt-3 md:px-0">
      <div className="flex items-center justify-between gap-3">
        {signedIn ? <ProfileSwitcher /> : <h1 className="text-h1">{t('home.greetingGuest')}</h1>}
        <div className="flex items-center">
          <LanguageToggle className="md:hidden" />
          <Link href={href('/app/notifications')} aria-label={t('nav.notifications')} className="relative flex h-11 w-11 items-center justify-center rounded-full hover:bg-bg-alt md:hidden">
            <Bell className="h-5 w-5" aria-hidden />{unread > 0 && <span className="absolute end-2 top-2 h-2.5 w-2.5 rounded-full border-2 border-surface bg-danger" />}
          </Link>
        </div>
      </div>
      {signedIn && me.data && <h1 className="-mt-3 text-h1">{t('home.greeting', { name: me.data.name.split(' ')[0] })}</h1>}

      <form role="search" onSubmit={(e) => { e.preventDefault(); router.push(href(`/app/doctors${q ? `?q=${encodeURIComponent(q)}` : ''}`)); }} className="relative">
        <Search className="pointer-events-none absolute start-4 top-1/2 h-5 w-5 -translate-y-1/2 text-ink-400" aria-hidden />
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={t('home.searchPh')} aria-label={t('home.searchPh')} className="min-h-[52px] w-full rounded-2xl border border-border bg-surface ps-12 pe-4 shadow-card outline-none focus:border-primary-600 focus:shadow-ring" />
      </form>

      <Link href={href('/app/triage')} className="relative block overflow-hidden rounded-3xl bg-gradient-hero p-5 text-white">
        <div aria-hidden className="absolute -end-10 -top-10 h-40 w-40 rounded-full bg-[rgba(45,212,191,.45)] blur-3xl" />
        <div className="relative flex items-center gap-4">
          <IconTile icon={HeartPulse} tone="teal" size={52} />
          <div className="flex-1"><h2 className="text-h2">{t('home.howFeel')}</h2><p className="mt-0.5 text-sm text-white/80">{t('home.howFeelBody')}</p></div>
          <span className="hidden items-center gap-1 rounded-full bg-white px-4 py-2 text-sm font-bold text-ink-900 sm:inline-flex">{t('home.start')}<ArrowRight className="rtl-flip h-4 w-4" aria-hidden /></span>
        </div>
      </Link>

      {signedIn && (appts.isLoading ? <Skeleton className="h-36 rounded-card" /> : appts.isError ? <ErrorState error={appts.error} onRetry={() => appts.refetch()} /> : upcoming ? (() => {
        const d = doctorById(upcoming.doctorId)!; const ms = new Date(upcoming.start).getTime() - now; const join = canJoin(upcoming, new Date(now));
        return (
          <section>
            <SectionHeader title={t('home.upcoming')} href={href('/app/appointments')} linkLabel={t('common.seeAll')} />
            <Card className="border-primary-100 bg-gradient-to-br from-primary-50 to-surface dark:from-primary-600/10">
              <div className="flex items-center gap-3">
                <Avatar gender={d.gender} name={f.loc(d.name)} size={52} />
                <div className="flex-1"><p className="font-extrabold">{f.loc(d.name)}</p><p className="text-sm text-ink-500">{t(`visitType.${upcoming.type}`)} · {f.dateTime(upcoming.start)}</p></div>
              </div>
              <div className="mt-3 flex items-center justify-between gap-3">
                <p className="inline-flex items-center gap-1.5 text-sm font-semibold text-warning-700" aria-live="off"><CalendarClock className="h-4 w-4" aria-hidden />{ms > 0 ? t('home.startsIn', { t: f.countdown(ms) }) : t('status.in_progress')}</p>
                {upcoming.type === 'virtual'
                  ? <Link href={href(join ? `/app/visit/${upcoming.id}/waiting` : `/app/visit/${upcoming.id}/prep`)} className="inline-flex min-h-[44px] items-center gap-2 rounded-button bg-gradient-brand px-5 text-sm font-bold text-white"><Video className="h-4 w-4" aria-hidden />{join ? t('home.join') : t('appts.prep')}</Link>
                  : <a href={`https://maps.google.com/?q=${d.clinic?.lat},${d.clinic?.lng}`} target="_blank" rel="noreferrer" className="inline-flex min-h-[44px] items-center gap-2 rounded-button bg-gradient-brand px-5 text-sm font-bold text-white"><Navigation className="h-4 w-4" aria-hidden />{t('home.directions')}</a>}
              </div>
            </Card>
          </section>
        );
      })() : isNew ? (
        <Card><EmptyState icon={Stethoscope} title={t('home.noVisits')} body={t('home.noVisitsBody')} action={<Link href={href('/app/doctors')} className="inline-flex min-h-[44px] items-center rounded-button bg-gradient-brand px-5 font-bold text-white">{t('home.findDoctor')}</Link>} /></Card>
      ) : null)}

      <Banner tone="info">{t('demo.notice')}</Banner>
      {signedIn && medicalSkipped && (
        <Banner tone="info" icon={ClipboardList} title={t('medical.reminder')} action={<Link href={href('/app/account/medical')} className="whitespace-nowrap text-sm font-bold underline">{t('common.continue')}</Link>}>{t('medical.reminderBody')}</Banner>
      )}

      {signedIn && myDoctors.length > 0 && (
        <section>
          <SectionHeader title={t('home.myDoctors')} />
          <div className="no-scrollbar -mx-4 flex gap-3 overflow-x-auto px-4 md:mx-0 md:px-0">
            {myDoctors.map((d) => (
              <Link key={d.id} href={href(`/app/book/${d.id}/type`)} className="flex w-[104px] flex-none flex-col items-center gap-1.5 rounded-card border border-border bg-surface p-3 text-center">
                <Avatar gender={d.gender} name={f.loc(d.name)} size={52} online={d.onlineNow} /><span className="line-clamp-1 text-xs font-bold">{f.loc(d.name)}</span>
                <span className="text-[11px] font-semibold text-primary-700 dark:text-primary-300">{t('home.rebook')}</span>
              </Link>
            ))}
          </div>
        </section>
      )}

      <section>
        <SectionHeader title={t('home.specialties')} href={href('/app/doctors')} linkLabel={t('common.seeAll')} />
        <div className="grid grid-cols-4 gap-2.5 sm:grid-cols-5">
          {specialtyIds.map((s) => { const m = specialtyMeta[s]; return (
            <Link key={s} href={href(`/app/doctors?specialty=${s}`)} className="flex flex-col items-center gap-1.5 rounded-card p-2 text-center hover:bg-surface">
              <IconTile icon={m.icon} tone={m.tone} size={48} /><span className="text-[12px] font-semibold leading-tight">{t(`specialty.${s}`)}</span>
            </Link>
          ); })}
        </div>
      </section>

      <section>
        <SectionHeader title={t('home.onlineNow')} href={href('/app/doctors?online=1')} linkLabel={t('common.seeAll')} />
        {online.isLoading ? <div className="flex gap-3">{[0, 1, 2].map((i) => <Skeleton key={i} className="h-28 w-[220px] flex-none rounded-card" />)}</div>
          : online.isError ? <ErrorState error={online.error} onRetry={() => online.refetch()} />
          : <div className="no-scrollbar -mx-4 flex gap-3 overflow-x-auto px-4 pb-1 md:mx-0 md:px-0">{online.data!.items.map((d) => <DoctorCard key={d.id} d={d} compact href={href(`/app/doctors/${d.id}`)} />)}</div>}
      </section>
    </div>
  );
}

/* ───────── 9. Smart triage ───────── */
export function TriageScreen() {
  const t = useT(); const href = useHref(); const router = useRouter();
  const [step, setStep] = useState(0); const [emergency, setEmergency] = useState(false);
  const [a, setA] = useState<TriageAnswers>({ redFlags: [] });
  useEffect(() => { track('triage_started'); }, []);
  const steps = [t('triage.q1'), t('triage.q2'), t('triage.q3'), t('triage.q4'), t('triage.resultTitle')];
  const next = () => setStep((s) => s + 1);
  const toggleFlag = (f: RedFlag) => setA((x) => ({ ...x, redFlags: x.redFlags.includes(f) ? x.redFlags.filter((y) => y !== f) : [...x.redFlags, f] }));
  const finishFlags = () => {
    const r = triageResult(a);
    if (r.emergency) { track('triage_red_flag', { flags: a.redFlags }); setEmergency(true); return; }
    track('triage_completed', { specialty: r.specialty }); next();
  };
  const result = triageResult(a);
  return (
    <div className="px-4 md:px-0">
      {emergency && <EmergencyBanner onBack={() => { setEmergency(false); setA((x) => ({ ...x, redFlags: [] })); }} />}
      <TopBar title={t('triage.title')} back={step === 0 ? true : undefined} end={step > 0 && step < 4 ? <Button variant="ghost" size="sm" onClick={() => setStep(step - 1)}>{t('common.back')}</Button> : undefined} />
      <div className="mx-auto max-w-xl space-y-5 pt-2">
        <StepProgress steps={steps} current={step} />
        <Banner tone="info">{t('triage.disclaimer')}</Banner>
        {step === 0 && <Question title={t('triage.q1')}><div className="flex flex-wrap gap-2">{symptoms.map((s) => <Chip key={s.id} selected={a.symptom === s.id} onClick={() => { setA({ ...a, symptom: s.id }); next(); }}>{t(`triage.s_${s.id}`)}</Chip>)}</div></Question>}
        {step === 1 && <Question title={t('triage.q2')}><Options items={durations.map((d) => ({ id: d, label: t(`triage.d_${d}`) }))} value={a.duration} onPick={(v) => { setA({ ...a, duration: v as never }); next(); }} /></Question>}
        {step === 2 && <Question title={t('triage.q3')}><Options items={severities.map((d) => ({ id: d, label: t(`triage.v_${d}`) }))} value={a.severity} onPick={(v) => { setA({ ...a, severity: v as never }); next(); }} /></Question>}
        {step === 3 && (
          <Question title={t('triage.q4')} body={t('triage.q4Body')}>
            <div className="space-y-2">
              {redFlags.map((f) => (
                <button key={f} role="checkbox" aria-checked={a.redFlags.includes(f)} onClick={() => toggleFlag(f)}
                  className={cn('flex min-h-[52px] w-full items-center gap-3 rounded-xl border p-3 text-start font-semibold', a.redFlags.includes(f) ? 'border-danger bg-danger-50 text-danger-700' : 'border-border bg-surface')}>
                  <span className={cn('flex h-6 w-6 flex-none items-center justify-center rounded-md border-2', a.redFlags.includes(f) ? 'border-danger bg-danger text-white' : 'border-ink-400')}>{a.redFlags.includes(f) && '✓'}</span>{t(`triage.rf_${f}`)}
                </button>
              ))}
            </div>
            <div className="mt-4 grid gap-2 sm:grid-cols-2">
              <Button variant="secondary" onClick={() => { setA({ ...a, redFlags: [] }); track('triage_completed'); next(); }}>{t('triage.noneOfThese')}</Button>
              <Button disabled={a.redFlags.length === 0} onClick={finishFlags}>{t('common.continue')}</Button>
            </div>
          </Question>
        )}
        {step === 4 && !result.emergency && (
          <Card className="text-center">
            <p className="text-sm font-semibold text-ink-500">{t('triage.resultTitle')}</p>
            <div className="my-4 flex justify-center"><IconTile icon={specialtyMeta[result.specialty].icon} tone={specialtyMeta[result.specialty].tone} size={64} /></div>
            <h2 className="text-h1">{t(`specialty.${result.specialty}`)}</h2>
            <p className="mt-2 text-ink-500">{t('triage.resultBody', { specialty: t(`specialty.${result.specialty}`) })}</p>
            <p className="mt-1 text-sm font-semibold text-primary-700">{result.preferVirtual ? t('triage.resultVirtual') : t('triage.resultPhysical')}</p>
            <Button block size="lg" className="mt-5" iconEnd={ArrowRight} onClick={() => router.push(href(`/app/doctors?specialty=${result.specialty}${result.preferVirtual ? '&type=virtual' : ''}`))}>{t('triage.seeDoctors')}</Button>
            <p className="mt-3 text-xs text-ink-400">{t('triage.disclaimer')}</p>
          </Card>
        )}
      </div>
    </div>
  );
}
function Question({ title, body, children }: { title: string; body?: string; children: React.ReactNode }) {
  return <section><h2 className="text-h2">{title}</h2>{body && <p className="text-sm text-ink-500">{body}</p>}<div className="mt-4">{children}</div></section>;
}
function Options({ items, value, onPick }: { items: { id: string; label: string }[]; value?: string; onPick: (v: string) => void }) {
  return <div className="space-y-2" role="radiogroup">{items.map((i) => <button key={i.id} role="radio" aria-checked={value === i.id} onClick={() => onPick(i.id)} className={cn('flex min-h-[52px] w-full items-center justify-between rounded-xl border px-4 text-start font-semibold transition', value === i.id ? 'border-primary-600 bg-primary-50' : 'border-border bg-surface hover:border-primary-300')}>{i.label}<ArrowRight className="rtl-flip h-4 w-4 text-ink-400" aria-hidden /></button>)}</div>;
}

/* ───────── 10. Doctor search / filter ───────── */
export function useDoctorFilters() {
  const sp = useSearchParams();
  const init: DoctorFilters = {
    q: sp.get('q') ?? undefined, specialty: (sp.get('specialty') as SpecialtyId) ?? undefined, onlineNow: sp.get('online') === '1' || undefined,
    visitType: (sp.get('type') as VisitType) ?? undefined, area: (sp.get('area') as AreaId) ?? undefined, eyadtiOnly: sp.get('eyadti') === '1' || undefined, sort: 'soonest',
  };
  return useState<DoctorFilters>(init);
}

export function FilterBar({ f, set, onOpenAll }: { f: DoctorFilters; set: (x: DoctorFilters) => void; onOpenAll: () => void }) {
  const t = useT();
  const active = Object.entries(f).filter(([k, v]) => v !== undefined && !['sort', 'q', 'page', 'pageSize'].includes(k)).length;
  return (
    <div className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 md:mx-0 md:flex-wrap md:px-0">
      <Chip icon={SlidersHorizontal} onClick={onOpenAll} selected={active > 0}>{t('common.filters')}{active > 0 ? ` · ${active}` : ''}</Chip>
      <Chip selected={!!f.onlineNow} onClick={() => set({ ...f, onlineNow: f.onlineNow ? undefined : true })}>{t('search.onlineNow')}</Chip>
      <Chip icon={Zap} selected={!!f.eyadtiOnly} onClick={() => set({ ...f, eyadtiOnly: f.eyadtiOnly ? undefined : true })}>{t('search.eyadti')}</Chip>
      <Chip icon={Video} selected={f.visitType === 'virtual'} onClick={() => set({ ...f, visitType: f.visitType === 'virtual' ? undefined : 'virtual' })}>{t('visitType.virtualShort')}</Chip>
      <Chip icon={Stethoscope} selected={f.visitType === 'physical'} onClick={() => set({ ...f, visitType: f.visitType === 'physical' ? undefined : 'physical' })}>{t('visitType.physicalShort')}</Chip>
      {f.specialty && <Chip selected removable onClick={() => set({ ...f, specialty: undefined })} ariaLabel={t('a11y.removeFilter', { f: t(`specialty.${f.specialty}`) })}>{t(`specialty.${f.specialty}`)}</Chip>}
      {f.area && <Chip selected removable onClick={() => set({ ...f, area: undefined })}>{t(`area.${f.area}`)}</Chip>}
    </div>
  );
}

export function FilterSheet({ open, onClose, f, set }: { open: boolean; onClose: () => void; f: DoctorFilters; set: (x: DoctorFilters) => void }) {
  const t = useT(); const fm = useFmt();
  const [d, setD] = useState(f);
  useEffect(() => { if (open) setD(f); }, [open, f]);
  const Group = ({ title, children }: { title: string; children: React.ReactNode }) => <fieldset className="mb-5"><legend className="mb-2 text-sm font-bold">{title}</legend><div className="flex flex-wrap gap-2">{children}</div></fieldset>;
  return (
    <BottomSheet open={open} onClose={onClose} title={t('common.filters')} closeLabel={t('a11y.close')}>
      <Group title={t('search.specialty')}>{specialtyIds.map((s) => <Chip key={s} selected={d.specialty === s} onClick={() => setD({ ...d, specialty: d.specialty === s ? undefined : s })}>{t(`specialty.${s}`)}</Chip>)}</Group>
      <Group title={t('search.visitType')}>{(['virtual', 'physical'] as const).map((v) => <Chip key={v} selected={d.visitType === v} onClick={() => setD({ ...d, visitType: d.visitType === v ? undefined : v })}>{t(`visitType.${v}`)}</Chip>)}</Group>
      <Group title={t('search.price')}>{[300, 500, 700, 900].map((p) => <Chip key={p} selected={d.priceMax === p} onClick={() => setD({ ...d, priceMax: d.priceMax === p ? undefined : p })}>{t('search.priceUpTo', { p: fm.money(p, countries[useApp.getState().country].currency) })}</Chip>)}</Group>
      <Group title={t('search.area')}>{areaIds.filter((a) => countryOf(a) === useApp.getState().country).map((a) => <Chip key={a} selected={d.area === a} onClick={() => setD({ ...d, area: d.area === a ? undefined : a })}>{t(`area.${a}`)}</Chip>)}</Group>
      <Group title={t('search.language')}>{(['ar', 'en'] as const).map((l) => <Chip key={l} icon={Languages} selected={d.language === l} onClick={() => setD({ ...d, language: d.language === l ? undefined : l })}>{l === 'ar' ? 'العربية' : 'English'}</Chip>)}</Group>
      <Group title={t('search.rating')}>{[4, 4.5].map((r) => <Chip key={r} icon={Star} selected={d.minRating === r} onClick={() => setD({ ...d, minRating: d.minRating === r ? undefined : r })}>{t('search.ratingMin', { r: fm.num(r) })}</Chip>)}</Group>
      <Group title={t('search.onlineNow')}><Chip selected={!!d.onlineNow} onClick={() => setD({ ...d, onlineNow: d.onlineNow ? undefined : true })}>{t('badges.onlineNow')}</Chip><Chip icon={Zap} selected={!!d.eyadtiOnly} onClick={() => setD({ ...d, eyadtiOnly: d.eyadtiOnly ? undefined : true })}>{t('search.eyadti')}</Chip></Group>
      <div className="sticky bottom-0 flex gap-2 bg-surface pt-2">
        <Button variant="secondary" onClick={() => setD({ sort: d.sort, q: d.q })}>{t('common.clearFilters')}</Button>
        <Button className="flex-1" onClick={() => { set(d); onClose(); }}>{t('common.apply')}</Button>
      </div>
    </BottomSheet>
  );
}

/** Guided finder: specialty → area → doctor (name search) → appointment */
type Finder = { specialty?: SpecialtyId; area?: AreaId | 'all'; doctorId?: string; q?: string };
export function SearchScreen() {
  const t = useT(); const fm = useFmt(); const href = useHref(); const router = useRouter(); const sp = useSearchParams();
  const [st, setSt] = useState<Finder>(() => ({ specialty: (sp.get('specialty') as SpecialtyId) ?? undefined, area: (sp.get('area') as AreaId) ?? undefined, q: sp.get('q') ?? undefined }));
  const country = useApp((s) => s.country);
  const all = useQuery({ queryKey: ['doctors', 'all', country], queryFn: () => api.listDoctors({ pageSize: 200, country }) });
  const docs = all.data?.items ?? [];
  const hydrated = useApp((x) => x.hydrated);
  useEffect(() => { if (hydrated && st.area && st.area !== 'all' && countryOf(st.area) !== country) setSt((x) => ({ specialty: x.specialty })); }, [hydrated, country, st.area]);
  const step = !st.specialty ? 0 : !st.area ? 1 : !st.doctorId ? 2 : 3;
  useEffect(() => { track('search_performed', { ...st, step } as Record<string, unknown>); }, [st, step]);
  const inSpec = docs.filter((d) => d.specialty === st.specialty);
  const areaList = areaIds.map((a) => ({ a, n: inSpec.filter((d) => d.clinic?.area === a).length, b: inSpec.filter((d) => d.clinic?.area === a && d.acceptingBookings).length })).filter((x) => x.n > 0);
  const q = st.q?.trim().toLowerCase();
  const list = inSpec.filter((d) => (st.area === 'all' || d.clinic?.area === st.area) && (!q || d.name.ar.includes(q) || d.name.en.toLowerCase().includes(q)));
  const doctor = docs.find((d) => d.id === st.doctorId);
  const [type, setType] = useState<VisitType>('virtual'); const [slot, setSlot] = useState<string>();
  useEffect(() => { if (doctor) { setType(doctor.fees.virtual != null ? 'virtual' : 'physical'); setSlot(undefined); } }, [doctor]);
  const steps = [t('finder.s1'), t('finder.s2'), t('finder.s3'), t('finder.s4')];
  const crumbs: { label: string; to: Finder }[] = [
    st.specialty && { label: t(`specialty.${st.specialty}`), to: {} },
    st.area && { label: st.area === 'all' ? t('finder.allAreas') : t(`area.${st.area}`), to: { specialty: st.specialty } },
    doctor && { label: fm.loc(doctor.name), to: { specialty: st.specialty, area: st.area, q: st.q } },
  ].filter(Boolean) as { label: string; to: Finder }[];
  const back = () => setSt(step === 3 ? { ...st, doctorId: undefined } : step === 2 ? { specialty: st.specialty } : {});
  const option = 'flex min-h-[56px] w-full items-center justify-between gap-3 rounded-xl border border-border bg-surface px-4 text-start hover:border-primary-600';
  return (
    <div className="px-4 md:px-0">
      <TopBar title={t('finder.title')} end={<CountrySelect />} />
      <div className="space-y-4 pt-2">
        <StepProgress steps={steps} current={step} />
        {crumbs.length > 0 && (
          <div className="flex flex-wrap items-center gap-2">
            {crumbs.map((c) => <Chip key={c.label} selected removable onClick={() => setSt(c.to)} ariaLabel={`${t('finder.change')}: ${c.label}`}>{c.label}</Chip>)}
          </div>
        )}
        {all.isLoading ? <ListSkeleton rows={5} /> : all.isError ? <ErrorState onRetry={() => all.refetch()} /> : docs.length === 0 ? (
          <EmptyState icon={Globe} title={t('country.comingSoonTitle', { country: t(`country.${country}`) })} body={t('country.comingSoonBody')}
            action={<Button onClick={() => { useApp.getState().setCountry('eg'); setSt({}); }}>{t('country.switchEgypt')}</Button>} />
        ) : (
          <>
            {step === 0 && (
              <section aria-labelledby="fq"><h2 id="fq" className="mb-3 text-h2">{t('finder.q1')}</h2>
                <div className="grid gap-2 sm:grid-cols-2">{specialtyIds.filter((s) => docs.some((d) => d.specialty === s)).map((s) => {
                  const n = docs.filter((d) => d.specialty === s).length; const m = specialtyMeta[s];
                  return <button key={s} disabled={!n} onClick={() => setSt({ specialty: s })} className={cn(option, !n && 'opacity-50')}>
                    <span className="flex items-center gap-3"><IconTile icon={m.icon} tone={m.tone} size={40} /><span className="font-bold">{t(`specialty.${s}`)}</span></span>
                    <span className="whitespace-nowrap text-sm text-ink-500">{t(n === 1 ? 'finder.countOne' : 'finder.count', { n: fm.num(n) })}</span></button>;
                })}</div></section>
            )}
            {step === 1 && (
              <section aria-labelledby="fq"><h2 id="fq" className="mb-3 text-h2">{t('finder.q2')}</h2>
                <div className="grid gap-2 sm:grid-cols-2">
                  <button onClick={() => setSt({ ...st, area: 'all' })} className={option}><span className="flex items-center gap-3"><Globe className="h-5 w-5 text-primary-600" aria-hidden /><span className="font-bold">{t('finder.allAreas')}</span></span><span className="whitespace-nowrap text-sm text-ink-500">{t(inSpec.length === 1 ? 'finder.countOne' : 'finder.count', { n: fm.num(inSpec.length) })}</span></button>
                  {areaList.map(({ a, n, b }) => <button key={a} onClick={() => setSt({ ...st, area: a })} className={option}>
                    <span className="flex items-center gap-3"><MapPin className="h-5 w-5 text-primary-600" aria-hidden /><span className="font-bold">{t(`area.${a}`)}</span></span>
                    <span className="whitespace-nowrap text-end text-sm text-ink-500">{t(n === 1 ? 'finder.countOne' : 'finder.count', { n: fm.num(n) })}{b > 0 && <span className="block text-xs text-success-700">{t('finder.bookable', { n: fm.num(b) })}</span>}</span></button>)}
                </div></section>
            )}
            {step === 2 && (
              <section aria-labelledby="fq" className="space-y-3"><h2 id="fq" className="text-h2">{t('finder.q3')}</h2>
                <div className="relative">
                  <Search className="pointer-events-none absolute start-4 top-1/2 h-5 w-5 -translate-y-1/2 text-ink-400" aria-hidden />
                  <input type="search" value={st.q ?? ''} onChange={(e) => setSt({ ...st, q: e.target.value || undefined })} placeholder={t('finder.nameSearch')} aria-label={t('finder.nameSearch')}
                    className="min-h-[52px] w-full rounded-2xl border border-border bg-surface ps-12 pe-4 outline-none focus:border-primary-600 focus:shadow-ring" />
                </div>
                {list.length === 0 ? <EmptyState title={t('search.emptyTitle')} body={t('finder.none')} /> : (
                  <ul className="grid gap-3 lg:grid-cols-2">{list.map((d) => (
                    <li key={d.id}><Card className="flex items-center gap-3.5 p-4">
                      <Avatar gender={d.gender} name={fm.loc(d.name)} size={52} online={d.onlineNow} />
                      <div className="min-w-0 flex-1">
                        <p className="font-extrabold">{fm.loc(d.name)}</p>
                        <p className="text-sm text-ink-500">{t(`specialty.${d.specialty}`)}{d.clinic ? ` · ${t(`area.${d.clinic.area}`)}` : ''}</p>
                        <div className="mt-1 flex flex-wrap gap-1.5">{d.onlineNow && <Badge tone="online" dot>{t('badges.onlineNow')}</Badge>}{!d.acceptingBookings && <Badge tone="warning">{t('badges.joiningSoon')}</Badge>}</div>
                        <Link href={href(`/app/doctors/${d.id}`)} className="mt-1 inline-flex min-h-[32px] items-center text-sm font-semibold text-cyan-700 dark:text-primary-300">{t('finder.profile')}</Link>
                      </div>
                      {d.acceptingBookings && <Button size="sm" onClick={() => setSt({ ...st, doctorId: d.id })}>{t('finder.choose')}</Button>}
                    </Card></li>
                  ))}</ul>
                )}</section>
            )}
            {step === 3 && doctor && (
              <section aria-labelledby="fq" className="space-y-4"><h2 id="fq" className="text-h2">{t('finder.q4')}</h2>
                <Card className="flex items-center gap-3.5 p-4"><Avatar gender={doctor.gender} name={fm.loc(doctor.name)} size={48} online={doctor.onlineNow} />
                  <div className="min-w-0 flex-1"><p className="font-extrabold">{fm.loc(doctor.name)}</p><p className="text-sm text-ink-500">{t(`specialty.${doctor.specialty}`)}{doctor.clinic ? ` · ${t(`area.${doctor.clinic.area}`)}` : ''}</p></div></Card>
                <div className="grid grid-cols-2 gap-2" role="radiogroup" aria-label={t('search.visitType')}>
                  {(['virtual', 'physical'] as const).filter((ty) => doctor.fees[ty] != null).map((ty) => (
                    <button key={ty} role="radio" aria-checked={type === ty} onClick={() => { setType(ty); setSlot(undefined); }} className={cn('flex min-h-[52px] items-center justify-center gap-1.5 rounded-xl border text-sm font-bold', type === ty ? 'border-primary-600 bg-primary-50 text-primary-700' : 'border-border')}>
                      {ty === 'virtual' ? <Video className="h-4 w-4" aria-hidden /> : <Stethoscope className="h-4 w-4" aria-hidden />}{t(`visitType.${ty}Short`)} · {fm.money(doctor.fees[ty]!, doctor.currency)}
                    </button>))}
                </div>
                <Card><SlotPicker doctor={doctor} type={type} value={slot} onChange={setSlot} /></Card>
                <Button block size="lg" disabled={!slot} onClick={() => { useApp.getState().resetBooking({ doctorId: doctor.id, type, slotStart: slot }); router.push(href(`/app/book/${doctor.id}/summary?type=${type}&slot=${encodeURIComponent(slot!)}`)); }}>{t('common.continue')}</Button>
              </section>
            )}
            {step > 0 && <Button variant="ghost" onClick={back}>{t('common.back')}</Button>}
          </>
        )}
      </div>
    </div>
  );
}

/* ───────── 11. Doctor profile ───────── */
export function DoctorProfileView({ d, bookHref, slotsPreview = true }: { d: Doctor; bookHref: (type: VisitType) => string; slotsPreview?: boolean }) {
  const t = useT(); const f = useFmt(); const lang = useLang();
  const reviews = useQuery({ queryKey: ['reviews', d.id], queryFn: () => api.getReviews(d.id) });
  const firstType: VisitType = d.fees.virtual != null ? 'virtual' : 'physical';
  const slots = useQuery({ queryKey: ['slots-preview', d.id], queryFn: async () => {
    const out = []; for (let i = 0; i < 4 && out.length < 6; i++) { const day = new Date(); day.setDate(day.getDate() + i); out.push(...(await api.getSlots(d.id, day.toISOString(), firstType)).filter((s) => s.available)); } return out.slice(0, 6);
  }, enabled: slotsPreview });
  useEffect(() => { track('hcp_profile_view', { doctorId: d.id }); }, [d.id]);
  return (
    <div className="space-y-5">
      <Card className="overflow-hidden p-0">
        <div className="h-20 bg-gradient-hero" />
        <div className="-mt-10 px-5 pb-5">
          <Avatar gender={d.gender} name={f.loc(d.name)} size={84} online={d.onlineNow} className="ring-4 ring-surface" />
          <h1 className="mt-3 text-h1">{f.loc(d.name)}</h1>
          <p className="text-ink-500">{[d.title && f.loc(d.title), t(`specialty.${d.specialty}`), d.clinic && t(`area.${d.clinic.area}`), d.yearsExperience != null && t('doctor.years', { n: f.num(d.yearsExperience) })].filter(Boolean).join(' · ')}</p>
          <div className="mt-3 flex flex-wrap gap-1.5">
            {d.onlineNow && <Badge tone="online" dot>{t('badges.onlineNow')}</Badge>}
            {d.verified && d.syndicateNo && <Badge tone="verified" icon={ShieldCheck}>{t('badges.verified')} · {t('doctor.syndicate', { no: f.num(d.syndicateNo) })}</Badge>}
            {!d.acceptingBookings ? <Badge tone="warning">{t('badges.joiningSoon')}</Badge> : d.reviewsCount === 0 && !d.demo && <Badge tone="new">{t('badges.newOnEyadti')}</Badge>}
            {d.usesEyadtiErp && <Badge tone="eyadti" icon={Zap}>{t('badges.eyadti')}</Badge>}
          </div>
          {d.reviewsCount > 0 && <div className="mt-3"><RatingStars value={d.rating} count={t('doctor.reviews', { count: d.reviewsCount }).replace(String(d.reviewsCount), f.num(d.reviewsCount))} label={t('a11y.rating', { r: d.rating })} /></div>}
          {!d.onlineNow && d.nextAvailable && <p className="mt-3 text-sm text-ink-500">{t('doctor.offline', { t: f.dateTime(d.nextAvailable) })}</p>}
        </div>
      </Card>

      {!d.acceptingBookings && <Banner tone="warning">{t('doctor.notBookable')}</Banner>}
      {d.usesEyadtiErp && <Banner tone="success" icon={Zap}>{t('doctor.erpNote')}</Banner>}

      <section className="grid grid-cols-2 gap-3">
        {(['virtual', 'physical'] as const).map((type) => (
          <Card key={type} className={cn('p-4', d.fees[type] == null && 'opacity-60')}>
            {type === 'virtual' ? <Video className="h-5 w-5 text-primary-600" aria-hidden /> : <Stethoscope className="h-5 w-5 text-primary-600" aria-hidden />}
            <p className="mt-2 text-sm text-ink-500">{t(`visitType.${type}`)}</p>
            <p className="text-h2 font-extrabold">{d.fees[type] != null ? f.money(d.fees[type]!, d?.currency) : '—'}</p>
            <p className="text-xs text-ink-400">{d.fees[type] != null ? t('doctor.duration', { n: f.num(30) }) : t('booking.notOffered')}</p>
          </Card>
        ))}
      </section>

      {slotsPreview && d.acceptingBookings && (
        <Card>
          <h2 className="mb-3 font-extrabold">{t('doctor.nextSlots')}</h2>
          {slots.isLoading ? <div className="flex gap-2">{[0, 1, 2, 3].map((i) => <Skeleton key={i} className="h-11 w-24" />)}</div> : (
            <div className="flex flex-wrap gap-2">{slots.data?.map((s) => <Link key={s.start} href={bookHref(firstType) + `&slot=${encodeURIComponent(s.start)}`} className="inline-flex min-h-[44px] items-center rounded-xl border border-border px-3 text-sm font-semibold hover:border-primary-600">{f.dateTime(s.start)}</Link>)}</div>
          )}
        </Card>
      )}

      <Card><h2 className="font-extrabold">{t('doctor.about')}</h2><p className="mt-1.5 text-ink-700 dark:text-ink-500">{f.loc(d.about)}</p>
        <p className="mt-3 flex items-center gap-2 text-sm"><Globe className="h-4 w-4 text-ink-400" aria-hidden /><span className="text-ink-500">{t('doctor.languages')}:</span>{d.languages.map((l) => (l === 'ar' ? 'العربية' : 'English')).join(' · ')}</p>
        {d.followUp && <p className="mt-2 text-sm font-semibold text-primary-700 dark:text-primary-300">{d.followUp.visitPrice === 0 ? t('doctor.followUpFree', { days: f.num(d.followUp.visitWithinDays) }) : t('doctor.followUp', { days: f.num(d.followUp.visitWithinDays), price: f.money(d.followUp.visitPrice, d?.currency) })}</p>}
      </Card>

      {d.clinic && (
        <Card>
          <h2 className="font-extrabold">{t('doctor.clinic')}</h2>
          <p className="mt-1 flex items-start gap-2 text-ink-700 dark:text-ink-500"><MapPin className="mt-1 h-4 w-4 flex-none text-primary-600" aria-hidden />{f.loc(d.clinic.name)} — {f.loc(d.clinic.address)}</p>
          <div className="relative mt-3 h-36 overflow-hidden rounded-xl border border-border bg-[linear-gradient(0deg,rgba(13,148,136,.06)_1px,transparent_1px),linear-gradient(90deg,rgba(13,148,136,.06)_1px,transparent_1px)] bg-[size:24px_24px]" aria-label={t('doctor.map')} role="img">
            <div className="absolute inset-x-0 top-1/2 h-3 -translate-y-1/2 bg-white/80 dark:bg-white/10" /><div className="absolute inset-y-0 start-1/3 w-3 bg-white/80 dark:bg-white/10" />
            <MapPin className="absolute start-1/2 top-1/2 h-9 w-9 -translate-x-1/2 -translate-y-full fill-primary-600 text-white rtl:translate-x-1/2" aria-hidden />
          </div>
          <a href={`https://maps.google.com/?q=${d.clinic.lat},${d.clinic.lng}`} target="_blank" rel="noreferrer" className="mt-2 inline-flex min-h-[44px] items-center gap-1.5 text-sm font-semibold text-cyan-700 dark:text-primary-300"><Navigation className="h-4 w-4" aria-hidden />{t('doctor.map')}</a>
        </Card>
      )}

      <Card>
        <h2 className="mb-2 font-extrabold">{t('doctor.reviews', { count: d.reviewsCount }).replace(String(d.reviewsCount), f.num(d.reviewsCount))}</h2>
        {reviews.isLoading ? <Skeleton className="h-20" /> : !reviews.data?.length ? <p className="text-sm text-ink-500">{t('doctor.noReviews')}</p> : reviews.data.map((r, i) => (
          <div key={i} className="border-t border-border py-3 first:border-0">
            <div className="flex items-center justify-between"><span className="font-semibold">{r.name}</span><span className="text-amber-500" aria-label={t('a11y.rating', { r: r.stars })}>{'★'.repeat(r.stars)}</span></div>
            <p className="text-sm text-ink-700 dark:text-ink-500">{r.text[lang]}</p>
          </div>
        ))}
      </Card>
      <p className="px-1 text-xs text-ink-500">{t('doctor.policyShort')}</p>
    </div>
  );
}

export function DoctorProfileScreen() {
  const { id } = useParams<{ id: string }>(); const t = useT(); const href = useHref();
  const q = useQuery({ queryKey: ['doctor', id], queryFn: () => api.getDoctor(id) });
  return (
    <div className="px-4 md:px-0">
      <TopBar back title={q.data ? '' : undefined} />
      <QueryView q={q} skeleton={<div className="space-y-4"><Skeleton className="h-64 rounded-card" /><Skeleton className="h-28 rounded-card" /></div>}>
        {(d) => (
          <div className="pb-24 md:grid md:grid-cols-[1fr_300px] md:gap-6 md:pb-0">
            <DoctorProfileView d={d} bookHref={(type) => href(`/app/book/${d.id}/slot?type=${type}`)} />
            {d.acceptingBookings && <div className="fixed inset-x-0 bottom-[60px] z-30 border-t border-border bg-surface/95 p-3 backdrop-blur md:static md:bottom-auto md:self-start md:rounded-card md:border md:p-4 md:shadow-card">
              <div className="mx-auto flex max-w-lg gap-2 md:flex-col">
                {d.fees.virtual != null && <Link href={href(`/app/book/${d.id}/type?type=virtual`)} className="flex min-h-[48px] flex-1 items-center justify-center gap-2 rounded-button bg-gradient-brand px-3 text-sm font-bold text-white"><Video className="h-4 w-4" aria-hidden />{t('doctor.bookVirtual')}</Link>}
                {d.fees.physical != null && <Link href={href(`/app/book/${d.id}/type?type=physical`)} className="flex min-h-[48px] flex-1 items-center justify-center gap-2 rounded-button border border-border bg-surface px-3 text-sm font-bold text-cyan-700 dark:text-primary-300"><Stethoscope className="h-4 w-4" aria-hidden />{t('doctor.bookPhysical')}</Link>}
              </div>
              <div className="mt-3 hidden md:block"><PolicyBlock compact /></div>
            </div>}
          </div>
        )}
      </QueryView>
    </div>
  );
}

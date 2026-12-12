import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { Pressable, ScrollView, TextInput, View } from 'react-native';
import { Redirect, router, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useQuery } from '@tanstack/react-query';
import { ArrowRight, Bell, CalendarClock, Check, ClipboardList, Globe, HeartPulse, Languages, MapPin, Navigation, Search, ShieldCheck, SlidersHorizontal, Star, Stethoscope, Video, X, Zap } from 'lucide-react-native';
import type { AreaId, Doctor, DoctorFilters, SpecialtyId, VisitType } from '@eyadti/types';
import { api, areaIds, countryOf, doctorById, specialtyIds } from '@eyadti/mocks';
import { canJoin, countries, durations, redFlags, severities, symptoms, track, triageResult, useApp, type RedFlag, type TriageAnswers } from '@eyadti/core';
import { Avatar, Badge, Banner, BottomSheet, Button, Card, Chip, DirIcon, EmptyState, Gradient, H1, H2, IconTile, RatingStars, Section, Select, Skeleton, StepProgress, T, colors } from '@eyadti/ui-mobile';
import { CountrySelect, DoctorCard, EmergencyBanner, LanguageToggle, ListSkeleton, PolicyBlock, ProfileSwitcher, QueryView, Screen, SlotPicker, TopBar, openMaps, specialtyMeta } from '@/components/domain';
import { useFmt, useNow, useT } from '@/lib/app';

const SeeAll = ({ to }: { to: string }) => { const t = useT(); return <Pressable onPress={() => router.push(to as never)} className="min-h-[44px] justify-center"><T w="semibold" className="text-sm text-cyan-700">{t('common.seeAll')}</T></Pressable>; };

/* ───────── 8. Home ───────── */
export function HomeScreen() {
  const t = useT(); const f = useFmt(); const now = useNow(1000);
  const signedIn = useApp((s) => s.signedIn); const guest = useApp((s) => s.guest); const medicalSkipped = useApp((s) => s.medicalSkipped);
  const me = useQuery({ queryKey: ['me'], queryFn: api.getMe, enabled: signedIn });
  const appts = useQuery({ queryKey: ['appointments'], queryFn: api.listAppointments, enabled: signedIn });
  const country = useApp((st) => st.country);
  const online = useQuery({ queryKey: ['doctors', { onlineNow: true, country }], queryFn: () => api.listDoctors({ onlineNow: true, country }) });
  const notifs = useQuery({ queryKey: ['notifications'], queryFn: api.listNotifications });
  const [q, setQ] = useState('');
  const upcoming = appts.data?.find((a) => ['confirmed', 'checked_in', 'pending_payment'].includes(a.status) && new Date(a.start).getTime() > now - 3600e3);
  const myDoctors = useMemo(() => [...new Set((appts.data ?? []).map((a) => a.doctorId))].map((id) => doctorById(id)!).slice(0, 6), [appts.data]);
  const unread = notifs.data?.filter((n) => !n.read).length ?? 0;
  if (!signedIn && !guest) return <Redirect href="/welcome" />;
  return (
    <Screen onRefresh={() => { void appts.refetch(); void online.refetch(); }}>
      <View className="flex-row items-center justify-between gap-3 pt-2">
        {signedIn ? <ProfileSwitcher /> : <H1>{t('home.greetingGuest')}</H1>}
        <View className="flex-row items-center">
          <LanguageToggle />
          <Pressable onPress={() => router.push('/notifications')} accessibilityRole="button" accessibilityLabel={t('nav.notifications')} className="h-11 w-11 items-center justify-center rounded-full">
            <Bell size={22} color={colors.ink[900]} />{unread > 0 ? <View className="absolute end-2 top-2 h-2.5 w-2.5 rounded-full border-2 border-surface bg-danger" /> : null}
          </Pressable>
        </View>
      </View>
      {signedIn && me.data ? <H1>{t('home.greeting', { name: me.data.name.split(' ')[0] })}</H1> : null}

      <View className="min-h-[52px] flex-row items-center rounded-2xl border border-border bg-surface px-4">
        <Search size={20} color={colors.ink[400]} />
        <TextInput value={q} onChangeText={setQ} onSubmitEditing={() => router.push({ pathname: '/doctors', params: q ? { q } : {} })} returnKeyType="search" placeholder={t('home.searchPh')} accessibilityLabel={t('home.searchPh')} placeholderTextColor={colors.ink[400]}
          className="flex-1 px-3 py-3 text-body text-ink-900" style={{ textAlign: f.locale === 'ar' ? 'right' : 'left', outlineStyle: 'none' } as never} />
      </View>

      <Pressable onPress={() => router.push('/triage')} accessibilityRole="button" accessibilityLabel={t('home.howFeel')}>
        <Gradient kind="hero" style={{ borderRadius: 24, padding: 20, overflow: 'hidden' }}>
          <View pointerEvents="none" style={{ position: 'absolute', top: -40, end: -40, width: 150, height: 150, borderRadius: 75, backgroundColor: 'rgba(45,212,191,.25)' }} />
          <View className="flex-row items-center gap-4">
            <IconTile icon={HeartPulse} tone="teal" size={52} />
            <View className="flex-1"><T w="extrabold" className="text-h2 text-white">{t('home.howFeel')}</T><T className="mt-0.5 text-sm text-white/80">{t('home.howFeelBody')}</T></View>
            <View className="h-10 w-10 items-center justify-center rounded-full bg-white"><DirIcon icon={ArrowRight} size={18} color={colors.ink[900]} /></View>
          </View>
        </Gradient>
      </Pressable>

      {signedIn ? (appts.isLoading ? <Skeleton className="h-36 rounded-card" /> : upcoming ? (() => {
        const d = doctorById(upcoming.doctorId)!; const ms = new Date(upcoming.start).getTime() - now; const join = canJoin(upcoming, new Date(now));
        return (
          <Section title={t('home.upcoming')} action={<SeeAll to="/appointments" />}>
            <Card className="border-primary-100 bg-primary-50">
              <Pressable onPress={() => router.push(`/appointment/${upcoming.id}`)} className="flex-row items-center gap-3">
                <Avatar gender={d.gender} name={f.loc(d.name)} size={52} />
                <View className="flex-1"><T w="extrabold">{f.loc(d.name)}</T><T className="text-sm text-ink-500">{t(`visitType.${upcoming.type}`)} · {f.dateTime(upcoming.start)}</T></View>
              </Pressable>
              <View className="mt-3 flex-row items-center justify-between gap-3">
                <View className="flex-1 flex-row items-center gap-1.5"><CalendarClock size={16} color={colors.warning[700]} /><T w="semibold" className="text-sm text-warning-700">{ms > 0 ? t('home.startsIn', { t: f.countdown(ms) }) : t('status.in_progress')}</T></View>
                {upcoming.type === 'virtual'
                  ? <Button size="sm" icon={Video} title={join ? t('home.join') : t('appts.prep')} onPress={() => router.push(join ? `/visit/${upcoming.id}/waiting` : `/visit/${upcoming.id}/prep`)} />
                  : <Button size="sm" icon={Navigation} title={t('home.directions')} onPress={() => openMaps(d.clinic?.lat, d.clinic?.lng)} />}
              </View>
            </Card>
          </Section>
        );
      })() : appts.data?.length === 0 ? (
        <Card><EmptyState icon={Stethoscope} title={t('home.noVisits')} body={t('home.noVisitsBody')} action={<Button title={t('home.findDoctor')} onPress={() => router.push('/doctors')} />} /></Card>
      ) : null) : null}

      <Banner tone="info" body={t('demo.notice')} />
      {signedIn && medicalSkipped ? <Banner tone="info" icon={ClipboardList} title={t('medical.reminder')} body={t('medical.reminderBody')} action={<Button size="sm" variant="ghost" title={t('common.continue')} onPress={() => router.push('/account/medical')} />} /> : null}

      {signedIn && myDoctors.length > 0 ? (
        <Section title={t('home.myDoctors')}>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 12 }}>
            {myDoctors.map((d) => (
              <Pressable key={d.id} onPress={() => router.push(`/book/${d.id}/type`)} accessibilityRole="button" accessibilityLabel={`${t('home.rebook')} ${f.loc(d.name)}`} className="w-[108px] items-center gap-1.5 rounded-card border border-border bg-surface p-3">
                <Avatar gender={d.gender} name={f.loc(d.name)} size={52} online={d.onlineNow} /><T w="bold" numberOfLines={1} className="text-xs">{f.loc(d.name)}</T><T w="semibold" className="text-[11px] text-primary-700">{t('home.rebook')}</T>
              </Pressable>
            ))}
          </ScrollView>
        </Section>
      ) : null}

      <Section title={t('home.specialties')} action={<SeeAll to="/doctors" />}>
        <View className="flex-row flex-wrap">
          {specialtyIds.map((s) => { const m = specialtyMeta[s]; return (
            <Pressable key={s} onPress={() => router.push({ pathname: '/doctors', params: { specialty: s } })} accessibilityRole="button" className="w-1/4 items-center gap-1.5 p-1.5">
              <IconTile icon={m.icon} tone={m.tone} size={50} /><T w="semibold" numberOfLines={2} className="text-center text-[12px] leading-4">{t(`specialty.${s}`)}</T>
            </Pressable>
          ); })}
        </View>
      </Section>

      <Section title={t('home.onlineNow')} action={<SeeAll to="/doctors?online=1" />}>
        {online.isLoading ? <View className="flex-row gap-3">{[0, 1].map((i) => <Skeleton key={i} className="h-28 w-[210px] rounded-card" />)}</View>
          : <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 12 }}>{online.data?.items.map((d) => <DoctorCard key={d.id} d={d} compact />)}</ScrollView>}
      </Section>
    </Screen>
  );
}

/* ───────── 9. Smart triage ───────── */
export function TriageScreen() {
  const t = useT();
  const [step, setStep] = useState(0); const [emergency, setEmergency] = useState(false);
  const [a, setA] = useState<TriageAnswers>({ redFlags: [] });
  useEffect(() => { track('triage_started'); }, []);
  const steps = [t('triage.q1'), t('triage.q2'), t('triage.q3'), t('triage.q4'), t('triage.resultTitle')];
  const next = () => setStep((s) => s + 1);
  const toggleFlag = (fl: RedFlag) => setA((x) => ({ ...x, redFlags: x.redFlags.includes(fl) ? x.redFlags.filter((y) => y !== fl) : [...x.redFlags, fl] }));
  const finishFlags = () => { const r = triageResult(a); if (r.emergency) { track('triage_red_flag', { flags: a.redFlags }); setEmergency(true); return; } track('triage_completed', { specialty: r.specialty }); next(); };
  const result = triageResult(a);
  return (
    <View className="flex-1">
      <Screen title={t('triage.title')} back end={step > 0 && step < 4 ? <Button variant="ghost" size="sm" title={t('common.back')} onPress={() => setStep(step - 1)} /> : undefined}>
        <StepProgress total={steps.length} current={step} label={steps[step]!} />
        <Banner tone="info" body={t('triage.disclaimer')} />
        {step === 0 ? <Question title={t('triage.q1')}><View className="flex-row flex-wrap gap-2">{symptoms.map((s) => <Chip key={s.id} label={t(`triage.s_${s.id}`)} selected={a.symptom === s.id} onPress={() => { setA({ ...a, symptom: s.id }); next(); }} />)}</View></Question> : null}
        {step === 1 ? <Question title={t('triage.q2')}><Options items={durations.map((d) => ({ id: d, label: t(`triage.d_${d}`) }))} value={a.duration} onPick={(v) => { setA({ ...a, duration: v as never }); next(); }} /></Question> : null}
        {step === 2 ? <Question title={t('triage.q3')}><Options items={severities.map((d) => ({ id: d, label: t(`triage.v_${d}`) }))} value={a.severity} onPick={(v) => { setA({ ...a, severity: v as never }); next(); }} /></Question> : null}
        {step === 3 ? (
          <Question title={t('triage.q4')} body={t('triage.q4Body')}>
            <View className="gap-2">
              {redFlags.map((fl) => { const on = a.redFlags.includes(fl); return (
                <Pressable key={fl} accessibilityRole="checkbox" accessibilityState={{ checked: on }} onPress={() => toggleFlag(fl)} className={`min-h-[52px] flex-row items-center gap-3 rounded-xl border p-3 ${on ? 'border-danger bg-danger-50' : 'border-border bg-surface'}`}>
                  <View className={`h-6 w-6 items-center justify-center rounded-md border-2 ${on ? 'border-danger bg-danger' : 'border-ink-400'}`}>{on ? <Check size={14} color="#fff" strokeWidth={3} /> : null}</View>
                  <T w="semibold" className={`flex-1 ${on ? 'text-danger-700' : ''}`}>{t(`triage.rf_${fl}`)}</T>
                </Pressable>
              ); })}
            </View>
            <View className="mt-4 gap-2">
              <Button block variant="secondary" title={t('triage.noneOfThese')} onPress={() => { setA({ ...a, redFlags: [] }); track('triage_completed'); next(); }} />
              <Button block title={t('common.continue')} disabled={a.redFlags.length === 0} onPress={finishFlags} />
            </View>
          </Question>
        ) : null}
        {step === 4 && !result.emergency ? (
          <Card className="items-center">
            <T w="semibold" className="text-sm text-ink-500">{t('triage.resultTitle')}</T>
            <View className="my-4"><IconTile icon={specialtyMeta[result.specialty].icon} tone={specialtyMeta[result.specialty].tone} size={64} /></View>
            <H1 className="text-center">{t(`specialty.${result.specialty}`)}</H1>
            <T className="mt-2 text-center text-ink-500">{t('triage.resultBody', { specialty: t(`specialty.${result.specialty}`) })}</T>
            <T w="semibold" className="mt-1 text-center text-sm text-primary-700">{result.preferVirtual ? t('triage.resultVirtual') : t('triage.resultPhysical')}</T>
            <View className="mt-5 self-stretch"><Button block size="lg" iconEnd={ArrowRight} title={t('triage.seeDoctors')} onPress={() => router.push({ pathname: '/doctors', params: { specialty: result.specialty, ...(result.preferVirtual ? { type: 'virtual' } : {}) } })} /></View>
            <T className="mt-3 text-center text-xs text-ink-400">{t('triage.disclaimer')}</T>
          </Card>
        ) : null}
      </Screen>
      {emergency ? <EmergencyBanner onBack={() => { setEmergency(false); setA((x) => ({ ...x, redFlags: [] })); }} /> : null}
    </View>
  );
}
function Question({ title, body, children }: { title: string; body?: string; children: ReactNode }) {
  return <View><H2>{title}</H2>{body ? <T className="text-sm text-ink-500">{body}</T> : null}<View className="mt-4">{children}</View></View>;
}
function Options({ items, value, onPick }: { items: { id: string; label: string }[]; value?: string; onPick: (v: string) => void }) {
  return <View className="gap-2" accessibilityRole="radiogroup">{items.map((i) => (
    <Pressable key={i.id} accessibilityRole="radio" accessibilityState={{ checked: value === i.id }} onPress={() => onPick(i.id)} className={`min-h-[52px] flex-row items-center justify-between rounded-xl border px-4 ${value === i.id ? 'border-primary-600 bg-primary-50' : 'border-border bg-surface'}`}>
      <T w="semibold">{i.label}</T><DirIcon icon={ArrowRight} size={16} color={colors.ink[400]} />
    </Pressable>
  ))}</View>;
}

/* ───────── 10. Doctor search / filter ───────── */
export function FilterSheet({ open, onClose, f, set }: { open: boolean; onClose: () => void; f: DoctorFilters; set: (x: DoctorFilters) => void }) {
  const t = useT(); const fm = useFmt();
  const [d, setD] = useState(f);
  useEffect(() => { if (open) setD(f); }, [open, f]);
  const Group = ({ title, children }: { title: string; children: ReactNode }) => <View className="mb-4"><T w="bold" className="mb-2 text-sm">{title}</T><View className="flex-row flex-wrap gap-2">{children}</View></View>;
  return (
    <BottomSheet open={open} onClose={onClose} title={t('common.filters')} closeLabel={t('a11y.close')}>
      <ScrollView style={{ maxHeight: 460 }}>
        <Group title={t('search.specialty')}>{specialtyIds.map((s) => <Chip key={s} label={t(`specialty.${s}`)} selected={d.specialty === s} onPress={() => setD({ ...d, specialty: d.specialty === s ? undefined : s })} />)}</Group>
        <Group title={t('search.visitType')}>{(['virtual', 'physical'] as const).map((v) => <Chip key={v} label={t(`visitType.${v}`)} selected={d.visitType === v} onPress={() => setD({ ...d, visitType: d.visitType === v ? undefined : v })} />)}</Group>
        <Group title={t('search.price')}>{[300, 500, 700, 900].map((p) => <Chip key={p} label={t('search.priceUpTo', { p: fm.money(p, countries[useApp.getState().country].currency) })} selected={d.priceMax === p} onPress={() => setD({ ...d, priceMax: d.priceMax === p ? undefined : p })} />)}</Group>
        <Group title={t('search.area')}>{areaIds.filter((a) => countryOf(a) === useApp.getState().country).map((a) => <Chip key={a} label={t(`area.${a}`)} selected={d.area === a} onPress={() => setD({ ...d, area: d.area === a ? undefined : a })} />)}</Group>
        <Group title={t('search.language')}>{(['ar', 'en'] as const).map((l) => <Chip key={l} icon={Languages} label={l === 'ar' ? 'العربية' : 'English'} selected={d.language === l} onPress={() => setD({ ...d, language: d.language === l ? undefined : l })} />)}</Group>
        <Group title={t('search.rating')}>{[4, 4.5].map((r) => <Chip key={r} icon={Star} label={t('search.ratingMin', { r: fm.num(r) })} selected={d.minRating === r} onPress={() => setD({ ...d, minRating: d.minRating === r ? undefined : r })} />)}</Group>
        <Group title={t('search.onlineNow')}><Chip label={t('badges.onlineNow')} selected={!!d.onlineNow} onPress={() => setD({ ...d, onlineNow: d.onlineNow ? undefined : true })} /><Chip icon={Zap} label={t('search.eyadti')} selected={!!d.eyadtiOnly} onPress={() => setD({ ...d, eyadtiOnly: d.eyadtiOnly ? undefined : true })} /></Group>
      </ScrollView>
      <View className="flex-row gap-2 pt-2">
        <Button variant="secondary" title={t('common.clearFilters')} onPress={() => setD({ sort: d.sort, q: d.q })} />
        <View className="flex-1"><Button block title={t('common.apply')} onPress={() => { set(d); onClose(); }} /></View>
      </View>
    </BottomSheet>
  );
}

/** Guided finder: specialty → area → doctor (name search) → appointment */
type Finder = { specialty?: SpecialtyId; area?: AreaId | 'all'; doctorId?: string; q?: string };
export function SearchScreen() {
  const t = useT(); const fm = useFmt(); const sp = useLocalSearchParams<{ q?: string; specialty?: string; area?: string }>();
  const [st, setSt] = useState<Finder>({ specialty: sp.specialty as SpecialtyId | undefined, area: sp.area as AreaId | undefined, q: sp.q });
  useEffect(() => { if (sp.specialty) setSt({ specialty: sp.specialty as SpecialtyId, area: sp.area as AreaId | undefined }); }, [sp.specialty, sp.area]);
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
  useEffect(() => { if (doctor) { setType(doctor.fees.virtual != null ? 'virtual' : 'physical'); setSlot(undefined); } }, [doctor?.id]); // eslint-disable-line react-hooks/exhaustive-deps
  const steps = [t('finder.s1'), t('finder.s2'), t('finder.s3'), t('finder.s4')];
  const crumbs = ([
    st.specialty && { label: t(`specialty.${st.specialty}`), to: {} },
    st.area && { label: st.area === 'all' ? t('finder.allAreas') : t(`area.${st.area}`), to: { specialty: st.specialty } },
    doctor && { label: fm.loc(doctor.name), to: { specialty: st.specialty, area: st.area, q: st.q } },
  ].filter(Boolean)) as { label: string; to: Finder }[];
  const back = () => setSt(step === 3 ? { ...st, doctorId: undefined } : step === 2 ? { specialty: st.specialty } : {});
  const Option = ({ onPress, icon, label, end, disabled }: { onPress: () => void; icon: ReactNode; label: string; end?: ReactNode; disabled?: boolean }) => (
    <Pressable onPress={onPress} disabled={disabled} accessibilityRole="button" accessibilityLabel={label} className={`min-h-[56px] flex-row items-center justify-between gap-3 rounded-xl border border-border bg-surface px-4 py-2 ${disabled ? 'opacity-50' : ''}`}>
      <View className="flex-1 flex-row items-center gap-3">{icon}<T w="bold" className="flex-1">{label}</T></View>{end}
    </Pressable>
  );
  return (
    <Screen title={t('finder.title')} end={<CountrySelect />} onRefresh={() => all.refetch()} footer={step === 3 && doctor ? (
      <Button block size="lg" title={t('common.continue')} disabled={!slot} onPress={() => { useApp.getState().resetBooking({ doctorId: doctor.id, type, slotStart: slot }); router.push({ pathname: '/book/[doctorId]/[step]', params: { doctorId: doctor.id, step: 'summary', type } }); }} />
    ) : undefined}>
      <StepProgress total={4} current={step} label={t('common.step', { n: step + 1, total: 4 })} />
      <T w="semibold" className="text-xs text-ink-500">{t('common.step', { n: fm.num(step + 1), total: fm.num(4) })} · {steps[step]}</T>
      {crumbs.length ? <View className="flex-row flex-wrap gap-2">{crumbs.map((c) => <Chip key={c.label} icon={X} label={c.label} selected onPress={() => setSt(c.to)} />)}</View> : null}
      {all.isLoading ? <ListSkeleton rows={5} /> : docs.length === 0 ? (
        <EmptyState icon={Globe} title={t('country.comingSoonTitle', { country: t(`country.${country}`) })} body={t('country.comingSoonBody')}
          action={<Button title={t('country.switchEgypt')} onPress={() => { useApp.getState().setCountry('eg'); setSt({}); }} />} />
      ) : (
        <>
          {step === 0 ? <View className="gap-2"><H2>{t('finder.q1')}</H2>
            {specialtyIds.filter((s) => docs.some((d) => d.specialty === s)).map((s) => { const n = docs.filter((d) => d.specialty === s).length; const m = specialtyMeta[s];
              return <Option key={s} disabled={!n} onPress={() => setSt({ specialty: s })} icon={<IconTile icon={m.icon} tone={m.tone} size={40} />} label={t(`specialty.${s}`)} end={<T className="text-sm text-ink-500">{t(n === 1 ? 'finder.countOne' : 'finder.count', { n: fm.num(n) })}</T>} />; })}
          </View> : null}
          {step === 1 ? <View className="gap-2"><H2>{t('finder.q2')}</H2>
            <Option onPress={() => setSt({ ...st, area: 'all' })} icon={<Globe size={20} color={colors.primary[600]} />} label={t('finder.allAreas')} end={<T className="text-sm text-ink-500">{t(inSpec.length === 1 ? 'finder.countOne' : 'finder.count', { n: fm.num(inSpec.length) })}</T>} />
            {areaList.map(({ a, n, b }) => <Option key={a} onPress={() => setSt({ ...st, area: a })} icon={<MapPin size={20} color={colors.primary[600]} />} label={t(`area.${a}`)}
              end={<View className="items-end"><T className="text-sm text-ink-500">{t(n === 1 ? 'finder.countOne' : 'finder.count', { n: fm.num(n) })}</T>{b ? <T className="text-xs text-success-700">{t('finder.bookable', { n: fm.num(b) })}</T> : null}</View>} />)}
          </View> : null}
          {step === 2 ? <View className="gap-3"><H2>{t('finder.q3')}</H2>
            <View className="min-h-[52px] flex-row items-center rounded-2xl border border-border bg-surface px-4">
              <Search size={20} color={colors.ink[400]} />
              <TextInput value={st.q ?? ''} onChangeText={(v) => setSt({ ...st, q: v || undefined })} placeholder={t('finder.nameSearch')} accessibilityLabel={t('finder.nameSearch')} placeholderTextColor={colors.ink[400]} returnKeyType="search"
                className="flex-1 px-3 py-3 text-body text-ink-900" style={{ textAlign: fm.locale === 'ar' ? 'right' : 'left', outlineStyle: 'none', minWidth: 0, width: 0 } as never} />
              {st.q ? <Pressable onPress={() => setSt({ ...st, q: undefined })} accessibilityLabel={t('a11y.close')} className="h-11 w-11 items-center justify-center"><X size={18} color={colors.ink[400]} /></Pressable> : null}
            </View>
            {list.length === 0 ? <EmptyState icon={Search} title={t('search.emptyTitle')} body={t('finder.none')} /> : list.map((d) => (
              <Card key={d.id} className="flex-row items-center gap-3 p-4">
                <Avatar gender={d.gender} name={fm.loc(d.name)} size={52} online={d.onlineNow} />
                <View className="flex-1 gap-0.5">
                  <T w="extrabold">{fm.loc(d.name)}</T>
                  <T className="text-sm text-ink-500">{t(`specialty.${d.specialty}`)}{d.clinic ? ` · ${t(`area.${d.clinic.area}`)}` : ''}</T>
                  <View className="flex-row flex-wrap gap-1.5">{d.onlineNow ? <Badge tone="online" dot label={t('badges.onlineNow')} /> : null}{!d.acceptingBookings ? <Badge tone="warning" label={t('badges.joiningSoon')} /> : null}</View>
                  <Pressable onPress={() => router.push(`/doctor/${d.id}`)} className="min-h-[32px] justify-center self-start"><T w="semibold" className="text-sm text-cyan-700">{t('finder.profile')}</T></Pressable>
                </View>
                {d.acceptingBookings ? <Button size="sm" title={t('finder.choose')} onPress={() => setSt({ ...st, doctorId: d.id })} /> : null}
              </Card>
            ))}
          </View> : null}
          {step === 3 && doctor ? <View className="gap-4"><H2>{t('finder.q4')}</H2>
            <Card className="flex-row items-center gap-3 p-4"><Avatar gender={doctor.gender} name={fm.loc(doctor.name)} size={48} online={doctor.onlineNow} />
              <View className="flex-1"><T w="extrabold">{fm.loc(doctor.name)}</T><T className="text-sm text-ink-500">{t(`specialty.${doctor.specialty}`)}{doctor.clinic ? ` · ${t(`area.${doctor.clinic.area}`)}` : ''}</T></View></Card>
            <View className="flex-row gap-2">{(['virtual', 'physical'] as const).filter((ty) => doctor.fees[ty] != null).map((ty) => (
              <Pressable key={ty} onPress={() => { setType(ty); setSlot(undefined); }} accessibilityRole="radio" accessibilityState={{ checked: type === ty }} className={`min-h-[52px] flex-1 flex-row items-center justify-center gap-1.5 rounded-xl border ${type === ty ? 'border-primary-600 bg-primary-50' : 'border-border bg-surface'}`}>
                {ty === 'virtual' ? <Video size={16} color={type === ty ? colors.primary[700] : colors.ink[700]} /> : <Stethoscope size={16} color={type === ty ? colors.primary[700] : colors.ink[700]} />}
                <T w="bold" className={`text-sm ${type === ty ? 'text-primary-700' : 'text-ink-700'}`}>{t(`visitType.${ty}Short`)} · {fm.money(doctor.fees[ty]!, doctor.currency)}</T>
              </Pressable>))}</View>
            <Card><SlotPicker doctor={doctor} type={type} value={slot} onChange={setSlot} /></Card>
          </View> : null}
          {step > 0 ? <Button variant="ghost" title={t('common.back')} onPress={back} /> : null}
        </>
      )}
    </Screen>
  );
}

/* ───────── 11. Doctor profile ───────── */
export function DoctorProfileScreen() {
  const { id } = useLocalSearchParams<{ id: string }>(); const t = useT();
  const q = useQuery({ queryKey: ['doctor', id], queryFn: () => api.getDoctor(id!) });
  const d = q.data;
  return (
    <Screen back footer={d && d.acceptingBookings ? (
      <View className="flex-row gap-2">
        {d.fees.virtual != null ? <View className="flex-1"><Button block icon={Video} title={t('doctor.bookVirtual')} onPress={() => router.push({ pathname: '/book/[doctorId]/[step]', params: { doctorId: d.id, step: 'type', type: 'virtual' } })} /></View> : null}
        {d.fees.physical != null ? <View className="flex-1"><Button block variant="secondary" icon={Stethoscope} title={t('doctor.bookPhysical')} onPress={() => router.push({ pathname: '/book/[doctorId]/[step]', params: { doctorId: d.id, step: 'type', type: 'physical' } })} /></View> : null}
      </View>
    ) : undefined}>
      <QueryView q={q} skeleton={<View className="gap-4"><Skeleton className="h-64 rounded-card" /><Skeleton className="h-28 rounded-card" /></View>}>
        {(doc) => <DoctorProfileView d={doc} />}
      </QueryView>
    </Screen>
  );
}

function DoctorProfileView({ d }: { d: Doctor }) {
  const t = useT(); const f = useFmt();
  const reviews = useQuery({ queryKey: ['reviews', d.id], queryFn: () => api.getReviews(d.id) });
  const firstType: VisitType = d.fees.virtual != null ? 'virtual' : 'physical';
  const slots = useQuery({ queryKey: ['slots-preview', d.id], queryFn: async () => {
    const out = []; for (let i = 0; i < 4 && out.length < 6; i++) { const day = new Date(); day.setDate(day.getDate() + i); out.push(...(await api.getSlots(d.id, day.toISOString(), firstType)).filter((s) => s.available)); } return out.slice(0, 6);
  } });
  useEffect(() => { track('hcp_profile_view', { doctorId: d.id }); }, [d.id]);
  const reviewsLabel = t('doctor.reviews', { count: d.reviewsCount }).replace(String(d.reviewsCount), f.num(d.reviewsCount));
  return (
    <View className="gap-4">
      <Card className="overflow-hidden p-0">
        <Gradient kind="hero" style={{ height: 80 }} />
        <View className="-mt-10 px-5 pb-5">
          <View className="self-start rounded-full border-4 border-surface"><Avatar gender={d.gender} name={f.loc(d.name)} size={84} online={d.onlineNow} /></View>
          <H1 className="mt-3">{f.loc(d.name)}</H1>
          <T className="text-ink-500">{[d.title && f.loc(d.title), t(`specialty.${d.specialty}`), d.clinic && t(`area.${d.clinic.area}`), d.yearsExperience != null && t('doctor.years', { n: f.num(d.yearsExperience) })].filter(Boolean).join(' · ')}</T>
          <View className="mt-3 flex-row flex-wrap gap-1.5">
            {d.onlineNow ? <Badge tone="online" dot label={t('badges.onlineNow')} /> : null}
            {d.verified && d.syndicateNo ? <Badge tone="verified" icon={ShieldCheck} label={`${t('badges.verified')} · ${t('doctor.syndicate', { no: f.num(d.syndicateNo) })}`} /> : null}
            {!d.acceptingBookings ? <Badge tone="warning" label={t('badges.joiningSoon')} /> : d.reviewsCount === 0 && !d.demo ? <Badge tone="new" label={t('badges.newOnEyadti')} /> : null}
            {d.usesEyadtiErp ? <Badge tone="eyadti" icon={Zap} label={t('badges.eyadti')} /> : null}
          </View>
          {d.reviewsCount > 0 ? <View className="mt-3"><RatingStars value={d.rating} count={reviewsLabel} label={t('a11y.rating', { r: d.rating })} /></View> : null}
          {!d.onlineNow && d.nextAvailable ? <T className="mt-3 text-sm text-ink-500">{t('doctor.offline', { t: f.dateTime(d.nextAvailable) })}</T> : null}
        </View>
      </Card>
      {!d.acceptingBookings ? <Banner tone="warning" body={t('doctor.notBookable')} /> : null}
      {d.usesEyadtiErp ? <Banner tone="success" icon={Zap} body={t('doctor.erpNote')} /> : null}
      <View className="flex-row gap-3">
        {(['virtual', 'physical'] as const).map((type) => (
          <Card key={type} className={`flex-1 p-4 ${d.fees[type] == null ? 'opacity-60' : ''}`}>
            {type === 'virtual' ? <Video size={20} color={colors.primary[600]} /> : <Stethoscope size={20} color={colors.primary[600]} />}
            <T className="mt-2 text-sm text-ink-500">{t(`visitType.${type}`)}</T>
            <T w="extrabold" className="text-h2">{d.fees[type] != null ? f.money(d.fees[type]!, d?.currency) : '—'}</T>
            <T className="text-xs text-ink-400">{d.fees[type] != null ? t('doctor.duration', { n: f.num(30) }) : t('booking.notOffered')}</T>
          </Card>
        ))}
      </View>
      {d.acceptingBookings ? <Card>
        <T w="extrabold" className="mb-3">{t('doctor.nextSlots')}</T>
        {slots.isLoading ? <View className="flex-row gap-2">{[0, 1, 2].map((i) => <Skeleton key={i} className="h-11 w-24" />)}</View> : (
          <View className="flex-row flex-wrap gap-2">{slots.data?.map((s) => (
            <Pressable key={s.start} onPress={() => { useApp.getState().resetBooking({ doctorId: d.id, type: firstType, slotStart: s.start }); router.push({ pathname: '/book/[doctorId]/[step]', params: { doctorId: d.id, step: 'slot', type: firstType } }); }} className="min-h-[44px] justify-center rounded-xl border border-border px-3">
              <T w="semibold" className="text-sm">{f.dateTime(s.start)}</T>
            </Pressable>
          ))}</View>
        )}
      </Card> : null}
      <Card>
        <T w="extrabold">{t('doctor.about')}</T><T className="mt-1.5 text-ink-700">{f.loc(d.about)}</T>
        <View className="mt-3 flex-row items-center gap-2"><Globe size={16} color={colors.ink[400]} /><T className="text-sm text-ink-500">{t('doctor.languages')}: <T className="text-sm">{d.languages.map((l) => (l === 'ar' ? 'العربية' : 'English')).join(' · ')}</T></T></View>
        {d.followUp ? <T w="semibold" className="mt-2 text-sm text-primary-700">{d.followUp.visitPrice === 0 ? t('doctor.followUpFree', { days: f.num(d.followUp.visitWithinDays) }) : t('doctor.followUp', { days: f.num(d.followUp.visitWithinDays), price: f.money(d.followUp.visitPrice, d?.currency) })}</T> : null}
      </Card>
      {d.clinic ? (
        <Card>
          <T w="extrabold">{t('doctor.clinic')}</T>
          <View className="mt-1 flex-row items-start gap-2"><MapPin size={16} color={colors.primary[600]} style={{ marginTop: 3 }} /><T className="flex-1 text-ink-700">{f.loc(d.clinic.name)} — {f.loc(d.clinic.address)}</T></View>
          <View accessibilityRole="image" accessibilityLabel={t('doctor.map')} className="mt-3 h-32 items-center justify-center overflow-hidden rounded-xl border border-border bg-primary-50">
            <View className="absolute inset-x-0 top-1/2 h-3 bg-white/80" /><View className="absolute inset-y-0 start-1/3 w-3 bg-white/80" />
            <MapPin size={36} color="#fff" fill={colors.primary[600]} />
          </View>
          <Pressable onPress={() => openMaps(d.clinic!.lat, d.clinic!.lng)} className="mt-2 min-h-[44px] flex-row items-center gap-1.5 self-start"><Navigation size={16} color={colors.cyan[700]} /><T w="semibold" className="text-sm text-cyan-700">{t('doctor.map')}</T></Pressable>
        </Card>
      ) : null}
      <Card>
        <T w="extrabold" className="mb-2">{reviewsLabel}</T>
        {reviews.isLoading ? <Skeleton className="h-20" /> : !reviews.data?.length ? <T className="text-sm text-ink-500">{t('doctor.noReviews')}</T> : reviews.data.map((r, i) => (
          <View key={i} className={`py-3 ${i ? 'border-t border-border' : ''}`}>
            <View className="flex-row items-center justify-between"><T w="semibold">{r.name}</T><RatingStars value={r.stars} size={13} label={t('a11y.rating', { r: r.stars })} /></View>
            <T className="text-sm text-ink-700">{r.text[f.locale]}</T>
          </View>
        ))}
      </Card>
      <PolicyBlock />
      <T className="px-1 text-xs text-ink-500">{t('doctor.policyShort')}</T>
    </View>
  );
}
export { TopBar, useSafeAreaInsets };

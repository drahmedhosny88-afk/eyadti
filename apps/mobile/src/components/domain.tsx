import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { Linking, Pressable, RefreshControl, ScrollView, View } from 'react-native';
import { router, usePathname } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useQuery } from '@tanstack/react-query';
import { addDays, startOfDay } from 'date-fns';
import {
  Activity, ArrowLeft, Baby, CalendarDays, Camera, Check, ChevronDown, Clock, CloudOff, Droplet, FileText, Flower2, Globe, HeartPulse, Loader2, LogIn, MapPin, Phone, Pill,
  Scissors, ShieldCheck, Sparkles, Stethoscope, Wind, Upload, Users, Video, Zap, type LucideIcon,
} from 'lucide-react-native';
import type { Appointment, Doctor, SpecialtyId, VisitType } from '@eyadti/types';
import { api, doctorById } from '@eyadti/mocks';
import { countryIds, useApp } from '@eyadti/core';
import { Avatar, Badge, BottomSheet, Button, Card, DirIcon, EmptyState, ErrorState, H1, RatingStars, Skeleton, T, colors, useUi, type TileTone } from '@eyadti/ui-mobile';
import { useFmt, useNow, useT } from '@/lib/app';
import { Lungs, PregnantWoman, Skin, Stomach } from './medical-icons';

export const specialtyMeta: Record<SpecialtyId, { icon: LucideIcon; tone: TileTone }> = {
  general: { icon: Stethoscope, tone: 'teal' }, internal: { icon: Stomach, tone: 'tealBlue' }, pediatrics: { icon: Baby, tone: 'blue' },
  dermatology: { icon: Skin, tone: 'amber' }, gynecology: { icon: PregnantWoman, tone: 'rose' }, cardiology: { icon: HeartPulse, tone: 'rose' },
  chest: { icon: Lungs, tone: 'blue' }, gastro: { icon: Pill, tone: 'teal' }, endocrinology: { icon: Droplet, tone: 'amber' }, surgery: { icon: Scissors, tone: 'tealBlue' },
};

/* ───────── TopBar + Screen ───────── */
export function TopBar({ title, back, end, light }: { title?: string; back?: boolean | string; end?: ReactNode; light?: boolean }) {
  const t = useT();
  return (
    <View className="min-h-[56px] flex-row items-center gap-1 px-2">
      {back ? (
        <Pressable accessibilityRole="button" accessibilityLabel={t('a11y.back')} onPress={() => (typeof back === 'string' ? router.replace(back as never) : router.canGoBack() ? router.back() : router.replace('/'))} className="h-11 w-11 items-center justify-center rounded-full">
          <DirIcon icon={ArrowLeft} color={light ? '#fff' : colors.ink[900]} />
        </Pressable>
      ) : <View className="w-2" />}
      {title ? <T w="extrabold" accessibilityRole="header" numberOfLines={1} className={`flex-1 text-[18px] ${light ? 'text-white' : ''}`}>{title}</T> : <View className="flex-1" />}
      {end}
    </View>
  );
}

export function Screen({ title, back, end, children, footer, scroll = true, padded = true, onRefresh, bg }: { title?: string; back?: boolean | string; end?: ReactNode; children: ReactNode; footer?: ReactNode; scroll?: boolean; padded?: boolean; onRefresh?: () => void; bg?: string }) {
  const insets = useSafeAreaInsets();
  const body = <View className={`${padded ? 'px-4' : ''} gap-4 pb-8`}>{children}</View>;
  return (
    <View className={`flex-1 ${bg ?? 'bg-bg'}`} style={{ paddingTop: insets.top }}>
      {(title || back || end) ? <TopBar title={title} back={back} end={end} /> : null}
      {scroll ? <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingTop: 4 }} refreshControl={onRefresh ? <RefreshControl refreshing={false} onRefresh={onRefresh} /> : undefined}>{body}</ScrollView> : <View className="flex-1">{children}</View>}
      {footer ? <View className="border-t border-border bg-surface px-4 pt-3" style={{ paddingBottom: Math.max(insets.bottom, 12) }}>{footer}</View> : null}
    </View>
  );
}

/* ───────── LanguageToggle ───────── */
/** Country selector (next to the language switch): filters doctors + sets the phone dialling code + currency */
export function CountrySelect({ light }: { light?: boolean }) {
  const country = useApp((s) => s.country); const t = useT(); const [open, setOpen] = useState(false);
  const c = light ? '#fff' : colors.ink[700];
  return (
    <>
      <Pressable accessibilityRole="button" accessibilityLabel={`${t('country.label')}: ${t(`country.${country}`)}`} onPress={() => setOpen(true)} className="min-h-[44px] flex-row items-center gap-1 rounded-full px-2">
        <MapPin size={16} color={c} /><T w="semibold" className={`text-sm ${light ? 'text-white' : 'text-ink-700'}`}>{t(`country.${country}`)}</T><ChevronDown size={14} color={c} />
      </Pressable>
      <BottomSheet open={open} onClose={() => setOpen(false)} title={t('country.label')} closeLabel={t('a11y.close')}>
        <ScrollView style={{ maxHeight: 420 }}>
          {countryIds.map((id) => (
            <Pressable key={id} accessibilityRole="radio" accessibilityState={{ checked: id === country }} onPress={() => { useApp.getState().setCountry(id); setOpen(false); }}
              className={`min-h-[48px] flex-row items-center justify-between rounded-xl px-3 ${id === country ? 'bg-primary-50' : ''}`}>
              <T w={id === country ? 'bold' : 'regular'}>{t(`country.${id}`)}</T>{id === country ? <Check size={18} color={colors.primary[600]} /> : null}
            </Pressable>
          ))}
        </ScrollView>
      </BottomSheet>
    </>
  );
}
export function LanguageToggle({ light }: { light?: boolean }) {
  const locale = useApp((s) => s.locale); const t = useT();
  return (
    <View className="flex-row items-center"><CountrySelect light={light} /><Pressable accessibilityRole="button" accessibilityLabel={t('a11y.langToggle')} onPress={() => useApp.getState().setLocale(locale === 'ar' ? 'en' : 'ar')} className="min-h-[44px] flex-row items-center gap-1.5 rounded-full px-3">
      <Globe size={16} color={light ? '#fff' : colors.ink[700]} /><T w="semibold" className={`text-sm ${light ? 'text-white' : 'text-ink-700'}`}>{locale === 'ar' ? 'English' : 'العربية'}</T>
    </Pressable></View>
  );
}

/* ───────── Query helpers ───────── */
export function ListSkeleton({ rows = 3 }: { rows?: number }) {
  return <View className="gap-3">{Array.from({ length: rows }).map((_, i) => <View key={i} className="flex-row gap-3 rounded-card border border-border bg-surface p-4"><Skeleton className="h-14 w-14 rounded-full" /><View className="flex-1 gap-2"><Skeleton className="h-4 w-1/2" /><Skeleton className="h-3 w-2/3" /></View></View>)}</View>;
}
export function QueryView<T_>({ q, children, skeleton, empty }: { q: { isLoading: boolean; isError: boolean; data: T_ | undefined; refetch: () => unknown }; children: (d: T_) => ReactNode; skeleton?: ReactNode; empty?: (d: T_) => ReactNode | null }) {
  const t = useT();
  if (q.isLoading) return <>{skeleton ?? <ListSkeleton />}</>;
  if (q.isError || q.data === undefined) return <ErrorState icon={CloudOff} title={t('states.errorTitle')} body={t('states.errorBody')} retry={t('common.retry')} onRetry={() => q.refetch()} />;
  const e = empty?.(q.data); if (e) return <>{e}</>;
  return <>{children(q.data)}</>;
}

/* ───────── RequireAuth: guest → sign-in sheet → return to same step (§8.10) ───────── */
export function RequireAuth({ children }: { children: ReactNode }) {
  const signedIn = useApp((s) => s.signedIn); const t = useT(); const path = usePathname();
  const [open, setOpen] = useState(true);
  if (signedIn) return <>{children}</>;
  const go = () => { useApp.getState().setReturnTo(path); setOpen(false); router.push('/auth/phone'); };
  return (
    <Screen back>
      <EmptyState icon={LogIn} title={t('auth.signInRequired')} body={t('auth.signInRequiredBody')} action={<Button title={t('welcome.continuePhone')} icon={Phone} onPress={go} />} />
      <BottomSheet open={open} onClose={() => setOpen(false)} title={t('auth.signInRequired')} closeLabel={t('a11y.close')}>
        <T className="mb-2 text-sm text-ink-500">{t('auth.signInRequiredBody')}</T>
        <Button block size="lg" title={t('welcome.continuePhone')} icon={Phone} onPress={go} />
      </BottomSheet>
    </Screen>
  );
}

/* ───────── DoctorCard ───────── */
export function DoctorCard({ d, compact }: { d: Doctor; compact?: boolean }) {
  const t = useT(); const f = useFmt();
  const minFee = Math.min(d.fees.virtual ?? 1e9, d.fees.physical ?? 1e9);
  const open = () => router.push(`/doctor/${d.id}`);
  if (compact) return (
    <Pressable onPress={open} accessibilityRole="button" accessibilityLabel={f.loc(d.name)} className="w-[210px] rounded-card border border-border bg-surface p-4">
      <View className="flex-row items-center gap-3"><Avatar gender={d.gender} name={f.loc(d.name)} size={46} online={d.onlineNow} /><View className="flex-1"><T w="bold" numberOfLines={1}>{f.loc(d.name)}</T><T className="text-xs text-ink-500" numberOfLines={1}>{t(`specialty.${d.specialty}`)}</T></View></View>
      <View className="mt-3 flex-row items-center justify-between">{d.reviewsCount > 0 ? <RatingStars value={d.rating} size={14} label={t('a11y.rating', { r: d.rating })} /> : <View />}<T w="bold" className="text-sm text-primary-700">{f.money(minFee, d?.currency)}</T></View>
    </Pressable>
  );
  return (
    <Pressable onPress={open} accessibilityRole="button" accessibilityLabel={f.loc(d.name)} className="rounded-card border border-border bg-surface p-4">
      <View className="flex-row gap-3.5">
        <Avatar gender={d.gender} name={f.loc(d.name)} size={60} online={d.onlineNow} />
        <View className="flex-1 gap-1">
          <View className="flex-row items-center gap-1.5"><T w="extrabold">{f.loc(d.name)}</T>{d.verified ? <ShieldCheck size={15} color={colors.secondary[600]} /> : null}</View>
          <T className="text-sm text-ink-500">{d.title ? `${f.loc(d.title)} · ` : ''}{t(`specialty.${d.specialty}`)}</T>
          <View className="flex-row flex-wrap items-center gap-3">{d.reviewsCount > 0 ? <RatingStars value={d.rating} count={f.num(d.reviewsCount)} size={14} label={t('a11y.rating', { r: d.rating })} /> : null}
            {d.clinic ? <View className="flex-row items-center gap-1"><MapPin size={13} color={colors.ink[500]} /><T className="text-xs text-ink-500">{t(`area.${d.clinic.area}`)}</T></View> : null}</View>
          <View className="mt-1 flex-row flex-wrap gap-1.5">
            {d.onlineNow ? <Badge tone="online" dot label={t('badges.onlineNow')} /> : null}
            {d.verified ? <Badge tone="verified" icon={ShieldCheck} label={t('badges.verified')} /> : null}
            {!d.acceptingBookings ? <Badge tone="warning" icon={Clock} label={t('badges.joiningSoon')} /> : d.reviewsCount === 0 && !d.demo ? <Badge tone="new" label={t('badges.newOnEyadti')} /> : null}
            {d.usesEyadtiErp ? <Badge tone="eyadti" icon={Zap} label={t('badges.eyadti')} /> : null}
          </View>
        </View>
      </View>
      {d.acceptingBookings ? <View className="mt-3 flex-row items-center justify-between border-t border-border pt-3">
        <View className="flex-1 flex-row items-center gap-1.5"><Clock size={15} color={colors.primary[600]} /><T className="text-xs text-ink-500" numberOfLines={1}>{t('search.next')}: <T w="semibold" className="text-xs">{d.nextAvailable ? f.dateTime(d.nextAvailable) : '—'}</T></T></View>
        {d.fees.virtual != null ? <View className="flex-row items-center gap-1"><Video size={15} color={colors.ink[500]} /><T w="bold" className="text-sm">{f.money(d.fees.virtual, d?.currency)}</T></View> : <T w="bold" className="text-sm">{f.money(minFee, d?.currency)}</T>}
      </View> : null}
    </Pressable>
  );
}

/* ───────── SlotPicker ───────── */
export function SlotPicker({ doctor, type, value, onChange }: { doctor: Doctor; type: VisitType; value?: string; onChange: (iso: string) => void }) {
  const t = useT(); const f = useFmt();
  const days = useMemo(() => Array.from({ length: 14 }, (_, i) => addDays(startOfDay(new Date()), i)), []);
  const [day, setDay] = useState(() => (value ? startOfDay(new Date(value)) : days.find((d) => d.getDay() !== 5)!));
  const q = useQuery({ queryKey: ['slots', doctor.id, day.toISOString(), type], queryFn: () => api.getSlots(doctor.id, day.toISOString(), type) });
  const groups = { morning: (q.data ?? []).filter((x) => new Date(x.start).getHours() < 15), evening: (q.data ?? []).filter((x) => new Date(x.start).getHours() >= 15) };
  const none = !q.data?.length || q.data.every((s) => !s.available);
  return (
    <View className="gap-4">
      {doctor.usesEyadtiErp ? <View className="flex-row items-center gap-1.5"><View className="h-2 w-2 rounded-full bg-primary-600" /><T w="semibold" className="text-sm text-primary-700">{t('booking.liveFromClinic')}</T></View> : null}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
        {days.map((d) => { const sel = d.getTime() === day.getTime(); return (
          <Pressable key={d.toISOString()} onPress={() => setDay(d)} accessibilityRole="button" accessibilityState={{ selected: sel }} accessibilityLabel={f.date(d)}
            className={`h-[70px] w-[58px] items-center justify-center rounded-xl border ${sel ? 'border-primary-600 bg-primary-600' : 'border-border bg-surface'}`}>
            <T w="semibold" className={`text-[11px] ${sel ? 'text-white' : 'text-ink-500'}`}>{f.date(d, 'EEE')}</T>
            <T w="extrabold" className={`text-h2 ${sel ? 'text-white' : ''}`}>{f.num(d.getDate())}</T>
            <T className={`text-[10px] ${sel ? 'text-white' : 'text-ink-400'}`}>{d.getDay() === 5 ? t('booking.closed') : f.date(d, 'MMM')}</T>
          </Pressable>
        ); })}
      </ScrollView>
      {q.isLoading ? <View className="flex-row flex-wrap gap-2">{Array.from({ length: 6 }).map((_, i) => <Skeleton key={i} className="h-11 w-[30%]" />)}</View>
        : none ? <View className="items-center rounded-xl border border-dashed border-border p-6"><T w="bold">{t('booking.noSlots')}</T><T className="text-sm text-ink-500">{t('booking.noSlotsBody')}</T></View>
        : (['morning', 'evening'] as const).map((g) => groups[g].length ? (
          <View key={g} className="gap-2"><T w="bold" className="text-sm text-ink-500">{t(`booking.${g}`)}</T>
            <View className="flex-row flex-wrap gap-2">
              {groups[g].map((s) => { const sel = value === s.start; return (
                <Pressable key={s.start} disabled={!s.available} onPress={() => onChange(s.start)} accessibilityRole="button" accessibilityState={{ selected: sel, disabled: !s.available }}
                  className={`min-h-[44px] w-[31%] items-center justify-center rounded-xl border ${!s.available ? 'border-border bg-bg-alt' : sel ? 'border-primary-600 bg-primary-600' : 'border-border bg-surface'}`}>
                  <T w="semibold" className={`text-sm ${!s.available ? 'text-ink-400 line-through' : sel ? 'text-white' : ''}`}>{f.time(s.start)}</T>
                </Pressable>
              ); })}
            </View></View>
        ) : null)}
    </View>
  );
}

/* ───────── AppointmentCard ───────── */
export function AppointmentCard({ a, actions }: { a: Appointment; actions?: ReactNode }) {
  const t = useT(); const f = useFmt(); const now = useNow(30_000);
  const d = doctorById(a.doctorId)!;
  const tone = a.status === 'confirmed' || a.status === 'checked_in' ? 'success' : a.status === 'pending_payment' || a.status === 'held' ? 'warning' : ['cancelled', 'no_show_doctor', 'no_show_patient'].includes(a.status) ? 'danger' : 'neutral';
  const me = useQuery({ queryKey: ['me'], queryFn: api.getMe }); const m = me.data?.familyMembers.find((x) => x.id === a.forMemberId);
  const ms = new Date(a.start).getTime() - now;
  return (
    <Card>
      <View className="flex-row gap-3">
        <Avatar gender={d.gender} name={f.loc(d.name)} size={50} />
        <View className="flex-1 gap-1">
          <View className="flex-row items-center justify-between gap-2"><T w="extrabold" className="flex-1">{f.loc(d.name)}</T><Badge tone={tone} label={t(`status.${a.status}`)} /></View>
          <T className="text-sm text-ink-500">{t(`specialty.${d.specialty}`)}</T>
          <View className="flex-row flex-wrap gap-x-4 gap-y-1">
            <View className="flex-row items-center gap-1.5"><CalendarDays size={15} color={colors.primary[600]} /><T className="text-sm">{f.dateTime(a.start)}</T></View>
            <View className="flex-row items-center gap-1.5">{a.type === 'virtual' ? <Video size={15} color={colors.primary[600]} /> : <MapPin size={15} color={colors.primary[600]} />}<T className="text-sm">{t(`visitType.${a.type}`)}</T></View>
            {m ? <View className="flex-row items-center gap-1.5"><Users size={15} color={colors.primary[600]} /><T className="text-sm">{m.name}</T></View> : null}
          </View>
          {ms > 0 && ms < 864e5 && a.status === 'confirmed' ? <T w="semibold" className="text-xs text-warning-700">{t('home.startsIn', { t: f.countdown(ms) })}</T> : null}
        </View>
      </View>
      {actions ? <View className="mt-3 flex-row flex-wrap gap-2 border-t border-border pt-3">{actions}</View> : null}
    </Card>
  );
}

/* ───────── FileUploadTile ───────── */
export function FileUploadTile({ state, fileName, error, onCamera, onFile }: { state: 'idle' | 'uploading' | 'done' | 'error'; fileName?: string; error?: string; onCamera: () => void; onFile: () => void }) {
  const t = useT();
  return (
    <View className={`items-center rounded-card border-2 border-dashed p-5 ${state === 'error' ? 'border-danger/50 bg-danger-50' : 'border-border bg-bg-alt'}`}>
      <View className="mb-2 h-12 w-12 items-center justify-center rounded-xl bg-primary-50">{state === 'uploading' ? <Loader2 size={24} color={colors.primary[600]} /> : state === 'done' ? <Check size={24} color={colors.primary[600]} /> : <Upload size={24} color={colors.primary[600]} />}</View>
      <T w="bold">{state === 'uploading' ? t('prep.uploading') : state === 'done' && fileName ? fileName : t('prep.uploads')}</T>
      <T className="text-center text-xs text-ink-500">{t('prep.uploadsBody')}</T>
      {error ? <T accessibilityRole="alert" w="semibold" className="mt-2 text-center text-sm text-danger">{error}</T> : null}
      <View className="mt-3 flex-row gap-2"><Button size="sm" variant="secondary" icon={Camera} title={t('prep.camera')} onPress={onCamera} disabled={state === 'uploading'} /><Button size="sm" variant="secondary" icon={FileText} title={t('prep.files')} onPress={onFile} disabled={state === 'uploading'} /></View>
    </View>
  );
}

/* ───────── ProfileSwitcher ───────── */
export function ProfileSwitcher() {
  const t = useT(); const [open, setOpen] = useState(false);
  const active = useApp((s) => s.activeProfile);
  const me = useQuery({ queryKey: ['me'], queryFn: api.getMe });
  const members = me.data?.familyMembers ?? []; const cur = members.find((m) => m.id === active);
  const label = cur?.name ?? me.data?.name ?? t('relation.self');
  return (
    <>
      <Pressable onPress={() => setOpen(true)} accessibilityRole="button" accessibilityLabel={`${t('home.bookingFor')} ${label}`} className="min-h-[44px] flex-row items-center gap-2 self-start rounded-full border border-border bg-surface py-1 pe-3 ps-1.5">
        <Avatar name={label} size={32} /><View><T className="text-[10px] text-ink-500">{t('home.bookingFor')}</T><T w="bold" className="text-sm">{label}</T></View><ChevronDown size={16} color={colors.ink[400]} />
      </Pressable>
      <BottomSheet open={open} onClose={() => setOpen(false)} title={t('home.switchProfile')} closeLabel={t('a11y.close')}>
        {[{ id: undefined as string | undefined, name: me.data?.name ?? '', relation: 'self' }, ...members].map((m) => (
          <Pressable key={m.id ?? 'self'} onPress={() => { useApp.getState().setActiveProfile(m.id); setOpen(false); }} accessibilityRole="radio" accessibilityState={{ checked: active === m.id }}
            className={`min-h-[56px] flex-row items-center gap-3 rounded-xl border p-3 ${active === m.id ? 'border-primary-600 bg-primary-50' : 'border-border'}`}>
            <Avatar name={m.name || '?'} size={40} /><View className="flex-1"><T w="bold">{m.name}</T><T className="text-xs text-ink-500">{t(`relation.${m.relation}`)}</T></View>{active === m.id ? <Check size={20} color={colors.primary[600]} /> : null}
          </Pressable>
        ))}
        <Button block variant="secondary" icon={Users} title={t('family.add')} onPress={() => { setOpen(false); router.push('/account/family'); }} />
      </BottomSheet>
    </>
  );
}

/* ───────── PolicyBlock ───────── */
export function PolicyBlock({ defaultOpen }: { defaultOpen?: boolean }) {
  const t = useT(); const [open, setOpen] = useState(!!defaultOpen);
  return (
    <View className="rounded-xl border border-border bg-bg-alt">
      <Pressable onPress={() => setOpen(!open)} accessibilityRole="button" accessibilityState={{ expanded: open }} className="min-h-[52px] flex-row items-center justify-between px-4">
        <View className="flex-row items-center gap-2"><ShieldCheck size={20} color={colors.primary[600]} /><T w="bold">{t('booking.policyTitle')}</T></View>
        <View style={{ transform: [{ rotate: open ? '180deg' : '0deg' }] }}><ChevronDown size={20} color={colors.ink[400]} /></View>
      </Pressable>
      {open ? <View className="gap-2 px-4 pb-4">{['full24', 'less24', 'noShow', 'doctor', 'tech', 'timing'].map((k) => <View key={k} className="flex-row gap-2"><Check size={16} color={colors.primary[600]} style={{ marginTop: 3 }} /><T className="flex-1 text-sm text-ink-700">{t(`policy.${k}`)}</T></View>)}</View> : null}
    </View>
  );
}

/* ───────── EmergencyBanner (full screen) ───────── */
export function EmergencyBanner({ onBack }: { onBack: () => void }) {
  const t = useT(); const { locale } = useUi(); const insets = useSafeAreaInsets();
  return (
    <View accessibilityRole="alert" className="absolute inset-0 z-50 justify-center bg-danger px-6" style={{ paddingTop: insets.top, paddingBottom: insets.bottom }}>
      <View className="mb-6 h-20 w-20 items-center justify-center self-center rounded-full bg-white/15"><Activity size={40} color="#fff" /></View>
      <H1 className="text-center text-display text-white">{t('emergency.title')}</H1>
      <T w="bold" className="mt-4 text-center text-h2 text-white" style={{ writingDirection: 'rtl', fontFamily: 'Cairo_700Bold' }}>{t('emergency.body')}</T>
      {locale === 'en' ? <T className="mt-2 text-center text-white">{t('emergency.bodyEn')}</T> : null}
      <View className="mt-4 rounded-xl bg-white/10 p-3"><T className="text-center text-sm text-white">{t('emergency.note')}</T></View>
      <View className="mt-8 gap-3">
        <Button block size="lg" variant="white" icon={Phone} title={t('emergency.call')} onPress={() => Linking.openURL('tel:123')} />
        <Button block size="lg" variant="outlineLight" icon={MapPin} title={t('emergency.er')} onPress={() => Linking.openURL('https://www.google.com/maps/search/emergency+hospital/')} />
      </View>
      <Pressable onPress={onBack} accessibilityRole="button" className="mt-6 min-h-[44px] items-center justify-center"><T w="semibold" className="text-sm text-white underline">{t('emergency.back')}</T></Pressable>
    </View>
  );
}

export function NotRecorded({ dark }: { dark?: boolean }) { const t = useT(); return <Badge tone={dark ? 'dark' : 'eyadti'} icon={ShieldCheck} label={t('badges.notRecorded')} />; }
export function useMemberName(id?: string) { const t = useT(); const me = useQuery({ queryKey: ['me'], queryFn: api.getMe }); const m = me.data?.familyMembers.find((x) => x.id === id); return m ? `${m.name} (${t(`relation.${m.relation}`)})` : null; }
export const openMaps = (lat?: number, lng?: number) => Linking.openURL(`https://maps.google.com/?q=${lat},${lng}`);
export { Stethoscope };

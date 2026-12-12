import { useEffect, useState } from 'react';
import { Image, Linking, Pressable, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { CalendarCheck, FolderHeart, Lock, MessageSquareText, Phone, Plus, ShieldCheck, Trash2, UserRound, Video, Zap } from 'lucide-react-native';
import { ApiError, type FamilyMember } from '@eyadti/types';
import { api } from '@eyadti/mocks';
import { formatPhone, isValidMobile, phoneCountry, policyConfig, track, useApp } from '@eyadti/core';
import { Avatar, Badge, Banner, Button, Card, Checkbox, Chip, Gradient, H1, IconTile, Input, OTPInput, PhoneInput, Select, Skeleton, StepProgress, T, colors, toast } from '@eyadti/ui-mobile';
import { LanguageToggle, Screen } from '@/components/domain';
import { useFmt, useT } from '@/lib/app';

const SITE = 'https://eyadti.example';
const isDate = (s: string) => /^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(Date.parse(s)) && Date.parse(s) < Date.now();

function OnbProgress({ step }: { step: number }) {
  const t = useT();
  const names = [t('profile.basicTitle'), t('medical.title'), t('family.title'), t('consent.title')];
  return <View className="gap-1.5"><StepProgress total={4} current={step} label={`${step + 1}/4 · ${names[step]}`} /><T className="text-xs text-ink-500">{step + 1}/4 · {names[step]}</T></View>;
}

/** Return the guest to the step they came from after sign-in (Brief §8.10) */
function finish() {
  const s = useApp.getState(); s.signIn(); s.finishOnboarding();
  const back = s.returnTo; s.setReturnTo(undefined);
  router.replace((back ?? '/') as never);
}

function HeroBg({ children }: { children: React.ReactNode }) {
  const insets = useSafeAreaInsets();
  return (
    <View style={{ flex: 1, overflow: 'hidden', backgroundColor: '#042F2E' }}>
      <Gradient kind="hero" style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }} />
      <View pointerEvents="none" style={{ position: 'absolute', top: -60, left: -60, width: 240, height: 240, borderRadius: 120, backgroundColor: 'rgba(45,212,191,.18)' }} />
      <View pointerEvents="none" style={{ position: 'absolute', top: 260, right: -90, width: 240, height: 240, borderRadius: 120, backgroundColor: 'rgba(59,130,246,.18)' }} />
      <View style={{ flex: 1, paddingTop: insets.top, paddingBottom: Math.max(insets.bottom, 16) }}>{children}</View>
    </View>
  );
}
const brandMark = require('../../assets/brand/eyadti-mark.png');
function Logo() { const t = useT(); return <View className="flex-row items-center gap-2"><Image source={brandMark} style={{ width: 48, height: 48, borderRadius: 24 }} accessibilityIgnoresInvertColors /><T w="extrabold" className="text-h2 text-white">{t('brand.name')}</T></View>; }

/* ───────── 2. Welcome ───────── */
export function WelcomeScreen({ notice }: { notice?: string }) {
  const t = useT(); const [i, setI] = useState(0);
  const slides = [{ icon: CalendarCheck, tone: 'teal' as const, k: 1 }, { icon: Video, tone: 'blue' as const, k: 2 }, { icon: FolderHeart, tone: 'tealBlue' as const, k: 3 }];
  useEffect(() => { const id = setInterval(() => setI((x) => (x + 1) % 3), 4500); return () => clearInterval(id); }, []);
  const s = slides[i]!;
  return (
    <HeroBg>
      <View className="flex-row items-center justify-between px-5 pt-3"><Logo /><LanguageToggle light /></View>
      {notice ? <View className="px-5 pt-3"><Banner tone="warning" body={notice} /></View> : null}
      <View className="flex-1 justify-center px-6">
        <View accessibilityLiveRegion="polite" className="rounded-3xl border border-white/15 bg-white/10 p-6">
          <IconTile icon={s.icon} tone={s.tone} size={56} />
          <H1 className="mt-5 text-display text-white">{t(`welcome.slide${s.k}Title`)}</H1>
          <T className="mt-2 text-white/80">{t(`welcome.slide${s.k}Body`)}</T>
        </View>
        <View className="mt-5 flex-row justify-center gap-1" accessibilityRole="tablist">
          {slides.map((x, n) => <Pressable key={x.k} accessibilityRole="tab" accessibilityState={{ selected: n === i }} accessibilityLabel={t(`welcome.slide${x.k}Title`)} onPress={() => setI(n)} className="h-11 w-8 items-center justify-center"><View className={`h-2 rounded-full ${n === i ? 'w-6 bg-primary-300' : 'w-2 bg-white/40'}`} /></Pressable>)}
        </View>
      </View>
      <View className="gap-3 px-6 pb-4">
        <Button block size="lg" variant="white" icon={Phone} title={t('welcome.continuePhone')} onPress={() => { track('signup_started'); router.push('/auth/phone'); }} />
        <Button block size="lg" variant="outlineLight" title={t('welcome.browseGuest')} onPress={() => { useApp.getState().continueAsGuest(); router.replace('/doctors'); }} />
        <View className="flex-row items-center justify-center gap-1.5 pt-1"><ShieldCheck size={15} color="#5EEAD4" /><T className="text-xs text-white/70">{t('badges.notRecorded')} · {t('badges.verified')}</T></View>
      </View>
    </HeroBg>
  );
}

/* ───────── 1. Deep-link landing ───────── */
export function InviteScreen() {
  const { code } = useLocalSearchParams<{ code: string }>(); const t = useT(); const f = useFmt();
  const q = useQuery({ queryKey: ['invite', code], queryFn: () => api.resolveInvite(code!), retry: false });
  useEffect(() => { if (!q.isLoading) track('deeplink_opened', { code, valid: !q.isError }); }, [code, q.isLoading, q.isError]);
  if (q.isError) return <WelcomeScreen notice={t('welcome.inviteInvalid')} />;
  const d = q.data;
  return (
    <HeroBg>
      <View className="flex-row items-center justify-between px-5 pt-3"><Logo /><LanguageToggle light /></View>
      <View className="flex-1 justify-center px-6">
        {!d ? <Skeleton className="h-64 rounded-3xl opacity-30" /> : (
          <>
            <H1 className="text-display text-white">{t('welcome.inviteTitle', { name: f.loc(d.name) })}</H1>
            <T className="mt-2 text-white/80">{t('welcome.inviteBody')}</T>
            <View className="mt-6 rounded-3xl border border-white/15 bg-white/10 p-5">
              <View className="flex-row items-center gap-4">
                <Avatar gender={d.gender} name={f.loc(d.name)} size={64} online={d.onlineNow} />
                <View className="flex-1"><T w="extrabold" className="text-h2 text-white">{f.loc(d.name)}</T><T className="text-sm text-white/75">{t(`specialty.${d.specialty}`)}{d.clinic ? ` · ${t(`area.${d.clinic.area}`)}` : ''}</T>
                  <View className="mt-1.5 flex-row flex-wrap gap-1.5">{d.verified ? <Badge tone="dark" icon={ShieldCheck} label={t('badges.verified')} /> : null}{d.usesEyadtiErp ? <Badge tone="dark" icon={Zap} label={t('badges.eyadti')} /> : null}</View></View>
              </View>
              {d.usesEyadtiErp ? <View className="mt-4 rounded-xl bg-white/10 p-3"><T className="text-sm text-primary-100">{t('welcome.inviteErp')}</T></View> : null}
            </View>
          </>
        )}
      </View>
      <View className="px-6 pb-4"><Button block size="lg" variant="white" disabled={!d} title={t('common.continue')} onPress={() => { const s = useApp.getState(); s.setReturnTo(`/doctor/${d!.id}`); router.push(s.signedIn ? `/doctor/${d!.id}` : '/auth/phone'); }} /></View>
    </HeroBg>
  );
}

/* ───────── 3a. Phone ───────── */
export function PhoneScreen() {
  const t = useT(); const [phone, setPhone] = useState(''); const [err, setErr] = useState<string>(); const country = useApp((s) => s.country);
  const m = useMutation({ mutationFn: (p: string) => api.sendOtp(p), onSuccess: (_, p) => { useApp.getState().setPendingPhone(formatPhone(p, country)); router.push('/auth/otp'); } });
  const submit = () => { if (!isValidMobile(phone, country)) return setErr(t('auth.phoneInvalid')); setErr(undefined); m.mutate(phone); };
  return (
    <Screen back end={<LanguageToggle />} footer={<Button block size="lg" title={t('auth.sendCode')} loading={m.isPending} onPress={submit} />}>
      <View><IconTile icon={Phone} tone="teal" size={52} /><H1 className="mt-4">{t('auth.phoneTitle')}</H1><T className="mt-1 text-ink-500">{t('auth.phoneBody')}</T></View>
      <PhoneInput code={phoneCountry[country].code} flag={phoneCountry[country].flag} placeholder={phoneCountry[country].example} label={t('auth.phoneLabel')} value={phone} onChangeText={(v) => { setPhone(v); if (err) setErr(undefined); }} error={err} />
      {m.isError ? <Banner tone="danger" body={t('states.errorBody')} action={<Button size="sm" variant="ghost" title={t('common.retry')} onPress={submit} />} /> : null}
      <View className="flex-row items-center justify-center gap-1.5"><Lock size={14} color={colors.ink[500]} /><T className="text-xs text-ink-500">PDPL 151/2020</T></View>
    </Screen>
  );
}

/* ───────── 3b. OTP ───────── */
export function OtpScreen() {
  const t = useT(); const f = useFmt();
  const phone = useApp((s) => s.pendingPhone) ?? '+20 10 1234 5678'; const onboarded = useApp((s) => s.onboarded);
  const [code, setCode] = useState(''); const [left, setLeft] = useState<number>(policyConfig.otpResendSeconds);
  useEffect(() => { if (left <= 0) return; const id = setTimeout(() => setLeft(left - 1), 1000); return () => clearTimeout(id); }, [left]);
  const m = useMutation({ mutationFn: () => api.verifyOtp(code), onSuccess: () => { if (onboarded) finish(); else router.push('/onboarding/profile'); } });
  const resend = useMutation({ mutationFn: () => api.sendOtp(phone), onSuccess: () => { setLeft(policyConfig.otpResendSeconds); setCode(''); m.reset(); toast(t('auth.resend'), 'success'); } });
  const err = m.error instanceof ApiError ? m.error : null; const locked = err?.code === 'otp_locked';
  const msg = err?.code === 'otp_invalid' ? t('auth.otpInvalid', { left: f.num(err.message) }) : err?.code === 'otp_expired' ? t('auth.otpExpired') : locked ? t('auth.otpLocked') : m.isError ? t('states.errorBody') : null;
  useEffect(() => { if (code.length === 6 && !m.isPending && !locked) m.mutate(); }, [code]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <Screen back>
      <View><IconTile icon={MessageSquareText} tone="blue" size={52} /><H1 className="mt-4">{t('auth.otpTitle')}</H1>
        <T className="mt-1 text-ink-500">{t('auth.otpBody', { phone: '' })}<T w="semibold" style={{ writingDirection: 'ltr' }}>{f.num(phone)}</T></T>
        <Pressable onPress={() => router.back()} className="min-h-[44px] justify-center self-start"><T w="semibold" className="text-sm text-cyan-700">{t('auth.changeNumber')}</T></Pressable></View>
      <OTPInput value={code} onChange={setCode} error={!!msg} digitLabel={(n) => t('a11y.otpDigit', { n })} />
      {msg ? <Banner tone="danger" body={msg} action={locked ? <Button size="sm" variant="ghost" title={t('common.contactSupport')} onPress={() => Linking.openURL('https://wa.me/200000000000')} /> : undefined} /> : null}
      <Button block size="lg" title={t('auth.verify')} loading={m.isPending} disabled={code.length < 6 || locked} onPress={() => m.mutate()} />
      <View className="items-center">{left > 0 ? <T accessibilityLiveRegion="polite" className="text-sm text-ink-500">{t('auth.resendIn', { s: f.num(left) })}</T> : <Button variant="ghost" title={t('auth.resend')} loading={resend.isPending} onPress={() => resend.mutate()} />}</View>
      <View className="rounded-lg bg-bg-alt p-2"><T className="text-center text-xs text-ink-500">{t('auth.otpHint')}</T></View>
    </Screen>
  );
}

/* ───────── 4. Basic profile ───────── */
export function BasicProfileScreen() {
  const t = useT();
  const [name, setName] = useState(''); const [gender, setGender] = useState<'male' | 'female'>(); const [dob, setDob] = useState('');
  const [errs, setErrs] = useState<Record<string, string>>({});
  const m = useMutation({ mutationFn: () => api.updateMe({ name: name.trim(), gender, dob }), onSuccess: () => router.push('/onboarding/medical') });
  const submit = () => {
    const e: Record<string, string> = {};
    if (name.trim().length < 2) e.name = t('profile.nameRequired');
    if (!gender) e.gender = t('profile.genderRequired');
    if (!isDate(dob)) e.dob = t('profile.dobRequired');
    setErrs(e); if (!Object.keys(e).length) m.mutate();
  };
  return (
    <Screen back footer={<Button block size="lg" title={t('common.continue')} loading={m.isPending} onPress={submit} />}>
      <OnbProgress step={0} />
      <View><H1>{t('profile.basicTitle')}</H1><T className="mt-1 text-ink-500">{t('profile.basicBody')}</T></View>
      <Input label={t('profile.name')} placeholder={t('profile.namePh')} icon={UserRound} value={name} onChangeText={setName} error={errs.name} autoComplete="name" />
      <View>
        <T w="semibold" className="mb-1.5 text-sm">{t('profile.gender')}</T>
        <View className="flex-row gap-2" accessibilityRole="radiogroup">
          {(['male', 'female'] as const).map((g) => (
            <Pressable key={g} accessibilityRole="radio" accessibilityState={{ checked: gender === g }} onPress={() => setGender(g)} className={`min-h-[48px] flex-1 items-center justify-center rounded-input border ${gender === g ? 'border-primary-600 bg-primary-50' : 'border-border bg-bg-alt'}`}>
              <T w="semibold" className={gender === g ? 'text-primary-700' : ''}>{t(`gender.${g}`)}</T>
            </Pressable>
          ))}
        </View>
        {errs.gender ? <T accessibilityRole="alert" className="mt-1.5 text-xs text-danger">{errs.gender}</T> : null}
      </View>
      <Input label={t('profile.dob')} placeholder="YYYY-MM-DD" value={dob} onChangeText={setDob} error={errs.dob} keyboardType="numbers-and-punctuation" maxLength={10} />
    </Screen>
  );
}

/* ───────── 5. Medical profile (skippable) ───────── */
export const conditionKeys = ['diabetes', 'hypertension', 'asthma', 'heart', 'thyroid', 'kidney'] as const;
export const bloodTypes = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'];
export function MedicalForm({ onDone, submitLabel }: { onDone: () => void; submitLabel: string }) {
  const t = useT(); const qc = useQueryClient();
  const me = useQuery({ queryKey: ['me'], queryFn: api.getMe });
  const [conds, setConds] = useState<string[]>([]); const [other, setOther] = useState('');
  const [allergies, setAllergies] = useState(''); const [meds, setMeds] = useState(''); const [blood, setBlood] = useState('');
  useEffect(() => { if (me.data) { setConds(me.data.chronicConditions); setAllergies(me.data.allergies.join(', ')); setMeds(me.data.medications.join(', ')); setBlood(me.data.bloodType ?? ''); } }, [me.data]);
  const split = (s: string) => s.split(/[,،]/).map((x) => x.trim()).filter(Boolean);
  const m = useMutation({
    mutationFn: () => api.updateMe({ chronicConditions: [...conds, ...(other ? [other] : [])], allergies: split(allergies), medications: split(meds), bloodType: blood || undefined }),
    onSuccess: () => { void qc.invalidateQueries({ queryKey: ['me'] }); useApp.getState().skipMedical(false); onDone(); },
  });
  return (
    <View className="gap-5">
      <View>
        <T w="semibold" className="mb-2 text-sm">{t('medical.conditions')}</T>
        <View className="flex-row flex-wrap gap-2">{conditionKeys.map((c) => <Chip key={c} label={t(`medical.c_${c}`)} selected={conds.includes(c)} onPress={() => setConds((x) => (x.includes(c) ? x.filter((y) => y !== c) : [...x, c]))} />)}</View>
        <View className="mt-2"><Input placeholder={t('medical.otherPh')} value={other} onChangeText={setOther} accessibilityLabel={t('medical.otherPh')} /></View>
      </View>
      <Input label={t('medical.allergies')} placeholder={t('medical.allergiesPh')} value={allergies} onChangeText={setAllergies} optional={t('common.optional')} />
      <Input label={t('medical.medications')} placeholder={t('medical.medicationsPh')} value={meds} onChangeText={setMeds} optional={t('common.optional')} />
      <Select label={t('medical.bloodType')} value={blood} onChange={setBlood} placeholder="—" options={bloodTypes.map((b) => ({ value: b, label: b }))} />
      <Button block size="lg" title={submitLabel} loading={m.isPending} onPress={() => m.mutate()} />
    </View>
  );
}
export function MedicalProfileScreen() {
  const t = useT();
  return (
    <Screen back end={<Button variant="ghost" size="sm" title={t('common.skip')} onPress={() => { useApp.getState().skipMedical(true); router.push('/onboarding/family'); }} />}>
      <OnbProgress step={1} />
      <View><H1>{t('medical.title')}</H1><T className="mt-1 text-ink-500">{t('medical.body')}</T></View>
      <MedicalForm submitLabel={t('common.continue')} onDone={() => router.push('/onboarding/family')} />
    </Screen>
  );
}

/* ───────── 6. Family members (skippable) ───────── */
export function FamilyEditor() {
  const t = useT(); const f = useFmt(); const qc = useQueryClient();
  const me = useQuery({ queryKey: ['me'], queryFn: api.getMe });
  const [name, setName] = useState(''); const [relation, setRelation] = useState<FamilyMember['relation']>('child'); const [dob, setDob] = useState('');
  const [adding, setAdding] = useState(false);
  const save = useMutation({ mutationFn: (familyMembers: FamilyMember[]) => api.updateMe({ familyMembers }), onSuccess: (d) => qc.setQueryData(['me'], d) });
  const list = me.data?.familyMembers ?? [];
  return (
    <View className="gap-3">
      {me.isLoading ? <Skeleton className="h-16" /> : list.length === 0 && !adding ? <View className="rounded-xl border border-dashed border-border p-5"><T className="text-center text-sm text-ink-500">{t('family.empty')}</T></View> : null}
      {list.map((m) => (
        <Card key={m.id} className="flex-row items-center gap-3 p-3">
          <Avatar name={m.name} size={44} />
          <View className="flex-1"><T w="bold">{m.name}</T><T className="text-xs text-ink-500">{t(`relation.${m.relation}`)} · {f.date(m.dob, 'd MMM yyyy')}</T></View>
          <Pressable accessibilityRole="button" accessibilityLabel={`${t('common.remove')} ${m.name}`} onPress={() => save.mutate(list.filter((x) => x.id !== m.id))} className="h-11 w-11 items-center justify-center rounded-full"><Trash2 size={20} color={colors.ink[400]} /></Pressable>
        </Card>
      ))}
      {adding ? (
        <Card className="gap-3">
          <Input label={t('family.name')} value={name} onChangeText={setName} />
          <Select label={t('family.relation')} value={relation} onChange={(v) => setRelation(v as FamilyMember['relation'])} options={(['child', 'parent', 'spouse', 'other'] as const).map((r) => ({ value: r, label: t(`relation.${r}`) }))} />
          <Input label={t('family.dob')} placeholder="YYYY-MM-DD" value={dob} onChangeText={setDob} keyboardType="numbers-and-punctuation" maxLength={10} error={dob && !isDate(dob) ? t('profile.dobRequired') : undefined} />
          <View className="flex-row gap-2">
            <View className="flex-1"><Button block title={t('common.save')} disabled={!name || !isDate(dob)} loading={save.isPending} onPress={() => save.mutate([...list, { id: `f${Date.now()}`, name, relation, dob }], { onSuccess: () => { setAdding(false); setName(''); setDob(''); toast(t('family.addedToast'), 'success'); } })} /></View>
            <Button variant="secondary" title={t('common.cancel')} onPress={() => setAdding(false)} />
          </View>
        </Card>
      ) : <Button block variant="secondary" icon={Plus} title={t('family.add')} onPress={() => setAdding(true)} />}
    </View>
  );
}
export function FamilyOnboardingScreen() {
  const t = useT();
  return (
    <Screen back end={<Button variant="ghost" size="sm" title={t('common.skip')} onPress={() => router.push('/onboarding/consent')} />} footer={<Button block size="lg" title={t('common.continue')} onPress={() => router.push('/onboarding/consent')} />}>
      <OnbProgress step={2} />
      <View><H1>{t('family.title')}</H1><T className="mt-1 text-ink-500">{t('family.body')}</T></View>
      <FamilyEditor />
    </Screen>
  );
}

/* ───────── 7. Consent ───────── */
export function ConsentScreen() {
  const t = useT(); const f = useFmt(); const lang = useApp((s) => s.locale);
  const [ok, setOk] = useState(false); const [tried, setTried] = useState(false);
  const m = useMutation({ mutationFn: api.acceptConsent, onSuccess: (c) => { track('consent_accepted', c); track('signup_complete'); finish(); } });
  const points = [{ i: Lock, k: 'p1', tone: 'teal' as const }, { i: Video, k: 'p2', tone: 'blue' as const }, { i: ShieldCheck, k: 'p3', tone: 'tealBlue' as const }];
  const link = (doc: string) => Linking.openURL(`${SITE}${lang === 'en' ? '/en' : ''}/legal/${doc}`);
  return (
    <Screen back footer={<Button block size="lg" title={t('consent.agree')} loading={m.isPending} onPress={() => { setTried(true); if (ok) m.mutate(); }} />}>
      <OnbProgress step={3} />
      <View><H1>{t('consent.title')}</H1><T className="mt-1 text-ink-500">{t('consent.body')}</T></View>
      {points.map((p) => (
        <Card key={p.k} className="flex-row gap-3.5">
          <IconTile icon={p.i} tone={p.tone} size={40} />
          <View className="flex-1"><T w="extrabold">{t(`consent.${p.k}Title`)}</T><T className="mt-0.5 text-sm text-ink-500">{t(`consent.${p.k}`)}</T></View>
        </Card>
      ))}
      <View className="flex-row flex-wrap gap-x-4">
        {(['privacy', 'terms', 'teleConsent'] as const).map((k) => <Pressable key={k} accessibilityRole="link" onPress={() => link(k === 'teleConsent' ? 'consent' : k)} className="min-h-[44px] justify-center"><T w="semibold" className="text-sm text-cyan-700">{t(`consent.${k}`)}</T></Pressable>)}
      </View>
      <View className="rounded-xl border border-border bg-surface p-3">
        <Checkbox checked={ok} onChange={setOk} label={t('consent.checkbox')} />
        {tried && !ok ? <T accessibilityRole="alert" className="ms-9 text-xs text-danger">{t('consent.mustAgree')}</T> : null}
      </View>
      <T className="text-xs text-ink-400">{t('consent.version', { v: f.num(policyConfig.consentVersion) })}</T>
    </Screen>
  );
}

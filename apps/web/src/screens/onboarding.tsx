'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { CalendarCheck, FolderHeart, Lock, MessageSquareText, Phone, Plus, ShieldCheck, Trash2, UserRound, Video, Zap } from 'lucide-react';
import { ApiError, type FamilyMember } from '@eyadti/types';
import { api } from '@eyadti/mocks';
import { formatPhone, isValidMobile, phoneCountry, policyConfig, track, useApp } from '@eyadti/core';
import { cn } from '@/lib/cn';
import { useFmt, useHref } from '@/lib/hooks';
import { useLang, useT } from '@/lib/providers';
import { Avatar, Badge, Banner, Button, Card, Checkbox, Chip, IconTile, Input, Logo, OTPInput, PhoneInput, Select, Skeleton } from '@/components/ui/primitives';
import { LanguageToggle, StepProgress, TopBar } from '@/components/domain';
import { toast } from '@/components/ui/toast';

const onboardingSteps = ['profile', 'medical', 'family', 'consent'] as const;
function OnbProgress({ step }: { step: number }) {
  const t = useT();
  return <div className="mb-6 mt-2"><StepProgress steps={[t('profile.basicTitle'), t('medical.title'), t('family.title'), t('consent.title')]} current={step} /></div>;
}

/** Where to go after sign-in/onboarding: back to the step the guest came from (Brief §8.10) */
function useFinish() {
  const router = useRouter(); const href = useHref();
  return () => {
    const s = useApp.getState(); s.signIn(); s.finishOnboarding();
    const back = s.returnTo; s.setReturnTo(undefined);
    router.replace(back ?? href('/app'));
  };
}

/* ───────── 2. Welcome ───────── */
export function WelcomeScreen() {
  const t = useT(); const lang = useLang(); const router = useRouter(); const href = useHref();
  const [i, setI] = useState(0);
  const slides = [
    { icon: CalendarCheck, tone: 'teal' as const, k: 1 }, { icon: Video, tone: 'blue' as const, k: 2 }, { icon: FolderHeart, tone: 'tealBlue' as const, k: 3 },
  ];
  useEffect(() => { const id = setInterval(() => setI((x) => (x + 1) % 3), 4500); return () => clearInterval(id); }, []);
  const s = slides[i]!;
  return (
    <div className="relative flex min-h-screen flex-col overflow-hidden bg-gradient-hero text-white md:-mx-4 md:my-[-24px] md:rounded-none">
      <div aria-hidden className="pointer-events-none absolute -start-20 -top-24 h-72 w-72 rounded-full bg-[rgba(45,212,191,.55)] blur-3xl opacity-40" />
      <div aria-hidden className="pointer-events-none absolute -end-24 top-40 h-72 w-72 rounded-full bg-[rgba(59,130,246,.55)] blur-3xl opacity-40" />
      <div aria-hidden className="pointer-events-none absolute bottom-10 start-10 h-48 w-48 rounded-full bg-[rgba(251,191,36,.22)] blur-3xl" />
      <div className="relative flex items-center justify-between px-5 pt-5">
        <Logo lang={lang} light />
        <LanguageToggle light />
      </div>
      <div className="relative flex flex-1 flex-col justify-center px-6">
        <div className="glass mx-auto w-full max-w-sm rounded-3xl p-6" aria-live="polite">
          <IconTile icon={s.icon} tone={s.tone} size={56} />
          <h1 className="mt-5 text-display">{t(`welcome.slide${s.k}Title`)}</h1>
          <p className="mt-2 text-body text-white/80">{t(`welcome.slide${s.k}Body`)}</p>
        </div>
        <div className="mt-5 flex justify-center gap-2" role="tablist">
          {slides.map((x, n) => <button key={x.k} role="tab" aria-selected={n === i} aria-label={t(`welcome.slide${x.k}Title`)} onClick={() => setI(n)} className="flex h-11 w-8 items-center justify-center"><span className={cn('h-2 rounded-full transition-all', n === i ? 'w-6 bg-primary-300' : 'w-2 bg-white/40')} /></button>)}
        </div>
      </div>
      <div className="relative space-y-3 px-6 pb-10">
        <Button block size="lg" variant="white" icon={Phone} onClick={() => { track('signup_started'); router.push(href('/app/auth/phone')); }}>{t('welcome.continuePhone')}</Button>
        <Button block size="lg" variant="outlineLight" onClick={() => { useApp.getState().continueAsGuest(); router.push(href('/app/doctors')); }}>{t('welcome.browseGuest')}</Button>
        <p className="flex items-center justify-center gap-1.5 pt-1 text-xs text-white/70"><ShieldCheck className="h-4 w-4 text-primary-300" aria-hidden />{t('badges.notRecorded')} · {t('badges.verified')}</p>
      </div>
    </div>
  );
}

/* ───────── 1. Deep-link landing ───────── */
export function InviteScreen() {
  const { code } = useParams<{ code: string }>(); const t = useT(); const f = useFmt(); const lang = useLang(); const router = useRouter(); const href = useHref();
  const q = useQuery({ queryKey: ['invite', code], queryFn: () => api.resolveInvite(code), retry: false });
  useEffect(() => { track('deeplink_opened', { code, valid: !q.isError }); }, [code, q.isError]);
  if (q.isError) return (
    <div>
      <div className="mb-4"><Banner tone="warning">{t('welcome.inviteInvalid')}</Banner></div>
      <WelcomeScreen />
    </div>
  );
  return (
    <div className="flex min-h-screen flex-col bg-gradient-hero px-6 py-6 text-white md:-mx-4 md:my-[-24px]">
      <div className="flex items-center justify-between"><Logo lang={lang} light /><LanguageToggle light /></div>
      <div className="flex flex-1 flex-col justify-center">
        {q.isLoading || !q.data ? <Skeleton className="h-64 rounded-3xl opacity-30" /> : (
          <>
            <h1 className="text-display">{t('welcome.inviteTitle', { name: f.loc(q.data.name) })}</h1>
            <p className="mt-2 text-white/80">{t('welcome.inviteBody')}</p>
            <div className="glass mt-6 rounded-3xl p-5">
              <div className="flex items-center gap-4">
                <Avatar gender={q.data.gender} name={f.loc(q.data.name)} size={64} online={q.data.onlineNow} />
                <div><p className="text-h2">{f.loc(q.data.name)}</p><p className="text-sm text-white/75">{t(`specialty.${q.data.specialty}`)}{q.data.clinic ? ` · ${t(`area.${q.data.clinic.area}`)}` : ''}</p>
                  <div className="mt-1.5 flex gap-1.5">{q.data.verified && <Badge tone="dark" icon={ShieldCheck}>{t('badges.verified')}</Badge>}{q.data.usesEyadtiErp && <Badge tone="dark" icon={Zap}>{t('badges.eyadti')}</Badge>}</div></div>
              </div>
              {q.data.usesEyadtiErp && <p className="mt-4 rounded-xl bg-white/10 p-3 text-sm text-primary-100">{t('welcome.inviteErp')}</p>}
            </div>
          </>
        )}
      </div>
      <Button block size="lg" variant="white" disabled={!q.data} onClick={() => { useApp.getState().setReturnTo(href(`/app/doctors/${q.data!.id}`)); router.push(href(useApp.getState().signedIn ? `/app/doctors/${q.data!.id}` : '/app/auth/phone')); }}>{t('common.continue')}</Button>
    </div>
  );
}

/* ───────── 3a. Phone ───────── */
export function PhoneScreen() {
  const t = useT(); const router = useRouter(); const href = useHref(); const country = useApp((s) => s.country);
  const schema = z.object({ phone: z.string().refine((v) => isValidMobile(v, country), t('auth.phoneInvalid')) });
  const { register, handleSubmit, formState: { errors } } = useForm<{ phone: string }>({ resolver: zodResolver(schema), defaultValues: { phone: '' } });
  const m = useMutation({ mutationFn: (phone: string) => api.sendOtp(phone), onSuccess: (_, phone) => { useApp.getState().setPendingPhone(formatPhone(phone, country)); router.push(href('/app/auth/otp')); } });
  return (
    <>
      <TopBar back={href('/app/welcome')} end={<LanguageToggle />} transparent />
      <form onSubmit={handleSubmit((v) => m.mutate(v.phone))} className="mt-4 space-y-6" noValidate>
        <div><IconTile icon={Phone} tone="teal" size={52} /><h1 className="mt-4 text-h1">{t('auth.phoneTitle')}</h1><p className="mt-1 text-ink-500">{t('auth.phoneBody')}</p></div>
        <PhoneInput key={country} code={phoneCountry[country].code} flag={phoneCountry[country].flag} placeholder={phoneCountry[country].example} label={t('auth.phoneLabel')} error={errors.phone?.message} {...register('phone')} autoFocus />
        {m.isError && <Banner tone="danger" action={<Button size="sm" variant="ghost" type="submit">{t('common.retry')}</Button>}>{t('states.errorBody')}</Banner>}
        <Button block size="lg" type="submit" loading={m.isPending}>{t('auth.sendCode')}</Button>
        <p className="flex items-center justify-center gap-1.5 text-xs text-ink-500"><Lock className="h-3.5 w-3.5" aria-hidden />PDPL 151/2020</p>
      </form>
    </>
  );
}

/* ───────── 3b. OTP ───────── */
export function OtpScreen() {
  const t = useT(); const f = useFmt(); const router = useRouter(); const href = useHref(); const finish = useFinish();
  const phone = useApp((s) => s.pendingPhone) ?? '+20 10 1234 5678';
  const onboarded = useApp((s) => s.onboarded);
  const [code, setCode] = useState(''); const [left, setLeft] = useState<number>(policyConfig.otpResendSeconds);
  useEffect(() => { if (left <= 0) return; const id = setTimeout(() => setLeft(left - 1), 1000); return () => clearTimeout(id); }, [left]);
  const m = useMutation({
    mutationFn: () => api.verifyOtp(code),
    onSuccess: () => { if (onboarded) finish(); else router.push(href('/app/onboarding/profile')); },
  });
  const resend = useMutation({ mutationFn: () => api.sendOtp(phone), onSuccess: () => { setLeft(policyConfig.otpResendSeconds); setCode(''); m.reset(); toast(t('auth.resend'), 'success'); } });
  const err = m.error instanceof ApiError ? m.error : null;
  const locked = err?.code === 'otp_locked';
  const msg = err?.code === 'otp_invalid' ? t('auth.otpInvalid', { left: f.num(err.message) }) : err?.code === 'otp_expired' ? t('auth.otpExpired') : locked ? t('auth.otpLocked') : m.isError ? t('states.errorBody') : null;
  useEffect(() => { if (code.length === 6 && !m.isPending && !locked) m.mutate(); }, [code]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <>
      <TopBar back={href('/app/auth/phone')} transparent />
      <div className="mt-4 space-y-6">
        <div><IconTile icon={MessageSquareText} tone="blue" size={52} /><h1 className="mt-4 text-h1">{t('auth.otpTitle')}</h1>
          <p className="mt-1 text-ink-500">{t('auth.otpBody', { phone: '' })}<bdi dir="ltr" className="font-semibold text-ink-900">{f.num(phone)}</bdi></p>
          <Link href={href('/app/auth/phone')} className="mt-1 inline-flex min-h-[44px] items-center text-sm font-semibold text-cyan-700">{t('auth.changeNumber')}</Link></div>
        <OTPInput value={code} onChange={setCode} error={!!msg} label={t('auth.otpTitle')} digitLabel={(n) => t('a11y.otpDigit', { n })} />
        {msg && <Banner tone="danger" action={locked ? <a href="https://wa.me/200000000000" className="text-sm font-bold underline">{t('common.contactSupport')}</a> : undefined}>{msg}</Banner>}
        <Button block size="lg" loading={m.isPending} disabled={code.length < 6 || locked} onClick={() => m.mutate()}>{t('auth.verify')}</Button>
        <div className="text-center">
          {left > 0 ? <p className="text-sm text-ink-500" aria-live="polite">{t('auth.resendIn', { s: f.num(left) })}</p>
            : <Button variant="ghost" loading={resend.isPending} onClick={() => resend.mutate()}>{t('auth.resend')}</Button>}
        </div>
        <p className="rounded-lg bg-bg-alt p-2 text-center text-xs text-ink-500">{t('auth.otpHint')}</p>
      </div>
    </>
  );
}

/* ───────── 4. Basic profile ───────── */
export function BasicProfileScreen() {
  const t = useT(); const router = useRouter(); const href = useHref();
  const schema = z.object({
    name: z.string().trim().min(2, t('profile.nameRequired')),
    gender: z.enum(['male', 'female'], { errorMap: () => ({ message: t('profile.genderRequired') }) }),
    dob: z.string().min(1, t('profile.dobRequired')),
  });
  type V = z.infer<typeof schema>;
  const { register, handleSubmit, setValue, watch, formState: { errors } } = useForm<V>({ resolver: zodResolver(schema) });
  const gender = watch('gender');
  const m = useMutation({ mutationFn: (v: V) => api.updateMe(v), onSuccess: () => router.push(href('/app/onboarding/medical')) });
  return (
    <>
      <OnbProgress step={0} />
      <form onSubmit={handleSubmit((v) => m.mutate(v))} className="space-y-5" noValidate>
        <div><h1 className="text-h1">{t('profile.basicTitle')}</h1><p className="mt-1 text-ink-500">{t('profile.basicBody')}</p></div>
        <Input label={t('profile.name')} placeholder={t('profile.namePh')} icon={UserRound} error={errors.name?.message} {...register('name')} autoComplete="name" />
        <fieldset>
          <legend className="mb-1.5 text-sm font-semibold">{t('profile.gender')}</legend>
          <div className="grid grid-cols-2 gap-2" role="radiogroup">
            {(['male', 'female'] as const).map((g) => (
              <button type="button" key={g} role="radio" aria-checked={gender === g} onClick={() => setValue('gender', g, { shouldValidate: true })}
                className={cn('min-h-[48px] rounded-input border font-semibold', gender === g ? 'border-primary-600 bg-primary-50 text-primary-700' : 'border-border bg-bg-alt')}>{t(`gender.${g}`)}</button>
            ))}
          </div>
          {errors.gender && <p role="alert" className="mt-1.5 text-xs font-medium text-danger">{errors.gender.message}</p>}
        </fieldset>
        <Input type="date" label={t('profile.dob')} error={errors.dob?.message} {...register('dob')} max={new Date().toISOString().slice(0, 10)} />
        <Button block size="lg" type="submit" loading={m.isPending}>{t('common.continue')}</Button>
      </form>
    </>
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
  const m = useMutation({
    mutationFn: () => api.updateMe({ chronicConditions: [...conds, ...(other ? [other] : [])], allergies: allergies.split(',').map((s) => s.trim()).filter(Boolean), medications: meds.split(',').map((s) => s.trim()).filter(Boolean), bloodType: blood || undefined }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['me'] }); useApp.getState().skipMedical(false); onDone(); },
  });
  return (
    <div className="space-y-5">
      <fieldset>
        <legend className="mb-2 text-sm font-semibold">{t('medical.conditions')}</legend>
        <div className="flex flex-wrap gap-2">
          {conditionKeys.map((c) => <Chip key={c} selected={conds.includes(c)} onClick={() => setConds((x) => (x.includes(c) ? x.filter((y) => y !== c) : [...x, c]))}>{t(`medical.c_${c}`)}</Chip>)}
        </div>
        <div className="mt-2"><Input placeholder={t('medical.otherPh')} value={other} onChange={(e) => setOther(e.target.value)} aria-label={t('medical.otherPh')} /></div>
      </fieldset>
      <Input label={t('medical.allergies')} placeholder={t('medical.allergiesPh')} value={allergies} onChange={(e) => setAllergies(e.target.value)} optional={t('common.optional')} />
      <Input label={t('medical.medications')} placeholder={t('medical.medicationsPh')} value={meds} onChange={(e) => setMeds(e.target.value)} optional={t('common.optional')} />
      <Select label={t('medical.bloodType')} value={blood} onChange={(e) => setBlood(e.target.value)} placeholder="—" options={bloodTypes.map((b) => ({ value: b, label: b }))} />
      <Button block size="lg" loading={m.isPending} onClick={() => m.mutate()}>{submitLabel}</Button>
    </div>
  );
}
export function MedicalProfileScreen() {
  const t = useT(); const router = useRouter(); const href = useHref();
  return (
    <>
      <OnbProgress step={1} />
      <div className="mb-5 flex items-start justify-between gap-3">
        <div><h1 className="text-h1">{t('medical.title')}</h1><p className="mt-1 text-ink-500">{t('medical.body')}</p></div>
        <Button variant="ghost" size="sm" onClick={() => { useApp.getState().skipMedical(true); router.push(href('/app/onboarding/family')); }}>{t('common.skip')}</Button>
      </div>
      <MedicalForm submitLabel={t('common.continue')} onDone={() => router.push(href('/app/onboarding/family'))} />
    </>
  );
}

/* ───────── 6. Family members (skippable) ───────── */
export function FamilyEditor() {
  const t = useT(); const f = useFmt(); const qc = useQueryClient();
  const me = useQuery({ queryKey: ['me'], queryFn: api.getMe });
  const [name, setName] = useState(''); const [relation, setRelation] = useState<FamilyMember['relation']>('child'); const [dob, setDob] = useState('');
  const [adding, setAdding] = useState(false);
  const save = useMutation({
    mutationFn: (familyMembers: FamilyMember[]) => api.updateMe({ familyMembers }),
    onSuccess: (d) => { qc.setQueryData(['me'], d); },
  });
  const list = me.data?.familyMembers ?? [];
  return (
    <div className="space-y-3">
      {me.isLoading ? <Skeleton className="h-16" /> : list.length === 0 && !adding ? <p className="rounded-xl border border-dashed border-border p-5 text-center text-sm text-ink-500">{t('family.empty')}</p> : null}
      {list.map((m) => (
        <Card key={m.id} className="flex items-center gap-3 p-3">
          <Avatar name={m.name} size={44} />
          <div className="flex-1"><p className="font-bold">{m.name}</p><p className="text-xs text-ink-500">{t(`relation.${m.relation}`)} · {f.date(m.dob, 'd MMM yyyy')}</p></div>
          <button aria-label={`${t('common.remove')} ${m.name}`} onClick={() => save.mutate(list.filter((x) => x.id !== m.id))} className="flex h-11 w-11 items-center justify-center rounded-full text-ink-400 hover:bg-danger-50 hover:text-danger"><Trash2 className="h-5 w-5" aria-hidden /></button>
        </Card>
      ))}
      {adding ? (
        <Card className="space-y-3">
          <Input label={t('family.name')} value={name} onChange={(e) => setName(e.target.value)} />
          <Select label={t('family.relation')} value={relation} onChange={(e) => setRelation(e.target.value as FamilyMember['relation'])} options={(['child', 'parent', 'spouse', 'other'] as const).map((r) => ({ value: r, label: t(`relation.${r}`) }))} />
          <Input type="date" label={t('family.dob')} value={dob} onChange={(e) => setDob(e.target.value)} />
          <div className="flex gap-2">
            <Button className="flex-1" disabled={!name || !dob} loading={save.isPending} onClick={() => save.mutate([...list, { id: `f${Date.now()}`, name, relation, dob }], { onSuccess: () => { setAdding(false); setName(''); setDob(''); toast(t('family.addedToast'), 'success'); } })}>{t('common.save')}</Button>
            <Button variant="secondary" onClick={() => setAdding(false)}>{t('common.cancel')}</Button>
          </div>
        </Card>
      ) : <Button block variant="secondary" icon={Plus} onClick={() => setAdding(true)}>{t('family.add')}</Button>}
    </div>
  );
}
export function FamilyOnboardingScreen() {
  const t = useT(); const router = useRouter(); const href = useHref();
  return (
    <>
      <OnbProgress step={2} />
      <div className="mb-5 flex items-start justify-between gap-3">
        <div><h1 className="text-h1">{t('family.title')}</h1><p className="mt-1 text-ink-500">{t('family.body')}</p></div>
        <Button variant="ghost" size="sm" onClick={() => router.push(href('/app/onboarding/consent'))}>{t('common.skip')}</Button>
      </div>
      <FamilyEditor />
      <Button block size="lg" className="mt-6" onClick={() => router.push(href('/app/onboarding/consent'))}>{t('common.continue')}</Button>
    </>
  );
}

/* ───────── 7. Consent ───────── */
export function ConsentScreen() {
  const t = useT(); const href = useHref(); const finish = useFinish(); const f = useFmt();
  const [ok, setOk] = useState(false); const [tried, setTried] = useState(false);
  const m = useMutation({ mutationFn: api.acceptConsent, onSuccess: (c) => { track('consent_accepted', c); track('signup_complete'); finish(); } });
  const points = [{ i: Lock, k: 'p1', tone: 'teal' as const }, { i: Video, k: 'p2', tone: 'blue' as const }, { i: ShieldCheck, k: 'p3', tone: 'tealBlue' as const }];
  return (
    <>
      <OnbProgress step={3} />
      <h1 className="text-h1">{t('consent.title')}</h1><p className="mt-1 text-ink-500">{t('consent.body')}</p>
      <div className="mt-5 space-y-3">
        {points.map((p) => (
          <Card key={p.k} className="flex gap-3.5">
            <IconTile icon={p.i} tone={p.tone} size={40} />
            <div><h2 className="font-extrabold">{t(`consent.${p.k}Title`)}</h2><p className="mt-0.5 text-sm text-ink-500">{t(`consent.${p.k}`)}</p></div>
          </Card>
        ))}
      </div>
      <div className="mt-4 flex flex-wrap gap-x-4 text-sm font-semibold">
        <Link className="inline-flex min-h-[44px] items-center text-cyan-700 underline-offset-4 hover:underline" href={href('/legal/privacy')} target="_blank">{t('consent.privacy')}</Link>
        <Link className="inline-flex min-h-[44px] items-center text-cyan-700 underline-offset-4 hover:underline" href={href('/legal/terms')} target="_blank">{t('consent.terms')}</Link>
        <Link className="inline-flex min-h-[44px] items-center text-cyan-700 underline-offset-4 hover:underline" href={href('/legal/consent')} target="_blank">{t('consent.teleConsent')}</Link>
      </div>
      <div className="mt-4 rounded-xl border border-border bg-surface p-3">
        <Checkbox checked={ok} onChange={setOk} label={t('consent.checkbox')} />
        {tried && !ok && <p role="alert" className="ms-9 text-xs font-medium text-danger">{t('consent.mustAgree')}</p>}
      </div>
      <p className="mt-2 text-xs text-ink-400">{t('consent.version', { v: f.num(policyConfig.consentVersion) })}</p>
      <Button block size="lg" className="mt-5" loading={m.isPending} aria-disabled={!ok} onClick={() => { setTried(true); if (ok) m.mutate(); }}>{t('consent.agree')}</Button>
    </>
  );
}

export { onboardingSteps };

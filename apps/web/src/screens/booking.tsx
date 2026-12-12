'use client';
import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useParams, useRouter, useSearchParams } from 'next/navigation';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { CalendarPlus, CheckCircle2, Clock, Copy, CreditCard, MapPin, MessageCircle, Navigation, ShieldCheck, Stethoscope, Tag, Timer, Video, Zap } from 'lucide-react';
import { ApiError, type Appointment, type Doctor, type PaymentMethod, type VisitType } from '@eyadti/types';
import { api } from '@eyadti/mocks';
import { feeBreakdown, policyConfig, requiresPrepayment, track, useApp, validPromo } from '@eyadti/core';
import { cn } from '@/lib/cn';
import { useFmt, useHref, useNow } from '@/lib/hooks';
import { useT } from '@/lib/providers';
import { Avatar, Badge, Banner, Button, Card, Input, Skeleton } from '@/components/ui/primitives';
import { ErrorState } from '@/components/ui/states';
import { toast } from '@/components/ui/toast';
import { PaymentMethodTile, PolicyBlock, PriceRow, ProfileSwitcher, SlotPicker, StepProgress, TopBar, paymentIcons, useMemberName } from '@/components/domain';
import { RequireAuth } from '@/components/shell';

type Step = 'type' | 'slot' | 'summary' | 'payment';
const stepOrder: Step[] = ['type', 'slot', 'summary', 'payment'];

/** Booking flow (screens 12–15). Desktop: steps left, sticky summary right (Brief §7.2). */
export function BookingScreen() {
  const { doctorId, step } = useParams<{ doctorId: string; step: Step }>();
  const sp = useSearchParams(); const t = useT(); const href = useHref(); const router = useRouter();
  const booking = useApp((s) => s.booking); const setBooking = useApp((s) => s.setBooking);
  const doc = useQuery({ queryKey: ['doctor', doctorId], queryFn: () => api.getDoctor(doctorId) });

  // seed draft from the URL (profile → "Book virtual" / slot preview)
  useEffect(() => {
    const type = sp.get('type') as VisitType | null; const slot = sp.get('slot');
    if (booking.doctorId !== doctorId) { useApp.getState().resetBooking({ doctorId, type: type ?? undefined, slotStart: slot ?? undefined }); track('booking_started', { doctorId }); }
    else if (type || slot) setBooking({ ...(type ? { type } : {}), ...(slot ? { slotStart: slot } : {}) });
  }, [doctorId]); // eslint-disable-line react-hooks/exhaustive-deps

  if (doc.isLoading) return <div className="space-y-4 px-4 pt-4 md:px-0"><Skeleton className="h-10 w-1/2" /><Skeleton className="h-64 rounded-card" /></div>;
  if (doc.isError || !doc.data) return <ErrorState error={doc.error} onRetry={() => doc.refetch()} />;
  const d = doc.data;
  const go = (s: Step) => router.push(href(`/app/book/${doctorId}/${s}`));
  const idx = stepOrder.indexOf(step);
  const labels = [t('booking.type'), t('booking.when'), t('booking.summaryTitle'), t('payment.title')];

  const body = (
    <>
      {step === 'type' && <TypeStep d={d} onNext={() => go('slot')} />}
      {step === 'slot' && <SlotStep d={d} onNext={() => go('summary')} />}
      {step === 'summary' && <RequireAuth><SummaryStep d={d} onPay={() => go('payment')} /></RequireAuth>}
      {step === 'payment' && <RequireAuth><PaymentStep d={d} /></RequireAuth>}
    </>
  );
  return (
    <div className="px-4 md:px-0">
      <TopBar back title={labels[idx]} />
      <div className="pt-2 md:grid md:grid-cols-[minmax(0,1fr)_300px] md:gap-6">
        <div className="min-w-0 space-y-5">
          <StepProgress steps={labels} current={idx} />
          {body}
        </div>
        <aside className="hidden md:block"><div className="sticky top-6"><StickySummary d={d} /></div></aside>
      </div>
    </div>
  );
}

function StickySummary({ d }: { d: Doctor }) {
  const t = useT(); const f = useFmt(); const b = useApp((s) => s.booking);
  const fee = b.type ? d.fees[b.type] ?? 0 : Math.min(d.fees.virtual ?? 1e9, d.fees.physical ?? 1e9);
  const br = feeBreakdown(fee, b.promo);
  return (
    <Card>
      <p className="mb-3 text-sm font-bold text-ink-500">{t('web.webapp.sticky')}</p>
      <div className="flex items-center gap-3"><Avatar gender={d.gender} name={f.loc(d.name)} size={48} /><div><p className="font-extrabold">{f.loc(d.name)}</p><p className="text-sm text-ink-500">{t(`specialty.${d.specialty}`)}</p></div></div>
      <dl className="mt-4 space-y-2 text-sm">
        <div className="flex justify-between gap-2"><dt className="text-ink-500">{t('booking.type')}</dt><dd className="font-semibold">{b.type ? t(`visitType.${b.type}`) : '—'}</dd></div>
        <div className="flex justify-between gap-2"><dt className="text-ink-500">{t('booking.when')}</dt><dd className="font-semibold">{b.slotStart ? f.dateTime(b.slotStart) : '—'}</dd></div>
      </dl>
      <div className="mt-3 border-t border-border pt-2">
        <PriceRow label={t('booking.consultation')} value={f.money(br.consultation, d?.currency)} />
        {br.discount > 0 && <PriceRow label={t('booking.discount')} value={`−${f.money(br.discount, d?.currency)}`} tone="success" />}
        <PriceRow strong label={t('booking.total')} value={f.money(br.total, d?.currency)} />
      </div>
      <p className="mt-2 flex items-center gap-1.5 text-xs text-ink-500"><ShieldCheck className="h-4 w-4 text-primary-600" aria-hidden />{t('booking.noHiddenFees')}</p>
    </Card>
  );
}

/* ───────── 12. Attendance type ───────── */
function TypeStep({ d, onNext }: { d: Doctor; onNext: () => void }) {
  const t = useT(); const f = useFmt(); const b = useApp((s) => s.booking); const setBooking = useApp((s) => s.setBooking);
  return (
    <section className="space-y-4">
      <h2 className="text-h2">{t('booking.typeTitle')}</h2>
      <div className="grid gap-3 sm:grid-cols-2" role="radiogroup">
        {(['virtual', 'physical'] as const).map((type) => {
          const fee = d.fees[type]; const sel = b.type === type; const I = type === 'virtual' ? Video : Stethoscope;
          return (
            <button key={type} role="radio" aria-checked={sel} disabled={fee == null} onClick={() => setBooking({ type, slotStart: undefined })}
              className={cn('flex min-h-[160px] flex-col items-start rounded-card border-2 p-5 text-start transition disabled:cursor-not-allowed disabled:opacity-50', sel ? 'border-primary-600 bg-primary-50 dark:bg-primary-600/10' : 'border-border bg-surface hover:border-primary-300')}>
              <span className={cn('flex h-12 w-12 items-center justify-center rounded-xl', sel ? 'bg-gradient-brand text-white' : 'bg-bg-alt text-primary-600')}><I className="h-6 w-6" aria-hidden /></span>
              <span className="mt-3 text-h2">{t(`visitType.${type}`)}</span>
              <span className="text-sm text-ink-500">{fee == null ? t('booking.notOffered') : type === 'virtual' ? t('booking.virtualDesc') : t('booking.physicalDesc', { area: d.clinic ? t(`area.${d.clinic.area}`) : '' })}</span>
              {fee != null && <span className="mt-auto flex w-full items-center justify-between pt-3"><span className="text-h2 font-extrabold text-primary-700 dark:text-primary-300">{f.money(fee, d?.currency)}</span><span className="inline-flex items-center gap-1 text-sm text-ink-500"><Clock className="h-4 w-4" aria-hidden />{t('doctor.duration', { n: f.num(30) })}</span></span>}
            </button>
          );
        })}
      </div>
      <Button block size="lg" disabled={!b.type} onClick={onNext}>{t('common.continue')}</Button>
    </section>
  );
}

/* ───────── 13. Date & time ───────── */
function SlotStep({ d, onNext }: { d: Doctor; onNext: () => void }) {
  const t = useT(); const b = useApp((s) => s.booking); const setBooking = useApp((s) => s.setBooking);
  const type = b.type ?? (d.fees.virtual != null ? 'virtual' : 'physical');
  useEffect(() => { if (!b.type) setBooking({ type }); }, [b.type, type, setBooking]);
  return (
    <section className="space-y-4">
      <h2 className="text-h2">{t('booking.slotTitle')}</h2>
      <Card><SlotPicker doctor={d} type={type} value={b.slotStart} onChange={(slotStart) => { setBooking({ slotStart }); track('slot_selected', { doctorId: d.id, slotStart }); }} /></Card>
      <Button block size="lg" disabled={!b.slotStart} onClick={onNext}>{t('common.continue')}</Button>
    </section>
  );
}

/* ───────── 14. Booking summary ───────── */
function SummaryStep({ d, onPay }: { d: Doctor; onPay: () => void }) {
  const t = useT(); const f = useFmt(); const router = useRouter(); const href = useHref(); const qc = useQueryClient();
  const b = useApp((s) => s.booking); const setBooking = useApp((s) => s.setBooking); const active = useApp((s) => s.activeProfile);
  const me = useQuery({ queryKey: ['me'], queryFn: api.getMe });
  const [promo, setPromo] = useState(b.promo ?? ''); const [promoErr, setPromoErr] = useState<string>();
  const type = b.type ?? 'virtual';
  const fee = d.fees[type] ?? 0; const br = feeBreakdown(fee, b.promo);
  const prepay = requiresPrepayment(type, d, me.data);
  useEffect(() => { track('booking_summary_viewed', { doctorId: d.id }); }, [d.id]);
  const hold = useMutation({
    mutationFn: () => api.holdSlot({ doctorId: d.id, type, start: b.slotStart!, forMemberId: active }),
    onSuccess: async (a) => {
      setBooking({ appointmentId: a.id, forMemberId: active });
      if (a.payAtClinic) { await api.confirmPayAtClinic(a.id); qc.invalidateQueries({ queryKey: ['appointments'] }); track('booking_confirmed', { type, payAtClinic: true }); router.push(href(`/app/book/${d.id}/confirmed?appt=${a.id}`)); }
      else onPay();
    },
    onError: (e) => {
      if (e instanceof ApiError && e.code === 'slot_taken') { toast(t('booking.slotTaken'), 'error'); setBooking({ slotStart: undefined }); qc.invalidateQueries({ queryKey: ['slots'] }); router.push(href(`/app/book/${d.id}/slot`)); }
    },
  });
  if (!b.slotStart) return <Banner tone="warning" action={<Link className="font-bold underline" href={href(`/app/book/${d.id}/slot`)}>{t('booking.slotTitle')}</Link>}>{t('booking.noSlots')}</Banner>;
  return (
    <section className="space-y-4">
      <Card className="space-y-3">
        <div className="flex items-center justify-between gap-3"><span className="text-sm text-ink-500">{t('booking.patient')}</span><ProfileSwitcher compact /></div>
        <Row label={t('booking.doctor')} value={<span className="flex items-center gap-2"><Avatar gender={d.gender} name={f.loc(d.name)} size={28} />{f.loc(d.name)}</span>} />
        <Row label={t('booking.type')} value={t(`visitType.${type}`)} />
        <Row label={t('booking.when')} value={f.dateTime(b.slotStart)} />
        {type === 'physical' && d.clinic && <Row label={t('confirm.address')} value={f.loc(d.clinic.address)} />}
      </Card>
      <Card>
        <PriceRow label={t('booking.consultation')} value={f.money(br.consultation, d?.currency)} />
        <PriceRow label={t('booking.serviceFee')} value={br.serviceFee === 0 ? t('common.free') : f.money(br.serviceFee, d?.currency)} />
        {br.discount > 0 && <PriceRow label={t('booking.discount')} value={`−${f.money(br.discount, d?.currency)}`} tone="success" />}
        <PriceRow strong label={t('booking.total')} value={f.money(br.total, d?.currency)} />
        <div className="mt-3">
          <Input icon={Tag} label={t('booking.promo')} placeholder={t('booking.promoPh')} value={promo} onChange={(e) => { setPromo(e.target.value); setPromoErr(undefined); }} error={promoErr} hint={b.promo ? t('booking.promoApplied') : t('booking.promoHint')}
            end={<Button size="sm" variant="ghost" onClick={() => { if (validPromo(promo)) { setBooking({ promo }); toast(t('booking.promoApplied'), 'success'); } else setPromoErr(t('booking.promoInvalid')); }}>{t('booking.applyPromo')}</Button>} />
        </div>
      </Card>
      {type === 'physical' && (prepay
        ? <Banner tone="warning" title={t('booking.prepayRequired')}>{d.requiresPrepayment ? t('booking.prepayDoctor') : t('booking.prepayNoShow')}</Banner>
        : <Banner tone="success" icon={MapPin} title={t('booking.payAtClinic')}>{t('booking.payAtClinicBody')}</Banner>)}
      <PolicyBlock defaultOpen />
      <p className="text-xs text-ink-500">{t('booking.policyAgree')} {t('booking.noHiddenFees')}</p>
      <Button block size="lg" loading={hold.isPending} onClick={() => hold.mutate()}>{prepay ? t('booking.confirmPay') : t('booking.confirmBook')}</Button>
      {hold.isError && !(hold.error instanceof ApiError && hold.error.code === 'slot_taken') && <Banner tone="danger" action={<Button size="sm" variant="ghost" onClick={() => hold.mutate()}>{t('common.retry')}</Button>}>{t('states.errorBody')}</Banner>}
    </section>
  );
}
function Row({ label, value }: { label: string; value: React.ReactNode }) {
  return <div className="flex items-center justify-between gap-3 border-t border-border pt-3 text-sm"><span className="text-ink-500">{label}</span><span className="text-end font-semibold">{value}</span></div>;
}

/* ───────── Hold timer ───────── */
export function HoldTimer({ appt, onExpire }: { appt?: Appointment; onExpire?: () => void }) {
  const t = useT(); const f = useFmt(); const now = useNow(1000);
  const ms = appt?.holdExpiresAt ? new Date(appt.holdExpiresAt).getTime() - now : 0;
  useEffect(() => { if (appt?.holdExpiresAt && ms <= 0) onExpire?.(); }, [ms <= 0]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!appt?.holdExpiresAt) return null;
  return <p className={cn('inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-sm font-bold', ms < 120e3 ? 'bg-danger-50 text-danger-700' : 'bg-warning-50 text-warning-700')} aria-live="off"><Timer className="h-4 w-4" aria-hidden />{t('payment.holdTimer', { t: f.countdown(ms) })}</p>;
}

/* ───────── 15. Payment ───────── */
function PaymentStep({ d }: { d: Doctor }) {
  const t = useT(); const f = useFmt(); const router = useRouter(); const href = useHref(); const qc = useQueryClient();
  const b = useApp((s) => s.booking);
  const appt = useQuery({ queryKey: ['appt', b.appointmentId], queryFn: () => api.getAppointment(b.appointmentId!), enabled: !!b.appointmentId });
  const [method, setMethod] = useState<PaymentMethod | 'saved'>('card');
  const [card, setCard] = useState(''); const [exp, setExp] = useState(''); const [cvv, setCvv] = useState(''); const [wallet, setWallet] = useState('');
  const amount = feeBreakdown(appt.data?.fee ?? d.fees[b.type ?? 'virtual'] ?? 0, b.promo).total;
  const pay = useMutation({
    mutationFn: () => { track('payment_started', { method }); return api.pay(b.appointmentId!, method === 'saved' ? 'card' : method, { amount, cardNumber: method === 'card' ? card : method === 'saved' ? '4242' : undefined }); },
    onSuccess: (a) => {
      qc.setQueryData(['appt', a.id], a); qc.invalidateQueries({ queryKey: ['appointments'] });
      if (a.payment?.method === 'fawry') { router.push(href(`/app/book/${d.id}/fawry?appt=${a.id}`)); return; }
      track('payment_success', { method }); track('booking_confirmed', { type: a.type });
      router.push(href(`/app/book/${d.id}/confirmed?appt=${a.id}`));
    },
    onError: (e) => {
      track('payment_failed', { method, code: e instanceof ApiError ? e.code : 'unknown' });
      router.push(href(`/app/book/${d.id}/failed?appt=${b.appointmentId}&reason=${e instanceof ApiError ? e.code : 'unknown'}`));
    },
  });
  if (!b.appointmentId) return <Banner tone="warning">{t('booking.noSlots')}</Banner>;
  const methods = ([
    { id: 'saved', title: '•••• 4242', sub: `${t('payment.saved')} · Visa` },
    { id: 'card', title: t('payment.card'), sub: t('payment.cardSub') },
    { id: 'wallet', title: t('payment.wallet'), sub: t('payment.walletSub') },
    { id: 'instapay', title: t('payment.instapay'), sub: t('payment.instapaySub') },
    { id: 'fawry', title: t('payment.fawry'), sub: t('payment.fawrySub') },
  ] as { id: PaymentMethod | 'saved'; title: string; sub: string }[]).filter((m) => (d.currency ?? 'EGP') === 'EGP' || m.id === 'saved' || m.id === 'card'); // wallets / InstaPay / Fawry are Egypt-only
  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm text-ink-500">{t('payment.amount')}: <b className="text-h2 font-extrabold text-ink-900">{f.money(amount, d?.currency)}</b></p>
        <HoldTimer appt={appt.data} onExpire={() => router.push(href(`/app/book/${d.id}/failed?appt=${b.appointmentId}&reason=hold_expired`))} />
      </div>
      <div className="space-y-2" role="radiogroup" aria-label={t('payment.title')}>
        {methods.map((m) => (
          <div key={m.id}>
            <PaymentMethodTile icon={paymentIcons[m.id]} title={m.title} sub={m.sub} selected={method === m.id} onClick={() => setMethod(m.id)}
              badges={m.id === 'card' ? <span className="hidden gap-1 sm:flex">{['VISA', 'MC', 'Meeza'].map((x) => <span key={x} className="rounded border border-border px-1.5 py-0.5 text-[10px] font-bold text-ink-500">{x}</span>)}</span> : undefined} />
            {method === 'card' && m.id === 'card' && (
              <div className="mt-2 grid grid-cols-2 gap-2 rounded-xl border border-border bg-surface p-3">
                <div className="col-span-2"><Input dir="ltr" icon={CreditCard} inputMode="numeric" label={t('payment.cardNumber')} placeholder="4242 4242 4242 4242" value={card} onChange={(e) => setCard(e.target.value.replace(/[^\d ]/g, '').slice(0, 19))} hint={t('payment.cardHint')} autoComplete="cc-number" /></div>
                <Input dir="ltr" label={t('payment.expiry')} placeholder="MM/YY" value={exp} onChange={(e) => setExp(e.target.value.slice(0, 5))} autoComplete="cc-exp" />
                <Input dir="ltr" label={t('payment.cvv')} placeholder="123" value={cvv} onChange={(e) => setCvv(e.target.value.replace(/\D/g, '').slice(0, 4))} autoComplete="cc-csc" />
              </div>
            )}
            {method === 'wallet' && m.id === 'wallet' && <div className="mt-2 rounded-xl border border-border bg-surface p-3"><Input dir="ltr" inputMode="tel" label={t('payment.walletNumber')} placeholder="010 1234 5678" value={wallet} onChange={(e) => setWallet(e.target.value)} /></div>}
          </div>
        ))}
      </div>
      <p className="flex items-center gap-1.5 text-xs text-ink-500"><ShieldCheck className="h-4 w-4 text-primary-600" aria-hidden />{t('payment.secure')}</p>
      <Button block size="lg" loading={pay.isPending} disabled={method === 'card' && card.replace(/\s/g, '').length < 12} onClick={() => pay.mutate()}>
        {pay.isPending ? t('payment.processing') : method === 'fawry' ? t('payment.getRef') : t('payment.payNow', { amount: f.money(amount, d?.currency) })}
      </Button>
    </section>
  );
}

/* ───────── 15a. Payment failed ───────── */
export function PaymentFailedScreen() {
  const { doctorId } = useParams<{ doctorId: string }>(); const sp = useSearchParams(); const t = useT(); const href = useHref(); const router = useRouter();
  const apptId = sp.get('appt')!; const reason = sp.get('reason');
  const appt = useQuery({ queryKey: ['appt', apptId], queryFn: () => api.getAppointment(apptId) });
  const [expired, setExpired] = useState(reason === 'hold_expired');
  useEffect(() => { if (expired) void api.releaseHold(apptId); }, [expired, apptId]);
  return (
    <div className="mx-auto max-w-md px-4 pt-10 text-center md:px-0">
      <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-danger-50 text-danger"><CreditCard className="h-10 w-10" aria-hidden /></div>
      <h1 className="mt-5 text-h1">{expired ? t('paymentFailed.expired') : t('paymentFailed.title')}</h1>
      {!expired && <p className="mt-2 text-ink-500">{reason === 'payment_declined' ? t('paymentFailed.declined') : t('paymentFailed.unknown')}</p>}
      {!expired && <div className="mt-4 flex justify-center"><HoldTimer appt={appt.data} onExpire={() => setExpired(true)} /></div>}
      <div className="mt-8 space-y-2">
        {expired ? <Button block size="lg" onClick={() => { useApp.getState().setBooking({ slotStart: undefined, appointmentId: undefined }); router.push(href(`/app/book/${doctorId}/slot`)); }}>{t('paymentFailed.pickAnother')}</Button> : (
          <>
            <Button block size="lg" onClick={() => router.push(href(`/app/book/${doctorId}/payment`))}>{t('paymentFailed.retry')}</Button>
            <Button block size="lg" variant="secondary" onClick={() => router.push(href(`/app/book/${doctorId}/payment`))}>{t('paymentFailed.other')}</Button>
          </>
        )}
        <a href="https://wa.me/200000000000" className="inline-flex min-h-[44px] items-center gap-1.5 text-sm font-semibold text-cyan-700"><MessageCircle className="h-4 w-4" aria-hidden />{t('common.contactSupport')}</a>
      </div>
    </div>
  );
}

/* ───────── 15b. Fawry pending ───────── */
export function FawryScreen() {
  const { doctorId } = useParams<{ doctorId: string }>(); const sp = useSearchParams(); const t = useT(); const f = useFmt(); const href = useHref(); const router = useRouter(); const qc = useQueryClient();
  const apptId = sp.get('appt')!;
  const appt = useQuery({ queryKey: ['appt', apptId], queryFn: () => api.getAppointment(apptId) });
  const paid = useMutation({ mutationFn: () => api.simulateFawryPaid(apptId), onSuccess: () => { qc.invalidateQueries({ queryKey: ['appointments'] }); track('payment_success', { method: 'fawry' }); toast(t('fawry.confirmed'), 'success'); router.push(href(`/app/book/${doctorId}/confirmed?appt=${apptId}`)); } });
  const p = appt.data?.payment;
  return (
    <div className="mx-auto max-w-md px-4 md:px-0">
      <TopBar back={href('/app/appointments')} title={t('fawry.title')} />
      {appt.isLoading ? <Skeleton className="mt-4 h-64 rounded-card" /> : !p ? <ErrorState onRetry={() => appt.refetch()} /> : (
        <div className="space-y-4 pt-2">
          <Badge tone="warning" dot>{t('fawry.waiting')}</Badge>
          <Card className="text-center">
            <p className="text-sm text-ink-500">{t('fawry.ref')}</p>
            <p dir="ltr" className="my-2 font-mono text-[34px] font-extrabold tracking-wider">{f.num(p.fawryRef ?? '')}</p>
            <Button variant="secondary" size="sm" icon={Copy} onClick={() => { void navigator.clipboard?.writeText(p.fawryRef ?? ''); toast(t('common.copied'), 'success'); }}>{t('common.copy')}</Button>
            <div className="mt-4 grid grid-cols-2 gap-3 border-t border-border pt-4 text-sm">
              <div><p className="text-ink-500">{t('fawry.amount')}</p><p className="text-h2 font-extrabold">{f.money(p.amount)}</p></div>
              <div><p className="text-ink-500">{t('fawry.expires')}</p><p className="font-bold">{p.fawryExpiresAt ? f.dateTime(p.fawryExpiresAt) : '—'}</p></div>
            </div>
          </Card>
          <Card>
            <h2 className="mb-3 font-extrabold">{t('fawry.how')}</h2>
            <ol className="space-y-3">{[1, 2, 3].map((n) => <li key={n} className="flex gap-3 text-sm"><span className="flex h-7 w-7 flex-none items-center justify-center rounded-full bg-primary-50 font-bold text-primary-700">{f.num(n)}</span>{t(`fawry.step${n}`)}</li>)}</ol>
          </Card>
          <Banner tone="info">{t('confirm.pendingFawry')}</Banner>
          <Button block variant="secondary" loading={paid.isPending} onClick={() => paid.mutate()}>{t('fawry.simulate')}</Button>
        </div>
      )}
    </div>
  );
}

/* ───────── 16. Confirmation ───────── */
export function ConfirmationScreen() {
  const sp = useSearchParams(); const t = useT(); const f = useFmt(); const href = useHref();
  const apptId = sp.get('appt')!;
  const appt = useQuery({ queryKey: ['appt', apptId, 'confirm'], queryFn: () => api.getAppointment(apptId) });
  const doc = useQuery({ queryKey: ['doctor', appt.data?.doctorId], queryFn: () => api.getDoctor(appt.data!.doctorId), enabled: !!appt.data });
  const member = useMemberName(appt.data?.forMemberId);
  const ics = useMemo(() => {
    if (!appt.data || !doc.data) return '#';
    const s = new Date(appt.data.start); const e = new Date(s.getTime() + 30 * 60e3); const fmt = (d: Date) => d.toISOString().replace(/[-:]/g, '').split('.')[0] + 'Z';
    return `data:text/calendar;charset=utf8,${encodeURIComponent(`BEGIN:VCALENDAR\nVERSION:2.0\nBEGIN:VEVENT\nDTSTART:${fmt(s)}\nDTEND:${fmt(e)}\nSUMMARY:Eyadti - ${doc.data.name.en}\nEND:VEVENT\nEND:VCALENDAR`)}`;
  }, [appt.data, doc.data]);
  if (appt.isLoading || doc.isLoading) return <div className="px-4 pt-10"><Skeleton className="mx-auto h-72 max-w-md rounded-card" /></div>;
  if (!appt.data || !doc.data) return <ErrorState onRetry={() => appt.refetch()} />;
  const a = appt.data; const d = doc.data;
  return (
    <div className="mx-auto max-w-md space-y-4 px-4 pt-8 md:px-0">
      <div className="text-center">
        <div className="relative mx-auto flex h-24 w-24 items-center justify-center">
          <span className="absolute inset-0 rounded-full bg-success/15" /><span className="absolute inset-3 rounded-full bg-success/25" />
          <CheckCircle2 className="relative h-12 w-12 text-success" aria-hidden />
        </div>
        <h1 className="mt-4 text-h1">{t('confirm.title')}</h1>
        <p className="text-sm text-ink-500">{t('confirm.body', { ref: f.num(a.id.slice(-6).toUpperCase()) })}</p>
      </div>
      <Card className="space-y-3">
        <div className="flex items-center gap-3"><Avatar gender={d.gender} name={f.loc(d.name)} size={52} /><div><p className="font-extrabold">{f.loc(d.name)}</p><p className="text-sm text-ink-500">{t(`specialty.${d.specialty}`)}</p></div></div>
        <Row label={t('booking.type')} value={t(`visitType.${a.type}`)} />
        <Row label={t('booking.when')} value={f.dateTime(a.start)} />
        {member && <Row label={t('booking.patient')} value={member} />}
        {a.payAtClinic ? <Row label={t('booking.total')} value={t('confirm.payAtClinic', { amount: f.money(a.fee, d?.currency) })} /> : <Row label={t('booking.total')} value={f.money(a.payment?.amount ?? a.fee, d?.currency)} />}
      </Card>
      {a.status === 'pending_payment' && <Banner tone="warning">{t('confirm.pendingFawry')}</Banner>}
      {a.type === 'physical' && d.clinic && (
        <Card><p className="text-sm text-ink-500">{t('confirm.address')}</p><p className="font-semibold">{f.loc(d.clinic.address)}</p>
          <a href={`https://maps.google.com/?q=${d.clinic.lat},${d.clinic.lng}`} target="_blank" rel="noreferrer" className="mt-2 inline-flex min-h-[44px] items-center gap-1.5 font-semibold text-cyan-700"><Navigation className="h-4 w-4" aria-hidden />{t('home.directions')}</a></Card>
      )}
      <Banner tone="info" icon={MessageCircle}>{t('confirm.reminders')}</Banner>
      {d.usesEyadtiErp && <p className="flex items-center justify-center gap-1.5 text-xs font-semibold text-primary-700"><Zap className="h-3.5 w-3.5" aria-hidden />{t('home.liveFromClinic')}</p>}
      <div className="space-y-2">
        {a.type === 'virtual' && <Link href={href(`/app/visit/${a.id}/prep`)} className="flex min-h-[52px] items-center justify-center rounded-button bg-gradient-brand font-bold text-white">{t('confirm.prepare')}</Link>}
        <a href={ics} download="eyadti-visit.ics" className="flex min-h-[48px] items-center justify-center gap-2 rounded-button border border-border bg-surface font-semibold text-cyan-700"><CalendarPlus className="h-5 w-5" aria-hidden />{t('confirm.addCalendar')}</a>
        <Link href={href('/app/appointments')} className="flex min-h-[48px] items-center justify-center font-semibold text-cyan-700">{t('confirm.viewAppointments')}</Link>
      </div>
    </div>
  );
}

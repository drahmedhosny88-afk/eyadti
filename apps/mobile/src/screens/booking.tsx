import { useEffect, useState, type ReactNode } from 'react';
import { Linking, Pressable, Share, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import * as Clipboard from 'expo-clipboard';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { CalendarPlus, CheckCircle2, Clock, Copy, CreditCard, Landmark, MapPin, MessageCircle, Navigation, Receipt, ShieldCheck, Smartphone, Stethoscope, Tag, Timer, Video, Wallet, Zap, type LucideIcon } from 'lucide-react-native';
import { ApiError, type Appointment, type Doctor, type PaymentMethod, type VisitType } from '@eyadti/types';
import { api } from '@eyadti/mocks';
import { feeBreakdown, requiresPrepayment, track, useApp, validPromo } from '@eyadti/core';
import { Avatar, Badge, Banner, Button, Card, ErrorState, H1, H2, Input, PaymentMethodTile, PriceRow, Skeleton, StepProgress, T, colors, toast } from '@eyadti/ui-mobile';
import { PolicyBlock, ProfileSwitcher, RequireAuth, Screen, SlotPicker, openMaps, useMemberName } from '@/components/domain';
import { useFmt, useNow, useT } from '@/lib/app';
import { CloudOff } from 'lucide-react-native';

type Step = 'type' | 'slot' | 'summary' | 'payment';
const stepOrder: Step[] = ['type', 'slot', 'summary', 'payment'];
export const paymentIcons: Record<PaymentMethod | 'saved', LucideIcon> = { card: CreditCard, meeza: CreditCard, wallet: Smartphone, instapay: Landmark, fawry: Receipt, saved: Wallet };
const go = (doctorId: string, step: string, params: Record<string, string> = {}) => router.push({ pathname: '/book/[doctorId]/[step]', params: { doctorId, step, ...params } });

function Row({ label, value }: { label: string; value: ReactNode }) {
  return <View className="flex-row items-center justify-between gap-3 border-t border-border pt-3"><T className="text-sm text-ink-500">{label}</T>{typeof value === 'string' ? <T w="semibold" className="flex-1 text-end text-sm">{value}</T> : value}</View>;
}
function Err({ onRetry }: { onRetry: () => void }) { const t = useT(); return <ErrorState icon={CloudOff} title={t('states.errorTitle')} body={t('states.errorBody')} retry={t('common.retry')} onRetry={onRetry} />; }

/** Booking flow (screens 12–15) */
export function BookingScreen() {
  const { doctorId, step: rawStep, type: qType } = useLocalSearchParams<{ doctorId: string; step: string; type?: VisitType }>();
  const step = (stepOrder.includes(rawStep as Step) ? rawStep : 'type') as Step;
  const t = useT(); const booking = useApp((s) => s.booking);
  const doc = useQuery({ queryKey: ['doctor', doctorId], queryFn: () => api.getDoctor(doctorId!) });
  useEffect(() => {
    if (booking.doctorId !== doctorId) { useApp.getState().resetBooking({ doctorId, type: qType }); track('booking_started', { doctorId }); }
    else if (qType && booking.type !== qType && step === 'type') useApp.getState().setBooking({ type: qType });
  }, [doctorId]); // eslint-disable-line react-hooks/exhaustive-deps
  const labels = [t('booking.type'), t('booking.when'), t('booking.summaryTitle'), t('payment.title')];
  const idx = stepOrder.indexOf(step);
  if (step === 'summary' || step === 'payment') {
    if (!useApp.getState().signedIn) return <RequireAuth>{null}</RequireAuth>;
  }
  const d = doc.data;
  return (
    <Screen back title={labels[idx]} footer={d ? <Footer d={d} step={step} /> : undefined}>
      <StepProgress total={4} current={idx} label={`${idx + 1}/4 · ${labels[idx]}`} />
      {doc.isLoading ? <View className="gap-4"><Skeleton className="h-10 w-1/2" /><Skeleton className="h-64 rounded-card" /></View>
        : !d ? <Err onRetry={() => doc.refetch()} />
        : step === 'type' ? <TypeStep d={d} /> : step === 'slot' ? <SlotStep d={d} /> : step === 'summary' ? <SummaryStep d={d} /> : <PaymentStep d={d} />}
    </Screen>
  );
}

/** Sticky CTA per step. Summary/payment manage their own mutations so they render inline buttons instead. */
function Footer({ d, step }: { d: Doctor; step: Step }) {
  const t = useT(); const b = useApp((s) => s.booking);
  if (step === 'type') return <Button block size="lg" title={t('common.continue')} disabled={!b.type} onPress={() => go(d.id, 'slot')} />;
  if (step === 'slot') return <Button block size="lg" title={t('common.continue')} disabled={!b.slotStart} onPress={() => go(d.id, 'summary')} />;
  return null;
}

/* ───────── 12. Attendance type ───────── */
function TypeStep({ d }: { d: Doctor }) {
  const t = useT(); const f = useFmt(); const b = useApp((s) => s.booking); const setBooking = useApp((s) => s.setBooking);
  return (
    <View className="gap-3" accessibilityRole="radiogroup">
      <H2>{t('booking.typeTitle')}</H2>
      {(['virtual', 'physical'] as const).map((type) => {
        const fee = d.fees[type]; const sel = b.type === type; const I = type === 'virtual' ? Video : Stethoscope;
        return (
          <Pressable key={type} accessibilityRole="radio" accessibilityState={{ checked: sel, disabled: fee == null }} disabled={fee == null} onPress={() => setBooking({ type, slotStart: undefined })}
            className={`rounded-card border-2 p-5 ${fee == null ? 'opacity-50' : ''} ${sel ? 'border-primary-600 bg-primary-50' : 'border-border bg-surface'}`}>
            <View className={`h-12 w-12 items-center justify-center rounded-xl ${sel ? 'bg-primary-600' : 'bg-bg-alt'}`}><I size={24} color={sel ? '#fff' : colors.primary[600]} /></View>
            <T w="extrabold" className="mt-3 text-h2">{t(`visitType.${type}`)}</T>
            <T className="text-sm text-ink-500">{fee == null ? t('booking.notOffered') : type === 'virtual' ? t('booking.virtualDesc') : t('booking.physicalDesc', { area: d.clinic ? t(`area.${d.clinic.area}`) : '' })}</T>
            {fee != null ? <View className="mt-3 flex-row items-center justify-between"><T w="extrabold" className="text-h2 text-primary-700">{f.money(fee, d?.currency)}</T><View className="flex-row items-center gap-1"><Clock size={15} color={colors.ink[500]} /><T className="text-sm text-ink-500">{t('doctor.duration', { n: f.num(30) })}</T></View></View> : null}
          </Pressable>
        );
      })}
    </View>
  );
}

/* ───────── 13. Date & time ───────── */
function SlotStep({ d }: { d: Doctor }) {
  const t = useT(); const b = useApp((s) => s.booking); const setBooking = useApp((s) => s.setBooking);
  const type = b.type ?? (d.fees.virtual != null ? 'virtual' : 'physical');
  useEffect(() => { if (!b.type) setBooking({ type }); }, [b.type, type, setBooking]);
  return (
    <View className="gap-3">
      <H2>{t('booking.slotTitle')}</H2>
      <Card><SlotPicker doctor={d} type={type} value={b.slotStart} onChange={(slotStart) => { setBooking({ slotStart }); track('slot_selected', { doctorId: d.id, slotStart }); }} /></Card>
    </View>
  );
}

/* ───────── 14. Booking summary ───────── */
function SummaryStep({ d }: { d: Doctor }) {
  const t = useT(); const f = useFmt(); const qc = useQueryClient();
  const b = useApp((s) => s.booking); const setBooking = useApp((s) => s.setBooking); const active = useApp((s) => s.activeProfile);
  const me = useQuery({ queryKey: ['me'], queryFn: api.getMe });
  const [promo, setPromo] = useState(b.promo ?? ''); const [promoErr, setPromoErr] = useState<string>();
  const type = b.type ?? 'virtual'; const br = feeBreakdown(d.fees[type] ?? 0, b.promo);
  const prepay = requiresPrepayment(type, d, me.data);
  useEffect(() => { track('booking_summary_viewed', { doctorId: d.id }); }, [d.id]);
  const hold = useMutation({
    mutationFn: () => api.holdSlot({ doctorId: d.id, type, start: b.slotStart!, forMemberId: active }),
    onSuccess: async (a) => {
      setBooking({ appointmentId: a.id, forMemberId: active });
      if (a.payAtClinic) { await api.confirmPayAtClinic(a.id); void qc.invalidateQueries({ queryKey: ['appointments'] }); track('booking_confirmed', { type, payAtClinic: true }); router.replace({ pathname: '/book/[doctorId]/[step]', params: { doctorId: d.id, step: 'confirmed', appt: a.id } }); }
      else go(d.id, 'payment');
    },
    onError: (e) => {
      if (e instanceof ApiError && e.code === 'slot_taken') { toast(t('booking.slotTaken'), 'error'); setBooking({ slotStart: undefined }); void qc.invalidateQueries({ queryKey: ['slots'] }); router.back(); }
    },
  });
  if (!b.slotStart) return <Banner tone="warning" body={t('booking.noSlots')} action={<Button size="sm" variant="ghost" title={t('booking.slotTitle')} onPress={() => go(d.id, 'slot')} />} />;
  return (
    <View className="gap-4">
      <Card className="gap-3">
        <View className="flex-row items-center justify-between gap-3"><T className="text-sm text-ink-500">{t('booking.patient')}</T><ProfileSwitcher /></View>
        <Row label={t('booking.doctor')} value={<View className="flex-row items-center gap-2"><Avatar gender={d.gender} name={f.loc(d.name)} size={28} /><T w="semibold" className="text-sm">{f.loc(d.name)}</T></View>} />
        <Row label={t('booking.type')} value={t(`visitType.${type}`)} />
        <Row label={t('booking.when')} value={f.dateTime(b.slotStart)} />
        {type === 'physical' && d.clinic ? <Row label={t('confirm.address')} value={f.loc(d.clinic.address)} /> : null}
      </Card>
      <Card>
        <PriceRow label={t('booking.consultation')} value={f.money(br.consultation, d?.currency)} />
        <PriceRow label={t('booking.serviceFee')} value={br.serviceFee === 0 ? t('common.free') : f.money(br.serviceFee, d?.currency)} />
        {br.discount > 0 ? <PriceRow label={t('booking.discount')} value={`−${f.money(br.discount, d?.currency)}`} success /> : null}
        <PriceRow strong label={t('booking.total')} value={f.money(br.total, d?.currency)} />
        <View className="mt-3 flex-row items-end gap-2">
          <View className="flex-1"><Input icon={Tag} label={t('booking.promo')} placeholder={t('booking.promoPh')} value={promo} onChangeText={(v) => { setPromo(v); setPromoErr(undefined); }} error={promoErr} hint={b.promo ? t('booking.promoApplied') : t('booking.promoHint')} autoCapitalize="characters" /></View>
        </View>
        <Button variant="secondary" size="sm" className="mt-2" title={t('booking.applyPromo')} onPress={() => { if (validPromo(promo)) { setBooking({ promo }); toast(t('booking.promoApplied'), 'success'); } else setPromoErr(t('booking.promoInvalid')); }} />
      </Card>
      {type === 'physical' ? (prepay
        ? <Banner tone="warning" title={t('booking.prepayRequired')} body={d.requiresPrepayment ? t('booking.prepayDoctor') : t('booking.prepayNoShow')} />
        : <Banner tone="success" icon={MapPin} title={t('booking.payAtClinic')} body={t('booking.payAtClinicBody')} />) : null}
      <PolicyBlock defaultOpen />
      <T className="text-xs text-ink-500">{t('booking.policyAgree')} {t('booking.noHiddenFees')}</T>
      {hold.isError && !(hold.error instanceof ApiError && hold.error.code === 'slot_taken') ? <Banner tone="danger" body={t('states.errorBody')} /> : null}
      <Button block size="lg" loading={hold.isPending} title={prepay ? t('booking.confirmPay') : t('booking.confirmBook')} onPress={() => hold.mutate()} />
    </View>
  );
}

/* ───────── Hold timer ───────── */
export function HoldTimer({ appt, onExpire }: { appt?: Appointment; onExpire?: () => void }) {
  const t = useT(); const f = useFmt(); const now = useNow(1000);
  const ms = appt?.holdExpiresAt ? new Date(appt.holdExpiresAt).getTime() - now : 0;
  useEffect(() => { if (appt?.holdExpiresAt && ms <= 0) onExpire?.(); }, [ms <= 0]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!appt?.holdExpiresAt) return null;
  const urgent = ms < 120e3;
  return <View className={`flex-row items-center gap-1.5 self-start rounded-full px-3 py-1.5 ${urgent ? 'bg-danger-50' : 'bg-warning-50'}`}><Timer size={15} color={urgent ? colors.danger[700] : colors.warning[700]} /><T w="bold" className={`text-sm ${urgent ? 'text-danger-700' : 'text-warning-700'}`}>{t('payment.holdTimer', { t: f.countdown(ms) })}</T></View>;
}

/* ───────── 15. Payment ───────── */
function PaymentStep({ d }: { d: Doctor }) {
  const t = useT(); const f = useFmt(); const qc = useQueryClient();
  const b = useApp((s) => s.booking);
  const appt = useQuery({ queryKey: ['appt', b.appointmentId], queryFn: () => api.getAppointment(b.appointmentId!), enabled: !!b.appointmentId });
  const [method, setMethod] = useState<PaymentMethod | 'saved'>('card');
  const [card, setCard] = useState(''); const [exp, setExp] = useState(''); const [cvv, setCvv] = useState(''); const [wallet, setWallet] = useState('');
  const amount = feeBreakdown(appt.data?.fee ?? d.fees[b.type ?? 'virtual'] ?? 0, b.promo).total;
  const toResult = (step: string, params: Record<string, string>) => router.replace({ pathname: '/book/[doctorId]/[step]', params: { doctorId: d.id, step, ...params } });
  const pay = useMutation({
    mutationFn: () => { track('payment_started', { method }); return api.pay(b.appointmentId!, method === 'saved' ? 'card' : method, { amount, cardNumber: method === 'card' ? card : method === 'saved' ? '4242' : undefined }); },
    onSuccess: (a) => {
      qc.setQueryData(['appt', a.id], a); void qc.invalidateQueries({ queryKey: ['appointments'] });
      if (a.payment?.method === 'fawry') return toResult('fawry', { appt: a.id });
      track('payment_success', { method }); track('booking_confirmed', { type: a.type });
      toResult('confirmed', { appt: a.id });
    },
    onError: (e) => { track('payment_failed', { method, code: e instanceof ApiError ? e.code : 'unknown' }); toResult('failed', { appt: b.appointmentId!, reason: e instanceof ApiError ? e.code : 'unknown' }); },
  });
  if (!b.appointmentId) return <Banner tone="warning" body={t('booking.noSlots')} />;
  const methods = ([
    { id: 'saved', title: '•••• 4242', sub: `${t('payment.saved')} · Visa` },
    { id: 'card', title: t('payment.card'), sub: t('payment.cardSub') },
    { id: 'wallet', title: t('payment.wallet'), sub: t('payment.walletSub') },
    { id: 'instapay', title: t('payment.instapay'), sub: t('payment.instapaySub') },
    { id: 'fawry', title: t('payment.fawry'), sub: t('payment.fawrySub') },
  ] as { id: PaymentMethod | 'saved'; title: string; sub: string }[]).filter((m) => (d.currency ?? 'EGP') === 'EGP' || m.id === 'saved' || m.id === 'card'); // wallets / InstaPay / Fawry are Egypt-only
  return (
    <View className="gap-4">
      <View className="flex-row flex-wrap items-center justify-between gap-2">
        <T className="text-sm text-ink-500">{t('payment.amount')}: <T w="extrabold" className="text-h2">{f.money(amount, d?.currency)}</T></T>
        <HoldTimer appt={appt.data} onExpire={() => toResult('failed', { appt: b.appointmentId!, reason: 'hold_expired' })} />
      </View>
      <View className="gap-2" accessibilityRole="radiogroup" accessibilityLabel={t('payment.title')}>
        {methods.map((m) => (
          <View key={m.id}>
            <PaymentMethodTile icon={paymentIcons[m.id]} title={m.title} sub={m.sub} selected={method === m.id} onPress={() => setMethod(m.id)} />
            {method === 'card' && m.id === 'card' ? (
              <View className="mt-2 gap-2 rounded-xl border border-border bg-surface p-3">
                <View style={{ direction: 'ltr' }}><Input icon={CreditCard} keyboardType="number-pad" label={t('payment.cardNumber')} placeholder="4242 4242 4242 4242" value={card} onChangeText={(v) => setCard(v.replace(/[^\d ]/g, '').slice(0, 19))} hint={t('payment.cardHint')} autoComplete="cc-number" /></View>
                <View className="flex-row gap-2" style={{ direction: 'ltr' }}>
                  <View className="flex-1"><Input label={t('payment.expiry')} placeholder="MM/YY" value={exp} onChangeText={(v) => setExp(v.slice(0, 5))} autoComplete="cc-exp" /></View>
                  <View className="flex-1"><Input label={t('payment.cvv')} placeholder="123" keyboardType="number-pad" secureTextEntry value={cvv} onChangeText={(v) => setCvv(v.replace(/\D/g, '').slice(0, 4))} autoComplete="cc-csc" /></View>
                </View>
              </View>
            ) : null}
            {method === 'wallet' && m.id === 'wallet' ? <View className="mt-2 rounded-xl border border-border bg-surface p-3" style={{ direction: 'ltr' }}><Input keyboardType="phone-pad" label={t('payment.walletNumber')} placeholder="010 1234 5678" value={wallet} onChangeText={setWallet} /></View> : null}
          </View>
        ))}
      </View>
      <View className="flex-row items-center gap-1.5"><ShieldCheck size={16} color={colors.primary[600]} /><T className="flex-1 text-xs text-ink-500">{t('payment.secure')}</T></View>
      <Button block size="lg" loading={pay.isPending} disabled={method === 'card' && card.replace(/\s/g, '').length < 12}
        title={pay.isPending ? t('payment.processing') : method === 'fawry' ? t('payment.getRef') : t('payment.payNow', { amount: f.money(amount, d?.currency) })} onPress={() => pay.mutate()} />
    </View>
  );
}

/* ───────── 15a. Payment failed ───────── */
export function PaymentFailedScreen() {
  const { doctorId, appt: apptId, reason } = useLocalSearchParams<{ doctorId: string; appt: string; reason?: string }>(); const t = useT();
  const appt = useQuery({ queryKey: ['appt', apptId], queryFn: () => api.getAppointment(apptId!) });
  const [expired, setExpired] = useState(reason === 'hold_expired');
  useEffect(() => { if (expired) void api.releaseHold(apptId!); }, [expired, apptId]);
  return (
    <Screen back="/appointments">
      <View className="items-center pt-8">
        <View className="h-20 w-20 items-center justify-center rounded-full bg-danger-50"><CreditCard size={40} color={colors.danger[600]} /></View>
        <H1 className="mt-5 text-center">{expired ? t('paymentFailed.expired') : t('paymentFailed.title')}</H1>
        {!expired ? <T className="mt-2 text-center text-ink-500">{reason === 'payment_declined' ? t('paymentFailed.declined') : t('paymentFailed.unknown')}</T> : null}
        {!expired ? <View className="mt-4"><HoldTimer appt={appt.data} onExpire={() => setExpired(true)} /></View> : null}
      </View>
      <View className="mt-6 gap-2">
        {expired ? <Button block size="lg" title={t('paymentFailed.pickAnother')} onPress={() => { useApp.getState().setBooking({ slotStart: undefined, appointmentId: undefined }); router.replace({ pathname: '/book/[doctorId]/[step]', params: { doctorId: doctorId!, step: 'slot' } }); }} /> : (
          <>
            <Button block size="lg" title={t('paymentFailed.retry')} onPress={() => router.replace({ pathname: '/book/[doctorId]/[step]', params: { doctorId: doctorId!, step: 'payment' } })} />
            <Button block size="lg" variant="secondary" title={t('paymentFailed.other')} onPress={() => router.replace({ pathname: '/book/[doctorId]/[step]', params: { doctorId: doctorId!, step: 'payment' } })} />
          </>
        )}
        <Button block variant="ghost" icon={MessageCircle} title={t('common.contactSupport')} onPress={() => Linking.openURL('https://wa.me/200000000000')} />
      </View>
    </Screen>
  );
}

/* ───────── 15b. Fawry pending ───────── */
export function FawryScreen() {
  const { doctorId, appt: apptId } = useLocalSearchParams<{ doctorId: string; appt: string }>(); const t = useT(); const f = useFmt(); const qc = useQueryClient();
  const appt = useQuery({ queryKey: ['appt', apptId], queryFn: () => api.getAppointment(apptId!) });
  const paid = useMutation({ mutationFn: () => api.simulateFawryPaid(apptId!), onSuccess: () => { void qc.invalidateQueries({ queryKey: ['appointments'] }); track('payment_success', { method: 'fawry' }); toast(t('fawry.confirmed'), 'success'); router.replace({ pathname: '/book/[doctorId]/[step]', params: { doctorId: doctorId!, step: 'confirmed', appt: apptId! } }); } });
  const p = appt.data?.payment;
  return (
    <Screen back="/appointments" title={t('fawry.title')}>
      {appt.isLoading ? <Skeleton className="h-64 rounded-card" /> : !p ? <Err onRetry={() => appt.refetch()} /> : (
        <>
          <Badge tone="warning" dot label={t('fawry.waiting')} />
          <Card className="items-center">
            <T className="text-sm text-ink-500">{t('fawry.ref')}</T>
            <T w="extrabold" selectable className="my-2 text-[32px] tracking-wider" style={{ writingDirection: 'ltr' }}>{f.num(p.fawryRef ?? '')}</T>
            <Button variant="secondary" size="sm" icon={Copy} title={t('common.copy')} onPress={() => { void Clipboard.setStringAsync(p.fawryRef ?? ''); toast(t('common.copied'), 'success'); }} />
            <View className="mt-4 flex-row self-stretch border-t border-border pt-4">
              <View className="flex-1"><T className="text-sm text-ink-500">{t('fawry.amount')}</T><T w="extrabold" className="text-h2">{f.money(p.amount)}</T></View>
              <View className="flex-1"><T className="text-sm text-ink-500">{t('fawry.expires')}</T><T w="bold">{p.fawryExpiresAt ? f.dateTime(p.fawryExpiresAt) : '—'}</T></View>
            </View>
          </Card>
          <Card>
            <T w="extrabold" className="mb-3">{t('fawry.how')}</T>
            <View className="gap-3">{[1, 2, 3].map((n) => <View key={n} className="flex-row items-center gap-3"><View className="h-7 w-7 items-center justify-center rounded-full bg-primary-50"><T w="bold" className="text-primary-700">{f.num(n)}</T></View><T className="flex-1 text-sm">{t(`fawry.step${n}`)}</T></View>)}</View>
          </Card>
          <Banner tone="info" body={t('confirm.pendingFawry')} />
          <Button block variant="secondary" loading={paid.isPending} title={t('fawry.simulate')} onPress={() => paid.mutate()} />
        </>
      )}
    </Screen>
  );
}

/* ───────── 16. Confirmation ───────── */
export function ConfirmationScreen() {
  const { appt: apptId } = useLocalSearchParams<{ appt: string }>(); const t = useT(); const f = useFmt();
  const appt = useQuery({ queryKey: ['appt', apptId, 'confirm'], queryFn: () => api.getAppointment(apptId!) });
  const doc = useQuery({ queryKey: ['doctor', appt.data?.doctorId], queryFn: () => api.getDoctor(appt.data!.doctorId), enabled: !!appt.data });
  const member = useMemberName(appt.data?.forMemberId);
  if (appt.isLoading || doc.isLoading) return <Screen><Skeleton className="mt-10 h-72 rounded-card" /></Screen>;
  if (!appt.data || !doc.data) return <Screen back="/"><Err onRetry={() => appt.refetch()} /></Screen>;
  const a = appt.data; const d = doc.data;
  const addToCalendar = () => {
    const s = new Date(a.start); const e = new Date(s.getTime() + 30 * 60e3); const fmt = (x: Date) => x.toISOString().replace(/[-:]/g, '').split('.')[0] + 'Z';
    const ics = `BEGIN:VCALENDAR\nVERSION:2.0\nBEGIN:VEVENT\nDTSTART:${fmt(s)}\nDTEND:${fmt(e)}\nSUMMARY:Eyadti - ${d.name.en}\nEND:VEVENT\nEND:VCALENDAR`;
    // Mock: native build would use expo-calendar; here we share the .ics text.
    void Share.share({ title: 'eyadti-visit.ics', message: ics });
  };
  return (
    <Screen footer={<View className="gap-2">
      {a.type === 'virtual' ? <Button block size="lg" title={t('confirm.prepare')} onPress={() => router.replace(`/visit/${a.id}/prep`)} /> : null}
      <Button block variant="secondary" icon={CalendarPlus} title={t('confirm.addCalendar')} onPress={addToCalendar} />
      <Button block variant="ghost" title={t('confirm.viewAppointments')} onPress={() => router.replace('/appointments')} />
    </View>}>
      <View className="items-center pt-8">
        <View className="h-24 w-24 items-center justify-center rounded-full bg-success-50"><View className="h-16 w-16 items-center justify-center rounded-full bg-success/20"><CheckCircle2 size={44} color={colors.success[600]} /></View></View>
        <H1 className="mt-4 text-center">{t('confirm.title')}</H1>
        <T className="text-center text-sm text-ink-500">{t('confirm.body', { ref: f.num(a.id.slice(-6).toUpperCase()) })}</T>
      </View>
      <Card className="gap-3">
        <View className="flex-row items-center gap-3"><Avatar gender={d.gender} name={f.loc(d.name)} size={52} /><View><T w="extrabold">{f.loc(d.name)}</T><T className="text-sm text-ink-500">{t(`specialty.${d.specialty}`)}</T></View></View>
        <Row label={t('booking.type')} value={t(`visitType.${a.type}`)} />
        <Row label={t('booking.when')} value={f.dateTime(a.start)} />
        {member ? <Row label={t('booking.patient')} value={member} /> : null}
        <Row label={t('booking.total')} value={a.payAtClinic ? t('confirm.payAtClinic', { amount: f.money(a.fee, d?.currency) }) : f.money(a.payment?.amount ?? a.fee, d?.currency)} />
      </Card>
      {a.status === 'pending_payment' ? <Banner tone="warning" body={t('confirm.pendingFawry')} /> : null}
      {a.type === 'physical' && d.clinic ? (
        <Card><T className="text-sm text-ink-500">{t('confirm.address')}</T><T w="semibold">{f.loc(d.clinic.address)}</T>
          <Button variant="ghost" icon={Navigation} title={t('home.directions')} onPress={() => openMaps(d.clinic!.lat, d.clinic!.lng)} /></Card>
      ) : null}
      <Banner tone="info" icon={MessageCircle} body={t('confirm.reminders')} />
      {d.usesEyadtiErp ? <View className="flex-row items-center justify-center gap-1.5"><Zap size={14} color={colors.primary[700]} /><T w="semibold" className="text-xs text-primary-700">{t('home.liveFromClinic')}</T></View> : null}
    </Screen>
  );
}

import { useEffect, useState, type ReactNode } from 'react';
import { ActivityIndicator, KeyboardAvoidingView, Linking, Platform, Pressable, ScrollView, TextInput, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as DocumentPicker from 'expo-document-picker';
import QRCode from 'react-native-qrcode-svg';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  AlertTriangle, Bell, CalendarDays, Camera, CameraOff, Check, CheckCircle2, Clock, FileUp, Headphones, MapPin, MessageSquare, Mic, MicOff, PhoneOff, RefreshCcw, Send, SignalHigh, SignalLow,
  SwitchCamera, Users, Video, Wallet, Wifi, X, XCircle, type LucideIcon,
} from 'lucide-react-native';
import type { Appointment } from '@eyadti/types';
import { api, doctorById, scenario, setScenario } from '@eyadti/mocks';
import { canJoin, cancelOutcome, canRescheduleFree, track } from '@eyadti/core';
import { Avatar, Badge, Banner, BottomSheet, Button, Checkbox, DirIcon, EmptyState, Gradient, H1, H2, Input, Modal, PaymentMethodTile, Skeleton, T, colors, toast } from '@eyadti/ui-mobile';
import { AppointmentCard, FileUploadTile, ListSkeleton, NotRecorded, QueryView, RequireAuth, Screen, SlotPicker, TopBar, openMaps } from '@/components/domain';
import { useFmt, useNow, useT } from '@/lib/app';

const upcomingStatuses = ['held', 'pending_payment', 'confirmed', 'checked_in', 'in_progress'];
type Action = { label: string; onPress: () => void; primary?: boolean; icon?: LucideIcon };

export function apptActions(a: Appointment, t: (k: string) => string): Action[] {
  const now = new Date(); const list: Action[] = [];
  const upcoming = ['confirmed', 'held', 'pending_payment', 'checked_in'].includes(a.status) && new Date(a.start).getTime() > now.getTime() - 3600e3;
  const push = (p: string) => () => router.push(p as never);
  if (upcoming) {
    if (a.status === 'pending_payment') list.push({ label: t('appts.pay'), onPress: () => router.push({ pathname: '/book/[doctorId]/[step]', params: { doctorId: a.doctorId, step: 'fawry', appt: a.id } }), primary: true });
    if (a.type === 'virtual' && a.status === 'confirmed') { const j = canJoin(a, now); list.push({ label: j ? t('appts.join') : t('appts.prep'), onPress: push(j ? `/visit/${a.id}/waiting` : `/visit/${a.id}/prep`), primary: true, icon: j ? Video : undefined }); }
    if (a.type === 'physical' && (a.status === 'confirmed' || a.status === 'checked_in')) { const c = doctorById(a.doctorId)?.clinic; list.push({ label: t('appts.checkIn'), onPress: push(`/visit/${a.id}/checkin`), primary: true }, { label: t('appts.directions'), onPress: () => openMaps(c?.lat, c?.lng), icon: MapPin }); }
    list.push({ label: t('appts.reschedule'), onPress: push(`/appointment/${a.id}?action=reschedule`) }, { label: t('appts.cancel'), onPress: push(`/appointment/${a.id}?action=cancel`) });
  } else if (a.status === 'completed') {
    list.push({ label: t('appts.summary'), onPress: push(`/visit/${a.id}/summary`), primary: true }, { label: t('appts.rate'), onPress: push(`/visit/${a.id}/review`) }, { label: t('appts.rebook'), onPress: push(`/doctor/${a.doctorId}`) });
  } else list.push({ label: t('appts.rebook'), onPress: push(`/doctor/${a.doctorId}`) });
  return list;
}
export function ActionButtons({ items }: { items: Action[] }) {
  return <>{items.map((x) => <Button key={x.label} size="sm" variant={x.primary ? 'primary' : 'secondary'} icon={x.icon} title={x.label} onPress={x.onPress} />)}</>;
}

/* ───────── 17. Appointments tab ───────── */
export function AppointmentsScreen() {
  const t = useT(); const [tab, setTab] = useState<'upcoming' | 'past'>('upcoming');
  const q = useQuery({ queryKey: ['appointments'], queryFn: api.listAppointments });
  return (
    <RequireAuth>
      <Screen title={t('appts.title')} onRefresh={() => q.refetch()}>
        <View accessibilityRole="tablist" className="flex-row rounded-xl bg-bg-alt p-1">
          {(['upcoming', 'past'] as const).map((k) => <Pressable key={k} accessibilityRole="tab" accessibilityState={{ selected: tab === k }} onPress={() => setTab(k)} className={`min-h-[44px] flex-1 items-center justify-center rounded-lg ${tab === k ? 'bg-surface' : ''}`}><T w="bold" className={`text-sm ${tab === k ? '' : 'text-ink-500'}`}>{t(`appts.${k}`)}</T></Pressable>)}
        </View>
        <QueryView q={q} skeleton={<ListSkeleton rows={3} />}>
          {(list) => {
            const now = Date.now(); const isUp = (a: Appointment) => upcomingStatuses.includes(a.status) && new Date(a.start).getTime() > now - 3600e3;
            const items = list.filter((a) => (tab === 'upcoming' ? isUp(a) : !isUp(a))); if (tab === 'past') items.reverse();
            if (!items.length) return <EmptyState icon={CalendarDays} title={t(tab === 'upcoming' ? 'appts.emptyUpcoming' : 'appts.emptyPast')} body={t(tab === 'upcoming' ? 'appts.emptyUpcomingBody' : 'appts.emptyPastBody')} action={<Button title={t('home.findDoctor')} onPress={() => router.push('/doctors')} />} />;
            return <View className="gap-3">{items.map((a) => <Pressable key={a.id} onPress={() => router.push(`/appointment/${a.id}`)}><AppointmentCard a={a} actions={<ActionButtons items={apptActions(a, t)} />} /></Pressable>)}</View>;
          }}
        </QueryView>
      </Screen>
    </RequireAuth>
  );
}

/* ───────── Appointment detail: cancel (refund preview) / reschedule ───────── */
export function AppointmentDetailScreen() {
  const { id, action } = useLocalSearchParams<{ id: string; action?: string }>(); const t = useT(); const f = useFmt(); const qc = useQueryClient();
  const q = useQuery({ queryKey: ['appt', id], queryFn: () => api.getAppointment(id!) });
  const [refundTo, setRefundTo] = useState<'original' | 'wallet'>('original'); const [newSlot, setNewSlot] = useState<string>();
  const close = () => router.setParams({ action: '' });
  const cancel = useMutation({ mutationFn: () => api.cancelAppointment(id!, refundTo), onSuccess: (r) => { void qc.invalidateQueries({ queryKey: ['appointments'] }); void qc.invalidateQueries({ queryKey: ['appt', id] }); toast(r.refund > 0 ? t('cancel.refundOnWay', { amount: f.money(r.refund, doctorById(q.data?.doctorId ?? '')?.currency) }) : t('cancel.done'), 'success'); router.replace('/appointments'); } });
  const resched = useMutation({ mutationFn: () => api.reschedule(id!, newSlot!), onSuccess: () => { void qc.invalidateQueries({ queryKey: ['appointments'] }); void qc.invalidateQueries({ queryKey: ['appt', id] }); toast(t('reschedule.done'), 'success'); close(); } });
  return (
    <RequireAuth>
      <Screen back title={t('appts.title')}>
        <QueryView q={q} skeleton={<Skeleton className="h-48 rounded-card" />}>
          {(a) => {
            const d = doctorById(a.doctorId)!; const o = cancelOutcome(a); const freeResched = canRescheduleFree(a);
            return (
              <View className="gap-4">
                <AppointmentCard a={a} actions={<ActionButtons items={apptActions(a, t)} />} />
                <Modal open={action === 'cancel'} onClose={close} title={t('cancel.title')} closeLabel={t('a11y.close')}
                  footer={<View className="flex-row gap-2"><View className="flex-1"><Button block variant="secondary" title={t('cancel.keep')} onPress={close} /></View><View className="flex-1"><Button block variant="danger" title={t('cancel.confirm')} loading={cancel.isPending} onPress={() => cancel.mutate()} /></View></View>}>
                  <View className="gap-3">
                    {o.kind === 'full_refund' ? <Banner tone="success" title={t('cancel.refundFull', { amount: f.money(o.refund, d?.currency) })} body={t('policy.timing')} /> : null}
                    {o.kind === 'no_refund_free_reschedule' ? <Banner tone="warning" title={t('cancel.refundNone')} body={t('cancel.freeResched')} action={<Button size="sm" variant="ghost" title={t('appts.reschedule')} onPress={() => router.setParams({ action: 'reschedule' })} />} /> : null}
                    {o.kind === 'no_refund' ? <Banner tone="danger" title={t('cancel.refundNone')} /> : null}
                    {o.kind === 'nothing_paid' ? <Banner tone="info" body={t('cancel.noPayment')} /> : null}
                    {o.kind === 'full_refund' ? (
                      <View className="gap-2" accessibilityRole="radiogroup"><T w="bold" className="text-sm">{t('cancel.refundTo')}</T>
                        <PaymentMethodTile icon={RefreshCcw} title={t('cancel.original')} sub={t('cancel.originalSub')} selected={refundTo === 'original'} onPress={() => setRefundTo('original')} />
                        <PaymentMethodTile icon={Wallet} title={t('cancel.wallet')} sub={t('cancel.walletSub')} selected={refundTo === 'wallet'} onPress={() => setRefundTo('wallet')} />
                      </View>
                    ) : null}
                  </View>
                </Modal>
                <BottomSheet open={action === 'reschedule'} onClose={close} title={t('reschedule.title')} closeLabel={t('a11y.close')}>
                  {freeResched ? <ScrollView style={{ maxHeight: 480 }} contentContainerStyle={{ gap: 12 }}><Banner tone="success" body={t('reschedule.free')} /><SlotPicker doctor={d} type={a.type} value={newSlot} onChange={setNewSlot} /></ScrollView> : <Banner tone="warning" body={t('reschedule.notAllowed')} />}
                  <Button block title={t('common.confirm')} disabled={!newSlot || !freeResched} loading={resched.isPending} onPress={() => resched.mutate()} />
                </BottomSheet>
              </View>
            );
          }}
        </QueryView>
      </Screen>
    </RequireAuth>
  );
}

/* ───────── 18. Notifications ───────── */
export function NotificationsScreen() {
  const t = useT(); const f = useFmt(); const qc = useQueryClient();
  const q = useQuery({ queryKey: ['notifications'], queryFn: api.listNotifications });
  const appts = useQuery({ queryKey: ['appointments'], queryFn: api.listAppointments });
  const read = useMutation({ mutationFn: api.markNotificationsRead, onSuccess: () => qc.invalidateQueries({ queryKey: ['notifications'] }) });
  const text = (n: { kind: string; appointmentId?: string }) => { const a = appts.data?.find((x) => x.id === n.appointmentId); const d = a ? doctorById(a.doctorId) : undefined; return t(`notif.${n.kind}`, { doctor: d ? f.loc(d.name) : '', time: a ? f.time(a.start) : '' }); };
  const open = (n: { kind: string; appointmentId?: string }) => {
    track('reminder_opened', { kind: n.kind }); const a = appts.data?.find((x) => x.id === n.appointmentId);
    if (!n.appointmentId) return router.push('/');
    if (n.kind === 'rx') return router.push(`/visit/${n.appointmentId}/summary`);
    if (n.kind === 'payment' && a) return router.push({ pathname: '/book/[doctorId]/[step]', params: { doctorId: a.doctorId, step: 'fawry', appt: a.id } });
    router.push(`/appointment/${n.appointmentId}`);
  };
  const preview = appts.data?.find((a) => a.status === 'confirmed'); const pd = preview ? doctorById(preview.doctorId) : undefined;
  return (
    <Screen back title={t('notif.title')} end={<Button variant="ghost" size="sm" title={t('notif.markRead')} onPress={() => read.mutate()} />}>
      <QueryView q={q} empty={(l) => (l.length ? null : <EmptyState icon={Bell} title={t('notif.empty')} />)}>
        {(list) => <View className="gap-2">{list.map((n) => (
          <Pressable key={n.id} onPress={() => open(n)} accessibilityRole="button" className={`flex-row gap-3 rounded-card border p-4 ${n.read ? 'border-border bg-surface' : 'border-primary-100 bg-primary-50'}`}>
            <View className="h-10 w-10 items-center justify-center rounded-full bg-surface"><Bell size={20} color={colors.primary[600]} /></View>
            <View className="flex-1"><T w="semibold" className="text-sm">{text(n)}</T><T className="text-xs text-ink-500">{f.dateTime(n.createdAt)}</T></View>
            {!n.read ? <View accessibilityLabel="unread" className="mt-1 h-2.5 w-2.5 rounded-full bg-primary-600" /> : null}
          </Pressable>
        ))}</View>}
      </QueryView>
      {preview && pd ? (
        <View className="mt-4 gap-3">
          <H2>{t('notif.previewTitle')}</H2>
          {(['reminder_24h', 'reminder_1h'] as const).map((k) => (
            <View key={k} className="gap-2">
              <T w="bold" className="text-xs text-ink-500">{t('notif.push')} · {k === 'reminder_24h' ? '24h' : '1h'}</T>
              <View className="rounded-2xl bg-ink-900 p-3">
                <View className="flex-row items-center gap-2"><Gradient style={{ width: 20, height: 20, borderRadius: 6, alignItems: 'center', justifyContent: 'center' }}><T w="bold" className="text-[10px] text-white">ع</T></Gradient><T className="text-xs text-white/70">{t('brand.name')} · now</T></View>
                <T w="semibold" className="mt-1 text-sm text-white">{t(`notif.${k}`, { doctor: f.loc(pd.name), time: f.time(preview.start) })}</T>
              </View>
              <T w="bold" className="text-xs text-ink-500">{t('notif.sms')}</T>
              <View className="max-w-[85%] rounded-2xl rounded-ss-sm bg-[#DCF8C6] p-3"><T className="text-sm text-[#0F172A]">{t(`notif.${k}`, { doctor: f.loc(pd.name), time: f.time(preview.start) })}</T></View>
            </View>
          ))}
        </View>
      ) : null}
    </Screen>
  );
}

/* ───────── Device test ───────── */
type TestState = 'idle' | 'testing' | 'pass' | 'fail';
export function DeviceTest({ onResult }: { onResult?: (ok: boolean) => void }) {
  const t = useT();
  const [s, setS] = useState<Record<'camera' | 'mic' | 'network', TestState>>({ camera: 'idle', mic: 'idle', network: 'idle' });
  const [forceFail, setForceFail] = useState(false);
  const run = async () => {
    for (const k of ['camera', 'mic', 'network'] as const) { setS((x) => ({ ...x, [k]: 'testing' })); await new Promise((r) => setTimeout(r, 600)); setS((x) => ({ ...x, [k]: forceFail && k === 'network' ? 'fail' : 'pass' })); }
    if (forceFail) { track('device_test_failed'); onResult?.(false); } else onResult?.(true);
  };
  const items = [{ k: 'camera' as const, l: t('prep.camera_t'), I: Camera }, { k: 'mic' as const, l: t('prep.mic'), I: Mic }, { k: 'network' as const, l: t('prep.network'), I: Wifi }];
  return (
    <View className="gap-3">
      {items.map(({ k, l, I }) => (
        <View key={k} className="min-h-[52px] flex-row items-center gap-3 rounded-xl border border-border bg-surface px-3">
          <I size={20} color={colors.ink[500]} /><T w="semibold" className="flex-1">{l}{k === 'network' && s.network === 'pass' ? <T className="text-xs text-ink-500">  18 Mbps</T> : null}</T>
          {s[k] === 'testing' ? <View className="flex-row items-center gap-1"><ActivityIndicator size="small" color={colors.ink[500]} /><T className="text-sm text-ink-500">{t('prep.testing')}</T></View>
            : s[k] === 'pass' ? <Badge tone="success" icon={Check} label={t('prep.pass')} /> : s[k] === 'fail' ? <Badge tone="danger" icon={XCircle} label={t('prep.fail')} /> : null}
        </View>
      ))}
      {Object.values(s).includes('fail') ? <Banner tone="danger" body={t('prep.failHelp')} /> : null}
      <Button variant="secondary" icon={RefreshCcw} title={Object.values(s).every((x) => x === 'idle') ? t('prep.runTest') : t('prep.testAgain')} onPress={run} />
      <Checkbox checked={forceFail} onChange={setForceFail} label={t('prep.simulateFail')} />
    </View>
  );
}

function StepNo({ n, done }: { n: number; done?: boolean }) {
  const f = useFmt();
  return <View className={`h-7 w-7 items-center justify-center rounded-full ${done ? 'bg-success' : 'bg-primary-50'}`}>{done ? <Check size={16} color="#fff" /> : <T w="bold" className="text-sm text-primary-700">{f.num(n)}</T>}</View>;
}

/* ───────── 19. Pre-session prep ───────── */
export function PrepScreen() {
  const { id } = useLocalSearchParams<{ id: string }>(); const t = useT();
  const [up, setUp] = useState<'idle' | 'uploading' | 'done' | 'error'>('idle'); const [fileName, setFileName] = useState<string>(); const [upErr, setUpErr] = useState<string>();
  const [reason, setReason] = useState(''); const [sym, setSym] = useState(''); const [deviceOk, setDeviceOk] = useState<boolean>();
  const upload = async (name: string, sizeKb: number) => {
    setUp('uploading'); setUpErr(undefined);
    try { const r = await api.uploadFile({ name, kind: 'lab', sizeKb }); setFileName(r.name); setUp('done'); } catch { setUp('error'); setUpErr(t('prep.uploadFailed')); }
  };
  const pickFile = async () => { const r = await DocumentPicker.getDocumentAsync({ type: ['image/*', 'application/pdf'] }); if (!r.canceled && r.assets[0]) void upload(r.assets[0].name, Math.round((r.assets[0].size ?? 800e3) / 1024)); };
  // Mock camera: native build uses expo-image-picker; a denied permission is shown with recovery copy.
  const pickCamera = () => void upload('photo.jpg', 800);
  return (
    <RequireAuth>
      <Screen back title={t('prep.title')} footer={<Button block size="lg" title={t('prep.complete')} onPress={() => { track('prep_completed', { uploaded: up === 'done', deviceOk }); router.push(`/visit/${id}/waiting`); }} />}>
        <NotRecorded />
        <View className="gap-2"><View className="flex-row items-center gap-2"><StepNo n={1} done={up === 'done'} /><H2>{t('prep.uploads')}</H2></View>
          <FileUploadTile state={up} fileName={fileName} error={upErr} onCamera={pickCamera} onFile={pickFile} /></View>
        <View className="gap-3"><View className="flex-row items-center gap-2"><StepNo n={2} done={!!reason} /><H2>{t('prep.questionnaire')}</H2></View>
          <Input label={t('prep.reason')} placeholder={t('prep.reasonPh')} value={reason} onChangeText={setReason} multiline className="min-h-[88px]" />
          <Input label={t('prep.symptoms')} placeholder={t('prep.symptomsPh')} value={sym} onChangeText={setSym} multiline className="min-h-[88px]" /></View>
        <View className="gap-2"><View className="flex-row items-center gap-2"><StepNo n={3} done={deviceOk === true} /><H2>{t('prep.deviceTest')}</H2></View><DeviceTest onResult={setDeviceOk} /></View>
      </Screen>
    </RequireAuth>
  );
}

/* ───────── 20. Clinic check-in ───────── */
export function CheckinScreen() {
  const { id } = useLocalSearchParams<{ id: string }>(); const t = useT(); const f = useFmt(); const qc = useQueryClient();
  const q = useQuery({ queryKey: ['appt', id], queryFn: () => api.getAppointment(id!) });
  const m = useMutation({ mutationFn: () => api.checkIn(id!), onSuccess: (a) => { qc.setQueryData(['appt', id], a); void qc.invalidateQueries({ queryKey: ['appointments'] }); } });
  const [pos, setPos] = useState(3);
  useEffect(() => { if (q.data?.status !== 'checked_in') return; const iv = setInterval(() => setPos((p) => Math.max(0, p - 1)), 8000); return () => clearInterval(iv); }, [q.data?.status]);
  return (
    <RequireAuth>
      <Screen back title={t('checkin.title')}>
        <QueryView q={q} skeleton={<Skeleton className="h-72 rounded-card" />}>
          {(a) => { const d = doctorById(a.doctorId)!; const checked = a.status === 'checked_in'; return (
            <View className="items-stretch gap-4">
              <View className="items-center rounded-card border border-border bg-surface p-4"><T w="extrabold">{f.loc(d.name)}</T><T className="text-center text-sm text-ink-500">{d.clinic ? f.loc(d.clinic.address) : ''} · {f.dateTime(a.start)}</T></View>
              {!checked ? <Button block size="lg" icon={CheckCircle2} loading={m.isPending} title={t('checkin.arrived')} onPress={() => m.mutate()} /> : (
                <>
                  <View className="items-center"><Badge tone="success" icon={Check} label={t('checkin.checkedIn')} /></View>
                  <View className="items-center rounded-card border border-border bg-surface p-4"><T w="semibold" className="mb-3 text-sm text-ink-500">{t('checkin.showQr')}</T>
                    <View className="rounded-xl bg-white p-3"><QRCode value={`eyadti:checkin:${a.id}`} size={180} color="#0F172A" /></View><T className="mt-2 text-sm" style={{ writingDirection: 'ltr' }}>{a.id.toUpperCase()}</T></View>
                  <View className="items-center rounded-card border border-border bg-surface p-4"><T className="text-sm text-ink-500">{t('checkin.queue')}</T><T w="extrabold" accessibilityLiveRegion="polite" className="my-1 text-display text-primary-700">{f.num(pos + 1)}</T>
                    <T className="text-sm">{t('checkin.ahead', { n: f.num(pos) })} · {t('checkin.estimated', { m: f.num(pos * 10) })}</T></View>
                </>
              )}
              <T className="text-center text-xs text-ink-400">{t('common.mocked')}</T>
            </View>
          ); }}
        </QueryView>
      </Screen>
    </RequireAuth>
  );
}

/* ───────── Camera preview (mock — native build uses expo-camera) ───────── */
function SelfPreview({ off, style }: { off?: boolean; style: object }) {
  return <View style={[{ overflow: 'hidden', backgroundColor: '#1E293B', alignItems: 'center', justifyContent: 'center' }, style]}>{off ? <CameraOff size={22} color="#94A3B8" /> : <Avatar name="سارة محمود" size={52} />}</View>;
}

/* ───────── 21. Virtual waiting room ───────── */
export function WaitingRoomScreen() {
  const { id } = useLocalSearchParams<{ id: string }>(); const t = useT(); const f = useFmt(); const now = useNow(1000); const insets = useSafeAreaInsets();
  const q = useQuery({ queryKey: ['appt', id], queryFn: () => api.getAppointment(id!) });
  const [start] = useState(() => Date.now()); const elapsed = now - start;
  const late = scenario.doctorLate && elapsed > 3000;
  useEffect(() => { if (scenario.doctorNoShow && elapsed > 4000) { track('doctor_no_show', { id }); router.replace(`/visit/${id}/no-show`); } }, [elapsed > 4000]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (!scenario.doctorLate && !scenario.doctorNoShow && elapsed > 7000) { track('session_joined', { id }); router.replace(`/visit/${id}/call`); } }, [elapsed > 7000]); // eslint-disable-line react-hooks/exhaustive-deps
  const d = q.data ? doctorById(q.data.doctorId) : undefined;
  return (
    <RequireAuth>
      <View style={{ flex: 1, paddingTop: insets.top, backgroundColor: '#042F2E', overflow: 'hidden' }}>
        <Gradient kind="hero" style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }} />
        <View className="flex-row items-center justify-between pe-4"><TopBar back="/appointments" light /><NotRecorded dark /></View>
        <ScrollView contentContainerStyle={{ padding: 16, gap: 20, paddingBottom: insets.bottom + 24 }}>
          <SelfPreview style={{ aspectRatio: 4 / 3, borderRadius: 24, borderWidth: 1, borderColor: 'rgba(255,255,255,.1)' }} />
          {d ? <View className="flex-row items-center justify-center gap-3"><Avatar gender={d.gender} name={f.loc(d.name)} size={44} /><View><T w="bold" className="text-white">{f.loc(d.name)}</T><T className="text-sm text-white/70">{t(`specialty.${d.specialty}`)}</T></View></View> : null}
          {!late ? (
            <View accessibilityLiveRegion="polite" className="items-center rounded-2xl border border-white/15 bg-white/10 p-5">
              <ActivityIndicator color="#5EEAD4" size="large" />
              <H1 className="mt-3 text-center text-h2 text-white">{t('waiting.joinShortly')}</H1>
              <T className="mt-1 text-center text-sm text-white/75">{t('waiting.position')} · {t('waiting.estWait', { m: f.num(2) })}</T>
            </View>
          ) : (
            <View className="gap-3 rounded-2xl border border-white/15 bg-white/10 p-5">
              <View className="flex-row items-center gap-2"><AlertTriangle size={20} color="#FCD34D" /><T w="extrabold" className="flex-1 text-h2 text-white">{t('waiting.lateTitle')}</T></View>
              <T className="text-sm text-white/80">{t('waiting.lateBody')}</T>
              <Button block variant="white" title={t('waiting.keepWaiting')} onPress={() => setScenario('doctorLate', false)} />
              <Button block variant="outlineLight" title={t('waiting.rescheduleFree')} onPress={() => router.push(`/appointment/${id}?action=reschedule`)} />
              <Button block variant="outlineLight" title={t('waiting.refund')} onPress={() => router.push(`/visit/${id}/no-show`)} />
            </View>
          )}
          <View className="flex-row justify-center gap-2">
            <Pressable onPress={() => router.push(`/visit/${id}/prep`)} className="min-h-[44px] flex-row items-center gap-1.5 px-4"><RefreshCcw size={16} color="#fff" /><T w="semibold" className="text-sm text-white/90">{t('waiting.testAgain')}</T></Pressable>
            <Pressable onPress={() => router.replace(`/visit/${id}/call`)} className="min-h-[44px] justify-center px-4"><T w="semibold" className="text-sm text-primary-300">{t('waiting.enter')}</T></Pressable>
          </View>
        </ScrollView>
      </View>
    </RequireAuth>
  );
}

/* ───────── 22–23. Video room + connection fallback ───────── */
type ConnState = 'good' | 'poor' | 'reconnecting' | 'failed';
export function VideoRoomScreen() {
  const { id } = useLocalSearchParams<{ id: string }>(); const t = useT(); const f = useFmt(); const now = useNow(1000); const insets = useSafeAreaInsets();
  const q = useQuery({ queryKey: ['appt', id], queryFn: () => api.getAppointment(id!) });
  const [start] = useState(() => Date.now());
  const [muted, setMuted] = useState(false); const [camOff, setCamOff] = useState(false); const [front, setFront] = useState(true);
  const [chat, setChat] = useState(false); const [audioOnly, setAudioOnly] = useState(false); const [confirmEnd, setConfirmEnd] = useState(false);
  const [conn, setConn] = useState<ConnState>('good');
  const [msgs, setMsgs] = useState<{ me: boolean; text: string }[]>([]); const [draft, setDraft] = useState('');
  useEffect(() => { setMsgs([{ me: false, text: t('call.doctorMsg') }]); }, [t]);
  useEffect(() => { if (scenario.poorConnection) { const tm = setTimeout(() => setConn('poor'), 2500); return () => clearTimeout(tm); } }, []);
  const d = q.data ? doctorById(q.data.doctorId) : undefined;
  const end = useMutation({ mutationFn: () => api.completeSession(id!), onSuccess: () => { track('session_completed', { id }); router.replace(`/visit/${id}/summary`); } });
  const fallback = (kind: 'audio' | 'chat') => { track('session_fallback_used', { kind }); if (kind === 'audio') setAudioOnly(true); else setChat(true); setConn('good'); };
  const reconnect = () => { setConn('reconnecting'); setTimeout(() => setConn(Math.random() > 0.5 ? 'good' : 'failed'), 2200); };
  const share = async () => { const r = await DocumentPicker.getDocumentAsync({}); if (!r.canceled && r.assets[0]) { setMsgs((m) => [...m, { me: true, text: `📎 ${r.assets[0]!.name}` }]); toast(t('call.fileShared'), 'success'); setChat(true); } };
  const Ctl = ({ on, onPress, label, children, danger }: { on?: boolean; onPress: () => void; label: string; children: ReactNode; danger?: boolean }) => (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ selected: !!on }} className={`h-12 w-12 items-center justify-center rounded-full ${danger ? 'bg-danger' : on ? 'bg-white' : 'bg-white/15'}`}>{children}</Pressable>
  );
  const ic = (on?: boolean) => (on ? colors.ink[900] : '#fff');
  return (
    <View className="flex-1 bg-[#06141B]">
      <Gradient kind="hero" style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, alignItems: 'center', justifyContent: 'center' }}>
        {audioOnly ? <View className="items-center gap-3"><Avatar gender={d?.gender} name={d ? f.loc(d.name) : '?'} size={120} /><Badge tone="dark" icon={Headphones} label={t('fallback.audioMode')} /></View>
          : <View className="items-center gap-3"><Avatar gender={d?.gender} name={d ? f.loc(d.name) : '?'} size={140} /><T w="extrabold" className="text-h2 text-white">{d ? f.loc(d.name) : ''}</T></View>}
      </Gradient>
      <View className="absolute inset-x-0 top-0 flex-row items-center justify-between gap-2 bg-black/30 px-4 pb-3" style={{ paddingTop: insets.top + 8 }}>
        <View className="flex-row items-center gap-2">
          <View className="rounded-full bg-black/40 px-3 py-1"><T accessibilityLabel="timer" className="text-sm text-white" style={{ writingDirection: 'ltr' }}>{f.countdown(now - start)}</T></View>
          <View className={`flex-row items-center gap-1 rounded-full px-2.5 py-1 ${conn === 'good' ? 'bg-success/80' : 'bg-warning'}`}>{conn === 'good' ? <SignalHigh size={14} color="#fff" /> : <SignalLow size={14} color="#fff" />}<T w="semibold" className="text-xs text-white">{t('call.quality')}: {conn === 'good' ? t('call.good') : t('call.poor')}</T></View>
        </View>
        <NotRecorded dark />
      </View>
      {conn !== 'good' ? (
        <View accessibilityRole="alert" className="absolute inset-x-4 rounded-2xl bg-warning-700 p-4" style={{ top: insets.top + 64 }}>
          {conn === 'poor' ? <><T w="bold" className="text-white">{t('fallback.poor')}</T><View className="mt-3 flex-row flex-wrap gap-2"><Button size="sm" variant="white" icon={Headphones} title={t('fallback.audio')} onPress={() => fallback('audio')} /><Button size="sm" variant="outlineLight" icon={MessageSquare} title={t('fallback.chat')} onPress={() => fallback('chat')} /><Button size="sm" variant="outlineLight" icon={RefreshCcw} title={t('fallback.rejoin')} onPress={reconnect} /></View></> : null}
          {conn === 'reconnecting' ? <View className="flex-row items-center gap-2"><ActivityIndicator color="#fff" /><T w="bold" className="text-white">{t('fallback.reconnecting')}</T></View> : null}
          {conn === 'failed' ? <><T w="bold" className="text-white">{t('fallback.failed')}</T><View className="mt-3 flex-row flex-wrap gap-2"><Button size="sm" variant="white" title={t('fallback.rejoin')} onPress={reconnect} /><Button size="sm" variant="outlineLight" title={t('fallback.chat')} onPress={() => fallback('chat')} /><Button size="sm" variant="ghost" title={t('fallback.report')} onPress={() => Linking.openURL('https://wa.me/200000000000')} /></View></> : null}
        </View>
      ) : null}
      <SelfPreview off={camOff || audioOnly} style={{ position: 'absolute', end: 16, bottom: Math.max(insets.bottom, 16) + 112, width: 96, height: 140, borderRadius: 16, borderWidth: 1, borderColor: 'rgba(255,255,255,.2)', transform: [{ scaleX: front ? 1 : -1 }] }} />
      <View className="absolute inset-x-0 bottom-0 bg-black/40 px-4 pt-4" style={{ paddingBottom: Math.max(insets.bottom, 16) }}>
        <View className="flex-row items-center justify-center gap-2.5">
          <Ctl on={muted} onPress={() => setMuted(!muted)} label={muted ? t('call.unmute') : t('call.mute')}>{muted ? <MicOff size={22} color={ic(true)} /> : <Mic size={22} color="#fff" />}</Ctl>
          <Ctl on={camOff} onPress={() => setCamOff(!camOff)} label={camOff ? t('call.cameraOn') : t('call.cameraOff')}>{camOff ? <CameraOff size={22} color={ic(true)} /> : <Video size={22} color="#fff" />}</Ctl>
          <Ctl onPress={() => setFront(!front)} label={t('call.switch')}><SwitchCamera size={22} color="#fff" /></Ctl>
          <Ctl on={chat} onPress={() => setChat(!chat)} label={t('call.chat')}><MessageSquare size={22} color={ic(chat)} /></Ctl>
          <Ctl onPress={share} label={t('call.share')}><FileUp size={22} color="#fff" /></Ctl>
          <Ctl danger onPress={() => setConfirmEnd(true)} label={t('call.end')}><PhoneOff size={22} color="#fff" /></Ctl>
        </View>
        <Pressable onPress={() => setConn('poor')} className="mt-2 min-h-[32px] items-center justify-center"><T className="text-[11px] text-white/50">{t('fallback.simulate')}</T></Pressable>
      </View>
      {chat ? (
        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} className="absolute inset-0 bg-surface" style={{ paddingTop: insets.top, paddingBottom: insets.bottom }}>
          <View className="flex-row items-center justify-between border-b border-border p-3"><T w="extrabold">{t('call.chat')}</T><Pressable accessibilityRole="button" accessibilityLabel={t('a11y.close')} onPress={() => setChat(false)} className="h-11 w-11 items-center justify-center rounded-full"><X size={20} color={colors.ink[900]} /></Pressable></View>
          <ScrollView className="flex-1" contentContainerStyle={{ padding: 12, gap: 8 }}>{msgs.map((m, i) => <View key={i} className={`max-w-[85%] rounded-2xl px-3 py-2 ${m.me ? 'self-end bg-primary-600' : 'self-start bg-bg-alt'}`}><T className={`text-sm ${m.me ? 'text-white' : ''}`}>{m.text}</T></View>)}</ScrollView>
          <View className="flex-row gap-2 border-t border-border p-3">
            <TextInput value={draft} onChangeText={setDraft} placeholder={t('call.chatPh')} accessibilityLabel={t('call.chatPh')} placeholderTextColor={colors.ink[400]} className="min-h-[44px] flex-1 rounded-input border border-border bg-bg-alt px-3 text-ink-900" style={{ textAlign: f.locale === 'ar' ? 'right' : 'left', outlineStyle: 'none', minWidth: 0, width: 0 } as never}
              onSubmitEditing={() => { if (draft.trim()) { setMsgs((m) => [...m, { me: true, text: draft }]); setDraft(''); } }} />
            <Pressable accessibilityRole="button" accessibilityLabel={t('call.send')} onPress={() => { if (draft.trim()) { setMsgs((m) => [...m, { me: true, text: draft }]); setDraft(''); } }} className="h-11 w-11 items-center justify-center rounded-button bg-primary-600"><DirIcon icon={Send} color="#fff" /></Pressable>
          </View>
        </KeyboardAvoidingView>
      ) : null}
      <Modal open={confirmEnd} onClose={() => setConfirmEnd(false)} title={t('call.endConfirm')} closeLabel={t('a11y.close')}
        footer={<View className="flex-row gap-2"><View className="flex-1"><Button block variant="secondary" title={t('common.cancel')} onPress={() => setConfirmEnd(false)} /></View><View className="flex-1"><Button block variant="danger" title={t('call.end')} loading={end.isPending} onPress={() => end.mutate()} /></View></View>}>
        <T className="text-ink-500">{t('badges.notRecorded')}</T>
      </Modal>
    </View>
  );
}

/* ───────── 24. Doctor no-show ───────── */
export function NoShowScreen() {
  const { id } = useLocalSearchParams<{ id: string }>(); const t = useT(); const f = useFmt(); const qc = useQueryClient();
  const q = useQuery({ queryKey: ['appt', id], queryFn: () => api.getAppointment(id!) });
  const [choice, setChoice] = useState<'refund' | 'rebook'>();
  const m = useMutation({ mutationFn: (c: 'refund' | 'rebook') => api.resolveNoShow(id!, c), onSuccess: (r) => { void qc.invalidateQueries({ queryKey: ['appointments'] }); if (r.choice === 'refund') { toast(t('noShow.doneRefund'), 'success'); router.replace('/appointments'); } } });
  return (
    <RequireAuth>
      <Screen back="/appointments">
        <QueryView q={q}>
          {(a) => { const d = doctorById(a.doctorId)!; return (
            <View className="gap-4">
              <View className="h-20 w-20 items-center justify-center self-center rounded-full bg-warning-50"><Clock size={40} color={colors.warning[600]} /></View>
              <H1 className="text-center">{t('noShow.title')}</H1>
              <T className="text-center text-ink-500">{t('noShow.body', { doctor: f.loc(d.name) })}</T>
              <View className="gap-2" accessibilityRole="radiogroup">
                <PaymentMethodTile icon={Wallet} title={t('noShow.refund', { amount: f.money(a.payment?.amount ?? a.fee, d?.currency) })} sub={t('noShow.refundSub')} selected={choice === 'refund'} onPress={() => setChoice('refund')} />
                <PaymentMethodTile icon={CalendarDays} title={t('noShow.rebook')} sub={t('noShow.rebookSub')} selected={choice === 'rebook'} onPress={() => setChoice('rebook')} />
              </View>
              {choice === 'rebook' ? (
                <View className="gap-2">
                  <Button block title={t('noShow.same')} onPress={() => { m.mutate('rebook'); router.push({ pathname: '/book/[doctorId]/[step]', params: { doctorId: d.id, step: 'slot', type: a.type } }); }} />
                  <Button block variant="secondary" icon={Users} title={t('noShow.another')} onPress={() => { m.mutate('rebook'); track('rebook_other_hcp', { from: d.id }); router.push({ pathname: '/doctors', params: { specialty: d.specialty } }); }} />
                </View>
              ) : <Button block size="lg" title={t('common.confirm')} disabled={!choice} loading={m.isPending} onPress={() => m.mutate('refund')} />}
            </View>
          ); }}
        </QueryView>
      </Screen>
    </RequireAuth>
  );
}

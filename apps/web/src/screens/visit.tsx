'use client';
import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useParams, useRouter, useSearchParams } from 'next/navigation';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { QRCodeSVG } from 'qrcode.react';
import {
  Bell, CalendarDays, Camera, CameraOff, Check, CheckCircle2, Clock, FileUp, Loader2, MessageSquare, Mic, MicOff, PhoneOff, RefreshCcw, Send, ShieldCheck, SignalHigh, SignalLow,
  SwitchCamera, Users, Video, Wallet, Wifi, X, XCircle, AlertTriangle, Headphones,
} from 'lucide-react';
import type { Appointment } from '@eyadti/types';
import { api, doctorById, scenario, setScenario } from '@eyadti/mocks';
import { cancelOutcome, canRescheduleFree, policyConfig, track, useApp } from '@eyadti/core';
import { cn } from '@/lib/cn';
import { useFmt, useHref, useNow } from '@/lib/hooks';
import { useT } from '@/lib/providers';
import { Avatar, Badge, Banner, Button, Card, Textarea, Skeleton } from '@/components/ui/primitives';
import { Modal } from '@/components/ui/overlays';
import { EmptyState, ErrorState, ListSkeleton, QueryView } from '@/components/ui/states';
import { toast } from '@/components/ui/toast';
import { ActionLinks, AppointmentCard, FileUploadTile, NotRecorded, SlotPicker, TopBar, apptActions, PaymentMethodTile } from '@/components/domain';
import { RequireAuth } from '@/components/shell';

const upcomingStatuses = ['held', 'pending_payment', 'confirmed', 'checked_in', 'in_progress'];

/* ───────── 17. Appointments tab ───────── */
export function AppointmentsScreen() {
  const t = useT(); const href = useHref(); const [tab, setTab] = useState<'upcoming' | 'past'>('upcoming');
  const q = useQuery({ queryKey: ['appointments'], queryFn: api.listAppointments });
  return (
    <RequireAuth>
      <div className="px-4 md:px-0">
        <TopBar title={t('appts.title')} />
        <div role="tablist" className="mt-2 grid grid-cols-2 rounded-xl bg-bg-alt p-1">
          {(['upcoming', 'past'] as const).map((k) => <button key={k} role="tab" aria-selected={tab === k} onClick={() => setTab(k)} className={cn('min-h-[44px] rounded-lg text-sm font-bold', tab === k ? 'bg-surface text-ink-900 shadow-sm' : 'text-ink-500')}>{t(`appts.${k}`)}</button>)}
        </div>
        <div className="mt-4">
          <QueryView q={q} skeleton={<ListSkeleton rows={3} />}>
            {(list) => {
              const now = Date.now();
              const items = list.filter((a) => (tab === 'upcoming' ? upcomingStatuses.includes(a.status) && new Date(a.start).getTime() > now - 3600e3 : !(upcomingStatuses.includes(a.status) && new Date(a.start).getTime() > now - 3600e3)));
              if (tab === 'past') items.reverse();
              if (!items.length) return <EmptyState icon={CalendarDays} title={t(tab === 'upcoming' ? 'appts.emptyUpcoming' : 'appts.emptyPast')} body={t(tab === 'upcoming' ? 'appts.emptyUpcomingBody' : 'appts.emptyPastBody')}
                action={<Link href={href('/app/doctors')} className="inline-flex min-h-[44px] items-center rounded-button bg-gradient-brand px-5 font-bold text-white">{t('home.findDoctor')}</Link>} />;
              return <div className="space-y-3">{items.map((a) => <AppointmentCard key={a.id} a={a} actions={<ActionLinks items={apptActions(a, href, t)} />} />)}</div>;
            }}
          </QueryView>
        </div>
      </div>
    </RequireAuth>
  );
}

/* ───────── Appointment detail: cancel (refund preview) / reschedule ───────── */
export function AppointmentDetailScreen() {
  const { id } = useParams<{ id: string }>(); const sp = useSearchParams(); const t = useT(); const f = useFmt(); const href = useHref(); const router = useRouter(); const qc = useQueryClient();
  const action = sp.get('action');
  const q = useQuery({ queryKey: ['appt', id], queryFn: () => api.getAppointment(id) });
  const [refundTo, setRefundTo] = useState<'original' | 'wallet'>('original');
  const [newSlot, setNewSlot] = useState<string>();
  const close = () => router.replace(href(`/app/appointments/${id}`));
  const cancel = useMutation({ mutationFn: () => api.cancelAppointment(id, refundTo), onSuccess: (r) => { qc.invalidateQueries({ queryKey: ['appointments'] }); qc.invalidateQueries({ queryKey: ['appt', id] }); toast(r.refund > 0 ? t('cancel.refundOnWay', { amount: f.money(r.refund, doctorById(q.data?.doctorId ?? '')?.currency) }) : t('cancel.done'), 'success'); router.push(href('/app/appointments')); } });
  const resched = useMutation({ mutationFn: () => api.reschedule(id, newSlot!), onSuccess: () => { qc.invalidateQueries({ queryKey: ['appointments'] }); qc.invalidateQueries({ queryKey: ['appt', id] }); toast(t('reschedule.done'), 'success'); close(); } });
  return (
    <RequireAuth>
      <div className="px-4 md:px-0">
        <TopBar back={href('/app/appointments')} title={t('appts.title')} />
        <QueryView q={q} skeleton={<Skeleton className="h-48 rounded-card" />}>
          {(a) => {
            const d = doctorById(a.doctorId)!; const o = cancelOutcome(a); const freeResched = canRescheduleFree(a);
            return (
              <div className="mx-auto max-w-2xl space-y-4 pt-2">
                <AppointmentCard a={a} actions={<ActionLinks items={apptActions(a, href, t)} />} />
                <Modal open={action === 'cancel'} onClose={close} title={t('cancel.title')} closeLabel={t('a11y.close')}
                  footer={<div className="flex gap-2"><Button variant="secondary" className="flex-1" onClick={close}>{t('cancel.keep')}</Button><Button variant="danger" className="flex-1" loading={cancel.isPending} onClick={() => cancel.mutate()}>{t('cancel.confirm')}</Button></div>}>
                  <div className="space-y-4">
                    {o.kind === 'full_refund' && <Banner tone="success" title={t('cancel.refundFull', { amount: f.money(o.refund, d?.currency) })}>{t('policy.timing')}</Banner>}
                    {o.kind === 'no_refund_free_reschedule' && <Banner tone="warning" title={t('cancel.refundNone')} action={<Link href={href(`/app/appointments/${a.id}?action=reschedule`)} className="whitespace-nowrap font-bold underline">{t('appts.reschedule')}</Link>}>{t('cancel.freeResched')}</Banner>}
                    {o.kind === 'no_refund' && <Banner tone="danger" title={t('cancel.refundNone')} />}
                    {o.kind === 'nothing_paid' && <Banner tone="info">{t('cancel.noPayment')}</Banner>}
                    {o.kind === 'full_refund' && (
                      <fieldset className="space-y-2" role="radiogroup"><legend className="mb-2 text-sm font-bold">{t('cancel.refundTo')}</legend>
                        <PaymentMethodTile icon={RefreshCcw} title={t('cancel.original')} sub={t('cancel.originalSub')} selected={refundTo === 'original'} onClick={() => setRefundTo('original')} />
                        <PaymentMethodTile icon={Wallet} title={t('cancel.wallet')} sub={t('cancel.walletSub')} selected={refundTo === 'wallet'} onClick={() => setRefundTo('wallet')} />
                      </fieldset>
                    )}
                  </div>
                </Modal>
                <Modal open={action === 'reschedule'} onClose={close} title={t('reschedule.title')} size="lg" closeLabel={t('a11y.close')}
                  footer={<Button block disabled={!newSlot || !freeResched} loading={resched.isPending} onClick={() => resched.mutate()}>{t('common.confirm')}</Button>}>
                  {freeResched ? <div className="space-y-3"><Banner tone="success">{t('reschedule.free')}</Banner><SlotPicker doctor={d} type={a.type} value={newSlot} onChange={setNewSlot} /></div>
                    : <Banner tone="warning">{t('reschedule.notAllowed')}</Banner>}
                </Modal>
              </div>
            );
          }}
        </QueryView>
      </div>
    </RequireAuth>
  );
}

/* ───────── 18. Notifications (in-app center + reminder previews) ───────── */
export function NotificationsScreen() {
  const t = useT(); const f = useFmt(); const href = useHref(); const qc = useQueryClient();
  const q = useQuery({ queryKey: ['notifications'], queryFn: api.listNotifications });
  const appts = useQuery({ queryKey: ['appointments'], queryFn: api.listAppointments });
  const read = useMutation({ mutationFn: api.markNotificationsRead, onSuccess: () => qc.invalidateQueries({ queryKey: ['notifications'] }) });
  const text = (n: { kind: string; appointmentId?: string }) => {
    const a = appts.data?.find((x) => x.id === n.appointmentId); const d = a ? doctorById(a.doctorId) : undefined;
    return t(`notif.${n.kind}`, { doctor: d ? f.loc(d.name) : '', time: a ? f.time(a.start) : '' });
  };
  const preview = appts.data?.find((a) => a.status === 'confirmed');
  const pd = preview ? doctorById(preview.doctorId) : undefined;
  return (
    <div className="px-4 md:px-0">
      <TopBar back title={t('notif.title')} end={<Button variant="ghost" size="sm" onClick={() => read.mutate()}>{t('notif.markRead')}</Button>} />
      <QueryView q={q} empty={(l) => (l.length ? null : <EmptyState icon={Bell} title={t('notif.empty')} />)}>
        {(list) => (
          <ul className="mt-2 space-y-2">
            {list.map((n) => (
              <li key={n.id}>
                <Link href={href(n.appointmentId ? (n.kind === 'rx' ? `/app/visit/${n.appointmentId}/summary` : n.kind === 'payment' ? `/app/book/${appts.data?.find((a) => a.id === n.appointmentId)?.doctorId}/fawry?appt=${n.appointmentId}` : `/app/appointments/${n.appointmentId}`) : '/app')}
                  onClick={() => track('reminder_opened', { kind: n.kind })} className={cn('flex gap-3 rounded-card border p-4', n.read ? 'border-border bg-surface' : 'border-primary-100 bg-primary-50/60 dark:bg-primary-600/10')}>
                  <span className="flex h-10 w-10 flex-none items-center justify-center rounded-full bg-surface text-primary-600 shadow-sm"><Bell className="h-5 w-5" aria-hidden /></span>
                  <span className="flex-1"><span className="block text-sm font-semibold">{text(n)}</span><span className="text-xs text-ink-500">{f.dateTime(n.createdAt)}</span></span>
                  {!n.read && <span className="mt-1 h-2.5 w-2.5 flex-none rounded-full bg-primary-600" aria-label="unread" />}
                </Link>
              </li>
            ))}
          </ul>
        )}
      </QueryView>
      {preview && pd && (
        <section className="mt-8">
          <h2 className="mb-3 text-h2">{t('notif.previewTitle')}</h2>
          <div className="grid gap-3 md:grid-cols-2">
            {(['reminder_24h', 'reminder_1h'] as const).map((k) => (
              <div key={k} className="space-y-2">
                <p className="text-xs font-bold text-ink-500">{t('notif.push')} · {k === 'reminder_24h' ? '24h' : '1h'}</p>
                <div className="rounded-2xl bg-ink-900/90 p-3 text-white shadow-lg dark:bg-slate-800">
                  <div className="flex items-center gap-2 text-xs text-white/70"><span className="flex h-5 w-5 items-center justify-center rounded-md bg-gradient-brand text-[10px] font-bold">ع</span>{t('brand.name')} · now</div>
                  <p className="mt-1 text-sm font-semibold">{t(`notif.${k}`, { doctor: f.loc(pd.name), time: f.time(preview.start) })}</p>
                </div>
                <p className="text-xs font-bold text-ink-500">{t('notif.sms')}</p>
                <div className="max-w-[85%] rounded-2xl rounded-ss-sm bg-[#DCF8C6] p-3 text-sm text-ink-900 dark:text-slate-900">{t(`notif.${k}`, { doctor: f.loc(pd.name), time: f.time(preview.start) })}</div>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}

/* ───────── Device test ───────── */
type TestState = 'idle' | 'testing' | 'pass' | 'fail';
export function DeviceTest({ onResult }: { onResult?: (ok: boolean) => void }) {
  const t = useT();
  const [s, setS] = useState<Record<'camera' | 'mic' | 'network', TestState>>({ camera: 'idle', mic: 'idle', network: 'idle' });
  const [forceFail, setForceFail] = useState(false);
  const run = async () => {
    for (const k of ['camera', 'mic', 'network'] as const) {
      setS((x) => ({ ...x, [k]: 'testing' }));
      await new Promise((r) => setTimeout(r, 600));
      const ok = !(forceFail && k === 'network');
      setS((x) => ({ ...x, [k]: ok ? 'pass' : 'fail' }));
    }
    if (forceFail) { track('device_test_failed'); onResult?.(false); } else onResult?.(true);
  };
  const items = [{ k: 'camera' as const, l: t('prep.camera_t'), I: Camera }, { k: 'mic' as const, l: t('prep.mic'), I: Mic }, { k: 'network' as const, l: t('prep.network'), I: Wifi }];
  const anyFail = Object.values(s).includes('fail');
  return (
    <div className="space-y-3">
      <ul className="space-y-2">
        {items.map(({ k, l, I }) => (
          <li key={k} className="flex min-h-[52px] items-center gap-3 rounded-xl border border-border bg-surface px-3">
            <I className="h-5 w-5 text-ink-500" aria-hidden /><span className="flex-1 font-semibold">{l}{k === 'network' && s.network === 'pass' && <span className="ms-2 text-xs font-normal text-ink-500">18 Mbps</span>}</span>
            {s[k] === 'testing' ? <span className="inline-flex items-center gap-1 text-sm text-ink-500"><Loader2 className="h-4 w-4 animate-spin" aria-hidden />{t('prep.testing')}</span>
              : s[k] === 'pass' ? <Badge tone="success" icon={Check}>{t('prep.pass')}</Badge> : s[k] === 'fail' ? <Badge tone="danger" icon={XCircle}>{t('prep.fail')}</Badge> : null}
          </li>
        ))}
      </ul>
      {anyFail && <Banner tone="danger">{t('prep.failHelp')}</Banner>}
      <div className="flex flex-wrap items-center gap-2">
        <Button variant="secondary" icon={RefreshCcw} onClick={run}>{Object.values(s).every((x) => x === 'idle') ? t('prep.runTest') : t('prep.testAgain')}</Button>
        <label className="flex min-h-[44px] items-center gap-2 text-xs text-ink-500"><input type="checkbox" checked={forceFail} onChange={(e) => setForceFail(e.target.checked)} className="h-4 w-4 accent-primary-600" />{t('prep.simulateFail')}</label>
      </div>
    </div>
  );
}

/* ───────── 19. Pre-session prep ───────── */
export function PrepScreen() {
  const { id } = useParams<{ id: string }>(); const t = useT(); const href = useHref(); const router = useRouter();
  const [up, setUp] = useState<'idle' | 'uploading' | 'done' | 'error'>('idle'); const [fileName, setFileName] = useState<string>(); const [upErr, setUpErr] = useState<string>();
  const [reason, setReason] = useState(''); const [sym, setSym] = useState(''); const [deviceOk, setDeviceOk] = useState<boolean>();
  const pick = async (src: 'camera' | 'file', file?: File) => {
    setUpErr(undefined);
    if (src === 'camera') {
      try { const s = await navigator.mediaDevices?.getUserMedia?.({ video: true }); s?.getTracks().forEach((x) => x.stop()); if (!s) throw new Error(); }
      catch { setUp('error'); setUpErr(t('prep.permissionDenied')); return; }
    }
    setUp('uploading');
    try { const r = await api.uploadFile({ name: file?.name ?? 'photo.jpg', kind: 'lab', sizeKb: file ? Math.round(file.size / 1024) : 800 }); setFileName(r.name); setUp('done'); }
    catch { setUp('error'); setUpErr(t('prep.uploadFailed')); }
  };
  return (
    <RequireAuth>
      <div className="px-4 md:px-0">
        <TopBar back title={t('prep.title')} />
        <div className="mx-auto max-w-2xl space-y-5 pt-2">
          <NotRecorded />
          <section><h2 className="mb-2 flex items-center gap-2 text-h2"><Step n={1} done={up === 'done'} />{t('prep.uploads')}</h2>
            <FileUploadTile state={up} fileName={fileName} error={upErr} onPick={pick} labels={{ title: t('prep.uploads'), body: t('prep.uploadsBody'), camera: t('prep.camera'), files: t('prep.files'), uploading: t('prep.uploading') }} /></section>
          <section className="space-y-3"><h2 className="flex items-center gap-2 text-h2"><Step n={2} done={!!reason} />{t('prep.questionnaire')}</h2>
            <Textarea label={t('prep.reason')} placeholder={t('prep.reasonPh')} value={reason} onChange={(e) => setReason(e.target.value)} />
            <Textarea label={t('prep.symptoms')} placeholder={t('prep.symptomsPh')} value={sym} onChange={(e) => setSym(e.target.value)} /></section>
          <section><h2 className="mb-2 flex items-center gap-2 text-h2"><Step n={3} done={deviceOk === true} />{t('prep.deviceTest')}</h2><DeviceTest onResult={setDeviceOk} /></section>
          <Button block size="lg" onClick={() => { track('prep_completed', { uploaded: up === 'done', deviceOk }); router.push(href(`/app/visit/${id}/waiting`)); }}>{t('prep.complete')}</Button>
        </div>
      </div>
    </RequireAuth>
  );
}
function Step({ n, done }: { n: number; done?: boolean }) {
  const f = useFmt();
  return <span className={cn('flex h-7 w-7 flex-none items-center justify-center rounded-full text-sm font-bold', done ? 'bg-success text-white' : 'bg-primary-50 text-primary-700')}>{done ? <Check className="h-4 w-4" aria-hidden /> : f.num(n)}</span>;
}

/* ───────── 20. Clinic check-in ───────── */
export function CheckinScreen() {
  const { id } = useParams<{ id: string }>(); const t = useT(); const f = useFmt(); const qc = useQueryClient();
  const q = useQuery({ queryKey: ['appt', id], queryFn: () => api.getAppointment(id) });
  const m = useMutation({ mutationFn: () => api.checkIn(id), onSuccess: (a) => { qc.setQueryData(['appt', id], a); qc.invalidateQueries({ queryKey: ['appointments'] }); } });
  const [pos, setPos] = useState(3);
  useEffect(() => { if (q.data?.status !== 'checked_in') return; const iv = setInterval(() => setPos((p) => Math.max(0, p - 1)), 8000); return () => clearInterval(iv); }, [q.data?.status]);
  return (
    <RequireAuth>
      <div className="px-4 md:px-0">
        <TopBar back title={t('checkin.title')} />
        <QueryView q={q} skeleton={<Skeleton className="h-72 rounded-card" />}>
          {(a) => { const d = doctorById(a.doctorId)!; const checked = a.status === 'checked_in'; return (
            <div className="mx-auto max-w-md space-y-4 pt-2 text-center">
              <Card><p className="font-extrabold">{f.loc(d.name)}</p><p className="text-sm text-ink-500">{d.clinic && f.loc(d.clinic.address)} · {f.dateTime(a.start)}</p></Card>
              {!checked ? <Button block size="lg" loading={m.isPending} icon={CheckCircle2} onClick={() => m.mutate()}>{t('checkin.arrived')}</Button> : (
                <>
                  <Badge tone="success" icon={Check}>{t('checkin.checkedIn')}</Badge>
                  <Card className="flex flex-col items-center"><p className="mb-3 text-sm font-semibold text-ink-500">{t('checkin.showQr')}</p>
                    <div className="rounded-xl bg-white p-3"><QRCodeSVG value={`eyadti:checkin:${a.id}`} size={180} fgColor="#0F172A" /></div><p className="mt-2 font-mono text-sm" dir="ltr">{a.id.toUpperCase()}</p></Card>
                  <Card><p className="text-sm text-ink-500">{t('checkin.queue')}</p><p className="my-1 text-display text-primary-700" aria-live="polite">{f.num(pos + 1)}</p>
                    <p className="text-sm">{t('checkin.ahead', { n: f.num(pos) })} · {t('checkin.estimated', { m: f.num(pos * 10) })}</p></Card>
                </>
              )}
              <p className="text-xs text-ink-400">{t('common.mocked')}</p>
            </div>
          ); }}
        </QueryView>
      </div>
    </RequireAuth>
  );
}

/* ───────── Camera preview (mock) ───────── */
function SelfPreview({ off, className }: { off?: boolean; className?: string }) {
  const ref = useRef<HTMLVideoElement>(null); const [live, setLive] = useState(false);
  useEffect(() => {
    if (off) return; let stream: MediaStream | undefined;
    navigator.mediaDevices?.getUserMedia?.({ video: true }).then((s) => { stream = s; if (ref.current) { ref.current.srcObject = s; setLive(true); } }).catch(() => setLive(false));
    return () => stream?.getTracks().forEach((x) => x.stop());
  }, [off]);
  return (
    <div className={cn('relative overflow-hidden bg-gradient-to-br from-slate-700 to-slate-900', className)}>
      {!off && <video ref={ref} autoPlay muted playsInline className={cn('h-full w-full -scale-x-100 object-cover', !live && 'hidden')} />}
      {(off || !live) && <div className="absolute inset-0 flex items-center justify-center"><Avatar name="سارة محمود" size={56} /></div>}
    </div>
  );
}

/* ───────── 21. Virtual waiting room ───────── */
export function WaitingRoomScreen() {
  const { id } = useParams<{ id: string }>(); const t = useT(); const f = useFmt(); const href = useHref(); const router = useRouter(); const now = useNow(1000);
  const q = useQuery({ queryKey: ['appt', id], queryFn: () => api.getAppointment(id) });
  const [start] = useState(() => Date.now());
  const elapsed = now - start;
  const late = scenario.doctorLate && elapsed > 3000;
  useEffect(() => { if (scenario.doctorNoShow && elapsed > 4000) { track('doctor_no_show', { id }); router.replace(href(`/app/visit/${id}/no-show`)); } }, [elapsed > 4000]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (!scenario.doctorLate && !scenario.doctorNoShow && elapsed > 7000) { track('session_joined', { id }); router.replace(href(`/app/visit/${id}/call`)); } }, [elapsed > 7000]); // eslint-disable-line react-hooks/exhaustive-deps
  const d = q.data ? doctorById(q.data.doctorId) : undefined;
  return (
    <RequireAuth>
      <div className="min-h-[calc(100vh-80px)] bg-gradient-hero px-4 pb-10 pt-4 text-white md:rounded-3xl md:p-8">
        <div className="flex items-center justify-between"><TopBar back={href('/app/appointments')} transparent /><NotRecorded dark /></div>
        <div className="mx-auto max-w-md space-y-5 text-center">
          <SelfPreview className="mx-auto aspect-[4/3] w-full rounded-3xl border border-white/10" />
          {d && <div className="flex items-center justify-center gap-3"><Avatar gender={d.gender} name={f.loc(d.name)} size={44} /><div className="text-start"><p className="font-bold">{f.loc(d.name)}</p><p className="text-sm text-white/70">{t(`specialty.${d.specialty}`)}</p></div></div>}
          {!late ? (
            <div className="glass rounded-2xl p-5" aria-live="polite">
              <Loader2 className="mx-auto h-7 w-7 animate-spin text-primary-300" aria-hidden />
              <h1 className="mt-3 text-h2">{t('waiting.joinShortly')}</h1>
              <p className="mt-1 text-sm text-white/75">{t('waiting.position')} · {t('waiting.estWait', { m: f.num(2) })}</p>
            </div>
          ) : (
            <div className="glass space-y-3 rounded-2xl p-5 text-start">
              <h1 className="flex items-center gap-2 text-h2"><AlertTriangle className="h-5 w-5 text-amber-300" aria-hidden />{t('waiting.lateTitle')}</h1>
              <p className="text-sm text-white/80">{t('waiting.lateBody')}</p>
              <Button block variant="white" onClick={() => setScenario('doctorLate', false)}>{t('waiting.keepWaiting')}</Button>
              <Button block variant="outlineLight" onClick={() => router.push(href(`/app/appointments/${id}?action=reschedule`))}>{t('waiting.rescheduleFree')}</Button>
              <Button block variant="outlineLight" onClick={() => router.push(href(`/app/visit/${id}/no-show`))}>{t('waiting.refund')}</Button>
            </div>
          )}
          <div className="flex justify-center gap-2">
            <Link href={href(`/app/visit/${id}/prep`)} className="inline-flex min-h-[44px] items-center gap-1.5 rounded-button px-4 text-sm font-semibold text-white/90 hover:bg-white/10"><RefreshCcw className="h-4 w-4" aria-hidden />{t('waiting.testAgain')}</Link>
            <Link href={href(`/app/visit/${id}/call`)} className="inline-flex min-h-[44px] items-center rounded-button px-4 text-sm font-semibold text-primary-300 hover:bg-white/10">{t('waiting.enter')}</Link>
          </div>
        </div>
      </div>
    </RequireAuth>
  );
}

/* ───────── 22–23. Video room + connection fallback ───────── */
type ConnState = 'good' | 'poor' | 'reconnecting' | 'failed';
export function VideoRoomScreen() {
  const { id } = useParams<{ id: string }>(); const t = useT(); const f = useFmt(); const href = useHref(); const router = useRouter(); const now = useNow(1000);
  const q = useQuery({ queryKey: ['appt', id], queryFn: () => api.getAppointment(id) });
  const [start] = useState(() => Date.now());
  const [muted, setMuted] = useState(false); const [camOff, setCamOff] = useState(false); const [front, setFront] = useState(true);
  const [chat, setChat] = useState(false); const [audioOnly, setAudioOnly] = useState(false); const [confirmEnd, setConfirmEnd] = useState(false);
  const [conn, setConn] = useState<ConnState>('good');
  const [msgs, setMsgs] = useState<{ me: boolean; text: string }[]>([]); const [draft, setDraft] = useState('');
  useEffect(() => { setMsgs([{ me: false, text: t('call.doctorMsg') }]); }, [t]);
  useEffect(() => { if (scenario.poorConnection) { const tm = setTimeout(() => setConn('poor'), 2500); return () => clearTimeout(tm); } }, []);
  const d = q.data ? doctorById(q.data.doctorId) : undefined;
  const end = useMutation({ mutationFn: () => api.completeSession(id), onSuccess: () => { track('session_completed', { id }); router.replace(href(`/app/visit/${id}/summary`)); } });
  const fallback = (kind: 'audio' | 'chat') => { track('session_fallback_used', { kind }); if (kind === 'audio') setAudioOnly(true); else setChat(true); setConn('good'); };
  const reconnect = () => { setConn('reconnecting'); setTimeout(() => setConn(Math.random() > 0.5 ? 'good' : 'failed'), 2200); };
  const Ctl = ({ on, onClick, label, children, danger }: { on?: boolean; onClick: () => void; label: string; children: React.ReactNode; danger?: boolean }) => (
    <button onClick={onClick} aria-label={label} aria-pressed={on} title={label} className={cn('flex h-14 w-14 items-center justify-center rounded-full transition', danger ? 'bg-danger text-white hover:bg-danger-700' : on ? 'bg-white text-ink-900' : 'bg-white/15 text-white hover:bg-white/25')}>{children}</button>
  );
  return (
    <div className="fixed inset-0 z-40 flex bg-[#06141B] text-white">
      <div className="relative flex-1">
        {/* remote video (mock) */}
        <div className="absolute inset-0 bg-gradient-hero">
          {audioOnly ? (
            <div className="flex h-full flex-col items-center justify-center gap-3"><Avatar gender={d?.gender} name={d ? f.loc(d.name) : '?'} size={120} /><Badge tone="dark" icon={Headphones}>{t('fallback.audioMode')}</Badge></div>
          ) : (
            <div className="flex h-full items-center justify-center"><div className="flex flex-col items-center gap-3 opacity-90"><Avatar gender={d?.gender} name={d ? f.loc(d.name) : '?'} size={140} /><p className="text-h2">{d && f.loc(d.name)}</p></div></div>
          )}
        </div>
        {/* top bar */}
        <div className="absolute inset-x-0 top-0 flex items-center justify-between gap-2 bg-gradient-to-b from-black/50 to-transparent p-4">
          <div className="flex items-center gap-2"><span className="rounded-full bg-black/40 px-3 py-1 font-mono text-sm" aria-label="timer">{f.countdown(now - start)}</span>
            <span className={cn('inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold', conn === 'good' ? 'bg-success/80' : 'bg-warning')}>{conn === 'good' ? <SignalHigh className="h-3.5 w-3.5" aria-hidden /> : <SignalLow className="h-3.5 w-3.5" aria-hidden />}{t('call.quality')}: {conn === 'good' ? t('call.good') : t('call.poor')}</span></div>
          <NotRecorded dark />
        </div>
        {/* connection fallback banner */}
        {conn !== 'good' && (
          <div role="alert" className="absolute inset-x-4 top-16 mx-auto max-w-md rounded-2xl bg-warning-700/95 p-4 shadow-lg">
            {conn === 'poor' && <><p className="font-bold">{t('fallback.poor')}</p><div className="mt-3 flex flex-wrap gap-2"><Button size="sm" variant="white" icon={Headphones} onClick={() => fallback('audio')}>{t('fallback.audio')}</Button><Button size="sm" variant="outlineLight" icon={MessageSquare} onClick={() => fallback('chat')}>{t('fallback.chat')}</Button><Button size="sm" variant="outlineLight" icon={RefreshCcw} onClick={reconnect}>{t('fallback.rejoin')}</Button></div></>}
            {conn === 'reconnecting' && <p className="flex items-center gap-2 font-bold"><Loader2 className="h-5 w-5 animate-spin" aria-hidden />{t('fallback.reconnecting')}</p>}
            {conn === 'failed' && <><p className="font-bold">{t('fallback.failed')}</p><div className="mt-3 flex flex-wrap gap-2"><Button size="sm" variant="white" onClick={reconnect}>{t('fallback.rejoin')}</Button><Button size="sm" variant="outlineLight" onClick={() => fallback('chat')}>{t('fallback.chat')}</Button><a href="https://wa.me/200000000000" className="inline-flex min-h-[40px] items-center px-3 text-sm font-semibold underline">{t('fallback.report')}</a></div></>}
          </div>
        )}
        {/* self view */}
        <SelfPreview off={camOff || audioOnly} className="absolute bottom-48 end-4 h-36 w-24 sm:bottom-28 rounded-2xl border border-white/20 shadow-xl sm:h-48 sm:w-36" />
        {/* controls */}
        <div className="absolute inset-x-0 bottom-0 flex flex-wrap items-center justify-center gap-3 bg-gradient-to-t from-black/60 to-transparent p-5 pb-[max(20px,env(safe-area-inset-bottom))]">
          <Ctl on={muted} onClick={() => setMuted(!muted)} label={muted ? t('call.unmute') : t('call.mute')}>{muted ? <MicOff className="h-6 w-6" aria-hidden /> : <Mic className="h-6 w-6" aria-hidden />}</Ctl>
          <Ctl on={camOff} onClick={() => setCamOff(!camOff)} label={camOff ? t('call.cameraOn') : t('call.cameraOff')}>{camOff ? <CameraOff className="h-6 w-6" aria-hidden /> : <Video className="h-6 w-6" aria-hidden />}</Ctl>
          <Ctl onClick={() => setFront(!front)} label={t('call.switch')}><SwitchCamera className="h-6 w-6" aria-hidden /></Ctl>
          <Ctl on={chat} onClick={() => setChat(!chat)} label={t('call.chat')}><MessageSquare className="h-6 w-6" aria-hidden /></Ctl>
          <label aria-label={t('call.share')} title={t('call.share')} className="flex h-14 w-14 cursor-pointer items-center justify-center rounded-full bg-white/15 hover:bg-white/25"><FileUp className="h-6 w-6" aria-hidden /><input type="file" className="sr-only" onChange={(e) => { if (e.target.files?.[0]) { setMsgs((m) => [...m, { me: true, text: `📎 ${e.target.files![0]!.name}` }]); toast(t('call.fileShared'), 'success'); setChat(true); } }} /></label>
          <Ctl danger onClick={() => setConfirmEnd(true)} label={t('call.end')}><PhoneOff className="h-6 w-6" aria-hidden /></Ctl>
          <button onClick={() => setConn('poor')} className="absolute bottom-2 start-3 text-[10px] text-white/40 hover:text-white/80">{t('fallback.simulate')}</button>
        </div>
      </div>
      {chat && (
        <aside className="absolute inset-0 z-10 flex flex-col bg-surface text-ink-900 sm:static sm:w-80 sm:border-s sm:border-border">
          <div className="flex items-center justify-between border-b border-border p-3"><h2 className="font-extrabold">{t('call.chat')}</h2><button aria-label={t('a11y.close')} onClick={() => setChat(false)} className="flex h-11 w-11 items-center justify-center rounded-full hover:bg-bg-alt"><X className="h-5 w-5" aria-hidden /></button></div>
          <div className="flex-1 space-y-2 overflow-auto p-3">{msgs.map((m, i) => <div key={i} className={cn('max-w-[85%] rounded-2xl px-3 py-2 text-sm', m.me ? 'ms-auto bg-primary-600 text-white' : 'bg-bg-alt')}>{m.text}</div>)}</div>
          <form className="flex gap-2 border-t border-border p-3" onSubmit={(e) => { e.preventDefault(); if (draft.trim()) { setMsgs((m) => [...m, { me: true, text: draft }]); setDraft(''); } }}>
            <input value={draft} onChange={(e) => setDraft(e.target.value)} placeholder={t('call.chatPh')} aria-label={t('call.chatPh')} className="min-h-[44px] flex-1 rounded-input border border-border bg-bg-alt px-3 outline-none focus:border-primary-600" />
            <Button type="submit" aria-label={t('call.send')} icon={Send} flipIcon className="px-3" />
          </form>
        </aside>
      )}
      <Modal open={confirmEnd} onClose={() => setConfirmEnd(false)} title={t('call.endConfirm')} closeLabel={t('a11y.close')}
        footer={<div className="flex gap-2"><Button variant="secondary" className="flex-1" onClick={() => setConfirmEnd(false)}>{t('common.cancel')}</Button><Button variant="danger" className="flex-1" loading={end.isPending} onClick={() => end.mutate()}>{t('call.end')}</Button></div>}>
        <p className="text-ink-500">{t('badges.notRecorded')}</p>
      </Modal>
    </div>
  );
}

/* ───────── 24. Doctor no-show ───────── */
export function NoShowScreen() {
  const { id } = useParams<{ id: string }>(); const t = useT(); const f = useFmt(); const href = useHref(); const router = useRouter(); const qc = useQueryClient();
  const q = useQuery({ queryKey: ['appt', id], queryFn: () => api.getAppointment(id) });
  const [choice, setChoice] = useState<'refund' | 'rebook'>();
  const m = useMutation({ mutationFn: (c: 'refund' | 'rebook') => api.resolveNoShow(id, c), onSuccess: (r) => { qc.invalidateQueries({ queryKey: ['appointments'] }); if (r.choice === 'refund') { toast(t('noShow.doneRefund'), 'success'); router.push(href('/app/appointments')); } } });
  return (
    <RequireAuth>
      <div className="px-4 md:px-0">
        <TopBar back={href('/app/appointments')} />
        <QueryView q={q}>
          {(a: Appointment) => { const d = doctorById(a.doctorId)!; return (
            <div className="mx-auto max-w-md space-y-4 text-center">
              <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-warning-50 text-warning"><Clock className="h-10 w-10" aria-hidden /></div>
              <h1 className="text-h1">{t('noShow.title')}</h1>
              <p className="text-ink-500">{t('noShow.body', { doctor: f.loc(d.name) })}</p>
              <div className="space-y-2 text-start" role="radiogroup">
                <PaymentMethodTile icon={Wallet} title={t('noShow.refund', { amount: f.money(a.payment?.amount ?? a.fee, d?.currency) })} sub={t('noShow.refundSub')} selected={choice === 'refund'} onClick={() => setChoice('refund')} />
                <PaymentMethodTile icon={CalendarDays} title={t('noShow.rebook')} sub={t('noShow.rebookSub')} selected={choice === 'rebook'} onClick={() => setChoice('rebook')} />
              </div>
              {choice === 'rebook' ? (
                <div className="grid grid-cols-2 gap-2">
                  <Button onClick={() => { m.mutate('rebook'); router.push(href(`/app/book/${d.id}/slot?type=${a.type}`)); }}>{t('noShow.same')}</Button>
                  <Button variant="secondary" icon={Users} onClick={() => { m.mutate('rebook'); track('rebook_other_hcp', { from: d.id }); router.push(href(`/app/doctors?specialty=${d.specialty}`)); }}>{t('noShow.another')}</Button>
                </div>
              ) : <Button block size="lg" disabled={!choice} loading={m.isPending} onClick={() => m.mutate('refund')}>{t('common.confirm')}</Button>}
            </div>
          ); }}
        </QueryView>
      </div>
    </RequireAuth>
  );
}

export { ShieldCheck, ErrorState };

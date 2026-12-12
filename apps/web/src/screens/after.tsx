'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { useMutation, useQuery } from '@tanstack/react-query';
import { QRCodeSVG } from 'qrcode.react';
import { Bell, Camera, Download, FileText, FlaskConical, FolderHeart, HeartHandshake, MessageCircle, Paperclip, Pill, Send, Share2, ShoppingBag, Star, ThumbsDown, ThumbsUp, Upload, Zap } from 'lucide-react';
import type { UploadedFile } from '@eyadti/types';
import { api, doctorById } from '@eyadti/mocks';
import { track, useApp } from '@eyadti/core';
import { cn } from '@/lib/cn';
import { useFmt, useHref, useNow } from '@/lib/hooks';
import { useT } from '@/lib/providers';
import { Avatar, Badge, Banner, Button, Card, Chip, IconTile, Input, RatingStars, Skeleton, Textarea, Toggle } from '@/components/ui/primitives';
import { EmptyState, QueryView } from '@/components/ui/states';
import { toast } from '@/components/ui/toast';
import { SectionHeader, TopBar } from '@/components/domain';
import { RequireAuth } from '@/components/shell';

/* ───────── 25. Visit summary + ERP e-prescription ───────── */
export function VisitSummaryScreen() {
  const { id } = useParams<{ id: string }>(); const t = useT(); const f = useFmt(); const href = useHref();
  const q = useQuery({ queryKey: ['summary', id], queryFn: () => api.getVisitSummary(id), retry: false });
  useEffect(() => { if (q.data) track('rx_viewed', { rxRef: q.data.prescription.rxRef }); }, [q.data]);
  return (
    <RequireAuth>
      <div className="px-4 md:px-0">
        <TopBar back={href('/app/records')} title={t('summary.title')} end={<Button variant="ghost" size="sm" icon={Share2} onClick={() => { void navigator.share?.({ title: t('summary.title') }).catch(() => {}); toast(t('common.share'), 'info'); }}>{t('common.share')}</Button>} />
        <QueryView q={q} skeleton={<div className="space-y-3"><Skeleton className="h-32 rounded-card" /><Skeleton className="h-64 rounded-card" /></div>}
          empty={() => null}>
          {(s) => { const d = doctorById(s.prescription.doctorId)!; return (
            <div className="mx-auto max-w-2xl space-y-4 pt-2 print:max-w-none">
              <Card className="flex items-center gap-3"><Avatar gender={d.gender} name={f.loc(d.name)} size={52} /><div className="flex-1"><p className="font-extrabold">{f.loc(d.name)}</p><p className="text-sm text-ink-500">{t(`specialty.${d.specialty}`)} · {f.date(s.prescription.issuedAt, 'd MMM yyyy')}</p></div></Card>
              <Card><h2 className="mb-1.5 font-extrabold">{t('summary.notes')}</h2><p className="text-ink-700 dark:text-ink-500" dir="auto">{s.notes}</p></Card>

              <Card className="overflow-hidden p-0">
                <div className="flex flex-wrap items-center justify-between gap-2 bg-gradient-brand px-4 py-3 text-white">
                  <h2 className="flex items-center gap-2 font-extrabold"><Pill className="h-5 w-5" aria-hidden />{t('summary.rx')}</h2>
                  <Badge tone="dark" icon={Zap} className="bg-white/15 text-white">{t('summary.rxSource')}</Badge>
                </div>
                <div className="p-4">
                  <div className="grid grid-cols-[1fr_auto] gap-4">
                    <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-2 text-sm">
                      <dt className="text-ink-500">{t('summary.rxRef')}</dt><dd className="font-mono font-bold" dir="ltr">{s.prescription.rxRef}</dd>
                      <dt className="text-ink-500">{t('summary.issuedBy')}</dt><dd className="font-semibold">{f.loc(d.name)}</dd>
                      <dt className="text-ink-500">{t('summary.issuedAt')}</dt><dd className="font-semibold">{f.dateTime(s.prescription.issuedAt)}</dd>
                    </dl>
                    <div className="rounded-lg border border-border bg-white p-1.5"><QRCodeSVG value={`https://eyadti.app/rx/${s.prescription.rxRef}`} size={84} aria-label={s.prescription.rxRef} /></div>
                  </div>
                  <ul className="mt-4 divide-y divide-border rounded-xl border border-border" dir="ltr">
                    {s.prescription.items.map((it) => (
                      <li key={it.drug} className="grid gap-1 p-3 sm:grid-cols-[1.4fr_1fr_1.4fr_auto] sm:items-center sm:gap-3">
                        <span className="font-bold">{it.drug}</span><span className="text-sm">{it.dose}</span><span className="text-sm text-ink-500">{it.frequency}</span>
                        <span className="text-sm font-semibold text-primary-700">{it.durationDays} days</span>
                      </li>
                    ))}
                  </ul>
                  <p className="mt-3 text-xs text-ink-500">{t('summary.readOnly')}</p>
                  <a href="https://wa.me/200000000000" className="inline-flex min-h-[44px] items-center text-sm font-semibold text-danger">{t('summary.report')}</a>
                </div>
              </Card>

              {s.labOrders.length > 0 && <Card><h2 className="mb-2 flex items-center gap-2 font-extrabold"><FlaskConical className="h-5 w-5 text-primary-600" aria-hidden />{t('summary.labs')}</h2><div className="flex flex-wrap gap-2" dir="ltr">{s.labOrders.map((l) => <Badge key={l} tone="neutral">{l}</Badge>)}</div></Card>}
              {s.sickLeaveDays && <Card className="flex items-center gap-3"><IconTile icon={FileText} tone="amber" size={40} /><div><p className="font-extrabold">{t('summary.sickLeave')}</p><p className="text-sm text-ink-500">{t('summary.sickLeaveDays', { n: f.num(s.sickLeaveDays) })}</p></div></Card>}

              <div className="grid gap-2 sm:grid-cols-2">
                <Button variant="secondary" icon={Download} onClick={() => window.print()}>{t('common.download')}</Button>
                <Link href={href(`/app/visit/${id}/followup`)} className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-button border border-border bg-surface font-semibold text-cyan-700"><MessageCircle className="h-[18px] w-[18px]" aria-hidden />{t('summary.followUp')}</Link>
                <Link href={href(`/app/visit/${id}/fulfilment`)} className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-button border border-border bg-surface font-semibold text-cyan-700"><ShoppingBag className="h-[18px] w-[18px]" aria-hidden />{t('summary.fulfil')}</Link>
                <Link href={href(`/app/visit/${id}/review`)} className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-button bg-gradient-brand font-semibold text-white"><Star className="h-[18px] w-[18px]" aria-hidden />{t('summary.rate')}</Link>
              </div>
            </div>
          ); }}
        </QueryView>
        {q.isError && <EmptyState icon={FileText} title={t('summary.notFound')} body={t('summary.notFoundBody')} action={<Button variant="secondary" onClick={() => q.refetch()}>{t('common.retry')}</Button>} />}
      </div>
    </RequireAuth>
  );
}

/* ───────── 26. Fulfilment (behind "Coming soon" flag) ───────── */
export function FulfilmentScreen() {
  const t = useT(); const f = useFmt(); const enabled = useApp((s) => s.fulfilmentFlag);
  useEffect(() => { track('fulfilment_started', { enabled }); }, [enabled]);
  const pharmacies = [{ n: 'Pharmacy A (mock)', eta: 45, p: 186 }, { n: 'Pharmacy B (mock)', eta: 60, p: 172 }, { n: 'Pharmacy C (mock)', eta: 90, p: 165 }];
  const labs = [{ n: 'Lab A (mock)', p: 420 }, { n: 'Lab B (mock)', p: 390 }];
  return (
    <div className="px-4 md:px-0">
      <TopBar back title={t('fulfil.title')} end={<Badge tone="new">{t('common.comingSoon')}</Badge>} />
      <div className={cn('relative mx-auto max-w-2xl space-y-4 pt-2', !enabled && 'select-none')}>
        {!enabled && (
          <div className="absolute inset-0 z-10 flex items-start justify-center bg-bg/70 pt-16 backdrop-blur-[2px]">
            <Card className="max-w-sm text-center"><IconTile icon={ShoppingBag} tone="amber" size={52} className="mx-auto" /><p className="mt-3 text-h2">{t('common.comingSoon')}</p><p className="mt-1 text-sm text-ink-500">{t('fulfil.comingSoon')}</p><Button className="mt-4" icon={Bell} onClick={() => toast(t('fulfil.notify'), 'success')}>{t('fulfil.notify')}</Button></Card>
          </div>
        )}
        <Card aria-hidden={!enabled}><h2 className="mb-3 font-extrabold">{t('fulfil.pharmacies')}</h2>
          {pharmacies.map((p) => <div key={p.n} className="flex items-center justify-between border-t border-border py-3 first:border-0"><div><p className="font-semibold">{p.n}</p><p className="text-xs text-ink-500">~{f.num(p.eta)} {t('common.min')}</p></div><div className="flex items-center gap-3"><span className="font-bold">{f.money(p.p)}</span><Button size="sm" disabled={!enabled}>{t('fulfil.order')}</Button></div></div>)}
          <div className="mt-3"><Input label={t('fulfil.address')} defaultValue="12 Al-Tisseen St, New Cairo" disabled={!enabled} /></div>
        </Card>
        <Card aria-hidden={!enabled}><h2 className="mb-3 font-extrabold">{t('fulfil.labsTitle')}</h2>
          {labs.map((p) => <div key={p.n} className="flex items-center justify-between border-t border-border py-3 first:border-0"><p className="font-semibold">{p.n}</p><div className="flex items-center gap-3"><span className="text-sm text-ink-500">{t('fulfil.estimate')}</span><span className="font-bold">{f.money(p.p)}</span></div></div>)}
        </Card>
      </div>
    </div>
  );
}

/* ───────── 27. Follow-up ───────── */
export function FollowUpScreen() {
  const { id } = useParams<{ id: string }>(); const t = useT(); const f = useFmt(); const href = useHref(); const router = useRouter(); const now = useNow(1000);
  const s = useQuery({ queryKey: ['summary', id], queryFn: () => api.getVisitSummary(id) });
  const [msgs, setMsgs] = useState<{ me: boolean; text: string }[]>([]); const [draft, setDraft] = useState('');
  const [reminders, setReminders] = useState<Record<string, boolean>>({});
  return (
    <RequireAuth>
      <div className="px-4 md:px-0">
        <TopBar back title={t('followup.title')} />
        <QueryView q={s}>
          {(sum) => {
            const d = doctorById(sum.prescription.doctorId)!; const until = sum.followUpChatUntil ? new Date(sum.followUpChatUntil).getTime() : 0; const open = until > now;
            const fu = d.followUp;
            return (
              <div className="mx-auto max-w-2xl space-y-5 pt-2">
                <Card className="flex h-[420px] flex-col p-0">
                  <div className="flex items-center gap-3 border-b border-border p-3"><Avatar gender={d.gender} name={f.loc(d.name)} size={40} /><div className="flex-1"><p className="font-bold">{f.loc(d.name)}</p>
                    <p className={cn('text-xs font-semibold', open ? 'text-success-700' : 'text-ink-500')}>{open ? t('followup.chatOpen', { t: f.countdown(until - now) }) : t('followup.chatClosed')}</p></div></div>
                  <div className="flex-1 space-y-2 overflow-auto p-3">
                    <div className="max-w-[85%] rounded-2xl bg-bg-alt px-3 py-2 text-sm">{t('call.doctorMsg')}</div>
                    {msgs.map((m, i) => <div key={i} className="ms-auto max-w-[85%] rounded-2xl bg-primary-600 px-3 py-2 text-sm text-white">{m.text}</div>)}
                  </div>
                  {open ? (
                    <form className="flex gap-2 border-t border-border p-3" onSubmit={(e) => { e.preventDefault(); if (draft.trim()) { setMsgs((m) => [...m, { me: true, text: draft }]); setDraft(''); } }}>
                      <label aria-label={t('followup.attach')} className="flex h-11 w-11 flex-none cursor-pointer items-center justify-center rounded-full hover:bg-bg-alt"><Paperclip className="h-5 w-5 text-ink-500" aria-hidden /><input type="file" accept="image/*" className="sr-only" onChange={(e) => e.target.files?.[0] && setMsgs((m) => [...m, { me: true, text: `📷 ${e.target.files![0]!.name}` }])} /></label>
                      <input value={draft} onChange={(e) => setDraft(e.target.value)} placeholder={t('followup.chatPh')} aria-label={t('followup.chatPh')} className="min-h-[44px] flex-1 rounded-input border border-border bg-bg-alt px-3 outline-none focus:border-primary-600" />
                      <Button type="submit" icon={Send} flipIcon aria-label={t('call.send')} className="px-3" />
                    </form>
                  ) : <div className="border-t border-border p-4 text-center"><p className="font-bold">{t('followup.chatClosed')}</p><p className="text-sm text-ink-500">{t('followup.chatClosedBody')}</p></div>}
                </Card>
                {fu && (
                  <Card className="flex flex-wrap items-center justify-between gap-3">
                    <div><h2 className="font-extrabold">{t('followup.visit')}</h2><p className="text-sm text-ink-500">{fu.visitPrice === 0 ? t('followup.visitOfferFree', { days: f.num(fu.visitWithinDays) }) : t('followup.visitOffer', { days: f.num(fu.visitWithinDays), price: f.money(fu.visitPrice, d?.currency) })}</p></div>
                    <Button onClick={() => { track('followup_booked', { doctorId: d.id }); router.push(href(`/app/book/${d.id}/type`)); }}>{t('followup.book')}</Button>
                  </Card>
                )}
                <Card><h2 className="mb-2 flex items-center gap-2 font-extrabold"><Bell className="h-5 w-5 text-primary-600" aria-hidden />{t('followup.meds')}</h2>
                  {sum.prescription.items.map((it, i) => (
                    <div key={it.drug} className="border-t border-border py-2 first:border-0">
                      <Toggle checked={reminders[it.drug] ?? i === 0} onChange={(v) => setReminders((r) => ({ ...r, [it.drug]: v }))} label={`${it.drug} ${it.dose}`} />
                      <p className="text-xs text-ink-500" dir="ltr">{it.frequency} · {i === 0 ? '9:00 AM' : '9:00 PM'}</p>
                    </div>
                  ))}
                </Card>
              </div>
            );
          }}
        </QueryView>
      </div>
    </RequireAuth>
  );
}

/* ───────── 28. Review & rate (+ low-rating re-entry loop) ───────── */
export function ReviewScreen() {
  const { id } = useParams<{ id: string }>(); const t = useT(); const f = useFmt(); const href = useHref(); const router = useRouter();
  const appt = useQuery({ queryKey: ['appt', id], queryFn: () => api.getAppointment(id) });
  const [stars, setStars] = useState(0); const [tags, setTags] = useState<string[]>([]); const [comment, setComment] = useState(''); const [again, setAgain] = useState<boolean>();
  const [done, setDone] = useState(false); const [complaint, setComplaint] = useState(false);
  const m = useMutation({ mutationFn: () => api.submitReview({ appointmentId: id, stars: stars as 1, tags, comment, wouldRebook: !!again }), onSuccess: () => { track('rating_submitted', { stars }); setDone(true); } });
  const d = appt.data ? doctorById(appt.data.doctorId) : undefined;
  const low = stars > 0 && stars <= 2;
  return (
    <RequireAuth>
      <div className="px-4 md:px-0">
        <TopBar back title={t('review.title')} />
        <div className="mx-auto max-w-md space-y-5 pt-2">
          {done && !low ? (
            <div className="py-10 text-center"><IconTile icon={HeartHandshake} tone="teal" size={64} className="mx-auto" /><h1 className="mt-4 text-h1">{t('review.thanks')}</h1><p className="text-ink-500">{t('review.thanksBody')}</p>
              <Link href={href('/app')} className="mt-6 inline-flex min-h-[48px] items-center rounded-button bg-gradient-brand px-6 font-bold text-white">{t('common.goHome')}</Link></div>
          ) : done && low ? (
            <div className="space-y-3">
              <Banner tone="warning" title={t('review.needHelp')}>{t('review.needHelpBody')}</Banner>
              {complaint ? <Banner tone="success">{t('review.complaintSent')}</Banner> : <Button block variant="secondary" onClick={() => { track('complaint_opened'); setComplaint(true); }}>{t('review.complaint')}</Button>}
              <Button block variant="secondary" onClick={() => { track('complaint_opened', { type: 'refund' }); toast(t('review.complaintSent'), 'success'); }}>{t('review.refund')}</Button>
              {d && <Button block onClick={() => { track('rebook_other_hcp', { from: d.id }); router.push(href(`/app/doctors?specialty=${d.specialty}`)); }}>{t('review.another')}</Button>}
            </div>
          ) : (
            <>
              <div className="text-center">{d && <div className="mb-3 flex flex-col items-center gap-2"><Avatar gender={d.gender} name={f.loc(d.name)} size={64} /><p className="font-bold">{f.loc(d.name)}</p></div>}
                <div className="flex justify-center"><RatingStars value={stars} onChange={setStars} size={36} label={t('review.title')} /></div></div>
              <fieldset><legend className="mb-2 text-sm font-bold">{t('review.tags')}</legend><div className="flex flex-wrap gap-2">
                {['on_time', 'clear', 'listened', 'friendly', 'thorough'].map((k) => <Chip key={k} selected={tags.includes(k)} onClick={() => setTags((x) => (x.includes(k) ? x.filter((y) => y !== k) : [...x, k]))}>{t(`review.t_${k}`)}</Chip>)}</div></fieldset>
              <Textarea label={t('review.comment')} placeholder={t('review.commentPh')} value={comment} onChange={(e) => setComment(e.target.value)} />
              <fieldset><legend className="mb-2 text-sm font-bold">{t('review.again')}</legend><div className="grid grid-cols-2 gap-2">
                <Chip selected={again === true} icon={ThumbsUp} onClick={() => setAgain(true)} className="justify-center">{t('common.yes')}</Chip>
                <Chip selected={again === false} icon={ThumbsDown} onClick={() => setAgain(false)} className="justify-center">{t('common.no')}</Chip></div></fieldset>
              <Button block size="lg" disabled={!stars} loading={m.isPending} onClick={() => m.mutate()}>{t('review.submit')}</Button>
            </>
          )}
        </div>
      </div>
    </RequireAuth>
  );
}

/* ───────── Records tab ───────── */
export function RecordsScreen() {
  const t = useT(); const f = useFmt(); const href = useHref();
  const [tab, setTab] = useState<'timeline' | 'rx' | 'files'>('timeline'); const [member, setMember] = useState<string | 'all'>('all');
  const me = useQuery({ queryKey: ['me'], queryFn: api.getMe });
  const appts = useQuery({ queryKey: ['appointments'], queryFn: api.listAppointments });
  const sums = useQuery({ queryKey: ['summaries'], queryFn: api.listSummaries });
  const files = useQuery({ queryKey: ['files'], queryFn: api.listFiles });
  const matches = (forId?: string) => member === 'all' || (member === 'self' ? !forId : forId === member);
  const done = (appts.data ?? []).filter((a) => a.status === 'completed' && matches(a.forMemberId)).reverse();
  const upload = useMutation({ mutationFn: (fl: File) => api.uploadFile({ name: fl.name, kind: 'other', sizeKb: Math.round(fl.size / 1024) }), onSuccess: () => { files.refetch(); toast(t('common.done'), 'success'); }, onError: () => toast(t('prep.uploadFailed'), 'error') });
  return (
    <RequireAuth>
      <div className="px-4 md:px-0">
        <TopBar title={t('records.title')} />
        <div className="no-scrollbar -mx-4 mt-2 flex gap-2 overflow-x-auto px-4 md:mx-0 md:px-0">
          <Chip selected={member === 'all'} onClick={() => setMember('all')}>{t('records.all')}</Chip>
          <Chip selected={member === 'self'} onClick={() => setMember('self')}>{me.data?.name ?? t('relation.self')}</Chip>
          {me.data?.familyMembers.map((m) => <Chip key={m.id} selected={member === m.id} onClick={() => setMember(m.id)}>{m.name}</Chip>)}
        </div>
        <div role="tablist" className="mt-3 grid grid-cols-3 rounded-xl bg-bg-alt p-1">
          {(['timeline', 'rx', 'files'] as const).map((k) => <button key={k} role="tab" aria-selected={tab === k} onClick={() => setTab(k)} className={cn('min-h-[44px] rounded-lg text-sm font-bold', tab === k ? 'bg-surface shadow-sm' : 'text-ink-500')}>{t(`records.${k}`)}</button>)}
        </div>
        <div className="mt-4 space-y-3">
          {(appts.isLoading || sums.isLoading || files.isLoading) ? <Skeleton className="h-40 rounded-card" /> : tab === 'timeline' ? (
            done.length === 0 ? <EmptyState icon={FolderHeart} title={t('records.empty')} body={t('records.emptyBody')} /> : (
              <ol className="relative space-y-3 border-s-2 border-border ps-5">
                {done.map((a) => { const d = doctorById(a.doctorId)!; return (
                  <li key={a.id} className="relative"><span className="absolute -start-[29px] top-5 h-4 w-4 rounded-full border-4 border-bg bg-primary-600" aria-hidden />
                    <Link href={href(`/app/visit/${a.id}/summary`)} className="block rounded-card border border-border bg-surface p-4 hover:border-primary-300">
                      <p className="text-xs font-semibold text-ink-500">{f.date(a.start, 'd MMM yyyy')}</p><p className="font-extrabold">{f.loc(d.name)}</p><p className="text-sm text-ink-500">{t(`specialty.${d.specialty}`)} · {t(`visitType.${a.type}`)}</p>
                    </Link></li>
                ); })}
              </ol>
            )
          ) : tab === 'rx' ? (
            (sums.data ?? []).length === 0 ? <EmptyState icon={Pill} title={t('records.empty')} /> : sums.data!.map((s) => { const d = doctorById(s.prescription.doctorId)!; return (
              <Link key={s.appointmentId} href={href(`/app/visit/${s.appointmentId}/summary`)} className="flex items-center gap-3 rounded-card border border-border bg-surface p-4 hover:border-primary-300">
                <IconTile icon={Pill} tone="tealBlue" size={44} /><div className="flex-1"><p className="font-mono text-sm font-bold" dir="ltr">{s.prescription.rxRef}</p><p className="text-sm text-ink-500">{f.loc(d.name)} · {f.date(s.prescription.issuedAt, 'd MMM yyyy')}</p></div>
                <Badge tone="eyadti" icon={Zap}>ERP</Badge>
              </Link>
            ); })
          ) : (
            <>
              <label className="flex min-h-[48px] cursor-pointer items-center justify-center gap-2 rounded-xl border border-dashed border-border font-semibold text-cyan-700"><Upload className="h-5 w-5" aria-hidden />{upload.isPending ? t('prep.uploading') : t('records.upload')}<input type="file" className="sr-only" onChange={(e) => e.target.files?.[0] && upload.mutate(e.target.files[0])} /></label>
              {(files.data ?? []).filter((x) => matches(x.forMemberId)).map((fl: UploadedFile) => (
                <div key={fl.id} className="flex items-center gap-3 rounded-card border border-border bg-surface p-3"><IconTile icon={fl.kind === 'scan' ? Camera : FileText} tone={fl.kind === 'scan' ? 'blue' : 'teal'} size={40} />
                  <div className="flex-1 min-w-0"><p className="truncate font-semibold" dir="ltr">{fl.name}</p><p className="text-xs text-ink-500">{t(`records.kind_${fl.kind}`)} · {f.date(fl.uploadedAt, 'd MMM yyyy')} · {f.num(fl.sizeKb)} KB</p></div></div>
              ))}
            </>
          )}
        </div>
      </div>
    </RequireAuth>
  );
}

export { SectionHeader };

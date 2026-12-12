import { useEffect, useState } from 'react';
import { Linking, Pressable, ScrollView, Share, TextInput, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import * as DocumentPicker from 'expo-document-picker';
import QRCode from 'react-native-qrcode-svg';
import { useMutation, useQuery } from '@tanstack/react-query';
import { Bell, Camera, Download, FileText, FlaskConical, FolderHeart, HeartHandshake, MessageCircle, Paperclip, Pill, Send, Share2, ShoppingBag, Star, ThumbsDown, ThumbsUp, Upload, Zap } from 'lucide-react-native';
import { api, doctorById } from '@eyadti/mocks';
import { track, useApp } from '@eyadti/core';
import { Avatar, Badge, Banner, Button, Card, Chip, DirIcon, EmptyState, H1, IconTile, Input, RatingStars, Skeleton, T, Toggle, colors, toast } from '@eyadti/ui-mobile';
import { QueryView, RequireAuth, Screen } from '@/components/domain';
import { useFmt, useNow, useT } from '@/lib/app';

/* ───────── 25. Visit summary + ERP e-prescription ───────── */
export function VisitSummaryScreen() {
  const { id } = useLocalSearchParams<{ id: string }>(); const t = useT(); const f = useFmt();
  const q = useQuery({ queryKey: ['summary', id], queryFn: () => api.getVisitSummary(id!), retry: false });
  useEffect(() => { if (q.data) track('rx_viewed', { rxRef: q.data.prescription.rxRef }); }, [q.data]);
  const share = () => { if (q.data) void Share.share({ title: t('summary.title'), message: `${t('summary.rxRef')}: ${q.data.prescription.rxRef}\nhttps://eyadti.app/rx/${q.data.prescription.rxRef}` }); };
  return (
    <RequireAuth>
      <Screen back title={t('summary.title')} end={<Button variant="ghost" size="sm" icon={Share2} title={t('common.share')} onPress={share} />}>
        {q.isError ? <EmptyState icon={FileText} title={t('summary.notFound')} body={t('summary.notFoundBody')} action={<Button variant="secondary" title={t('common.retry')} onPress={() => q.refetch()} />} /> : (
          <QueryView q={q} skeleton={<View className="gap-3"><Skeleton className="h-32 rounded-card" /><Skeleton className="h-64 rounded-card" /></View>}>
            {(s) => { const d = doctorById(s.prescription.doctorId)!; return (
              <View className="gap-4">
                <Card className="flex-row items-center gap-3"><Avatar gender={d.gender} name={f.loc(d.name)} size={52} /><View className="flex-1"><T w="extrabold">{f.loc(d.name)}</T><T className="text-sm text-ink-500">{t(`specialty.${d.specialty}`)} · {f.date(s.prescription.issuedAt, 'd MMM yyyy')}</T></View></Card>
                <Card><T w="extrabold" className="mb-1.5">{t('summary.notes')}</T><T className="text-ink-700">{s.notes}</T></Card>
                <Card className="overflow-hidden p-0">
                  <View className="flex-row flex-wrap items-center justify-between gap-2 bg-primary-600 px-4 py-3">
                    <View className="flex-row items-center gap-2"><Pill size={20} color="#fff" /><T w="extrabold" className="text-white">{t('summary.rx')}</T></View>
                    <Badge tone="dark" icon={Zap} label={t('summary.rxSource')} />
                  </View>
                  <View className="p-4">
                    <View className="flex-row gap-4">
                      <View className="flex-1 gap-2">
                        <View><T className="text-xs text-ink-500">{t('summary.rxRef')}</T><T w="bold" selectable style={{ writingDirection: 'ltr' }}>{s.prescription.rxRef}</T></View>
                        <View><T className="text-xs text-ink-500">{t('summary.issuedBy')}</T><T w="semibold">{f.loc(d.name)}</T></View>
                        <View><T className="text-xs text-ink-500">{t('summary.issuedAt')}</T><T w="semibold">{f.dateTime(s.prescription.issuedAt)}</T></View>
                      </View>
                      <View accessibilityLabel={s.prescription.rxRef} className="self-start rounded-lg border border-border bg-white p-1.5"><QRCode value={`https://eyadti.app/rx/${s.prescription.rxRef}`} size={84} /></View>
                    </View>
                    <View className="mt-4 rounded-xl border border-border" style={{ direction: 'ltr' }}>
                      {s.prescription.items.map((it, i) => (
                        <View key={it.drug} className={`gap-0.5 p-3 ${i ? 'border-t border-border' : ''}`}>
                          <View className="flex-row justify-between gap-2"><T w="bold" locale="en" className="flex-1">{it.drug}</T><T w="semibold" locale="en" className="text-sm text-primary-700">{it.durationDays} days</T></View>
                          <T locale="en" className="text-sm">{it.dose} · <T locale="en" className="text-sm text-ink-500">{it.frequency}</T></T>
                        </View>
                      ))}
                    </View>
                    <T className="mt-3 text-xs text-ink-500">{t('summary.readOnly')}</T>
                    <Pressable onPress={() => Linking.openURL('https://wa.me/200000000000')} className="min-h-[44px] justify-center self-start"><T w="semibold" className="text-sm text-danger">{t('summary.report')}</T></Pressable>
                  </View>
                </Card>
                {s.labOrders.length > 0 ? <Card><View className="mb-2 flex-row items-center gap-2"><FlaskConical size={20} color={colors.primary[600]} /><T w="extrabold">{t('summary.labs')}</T></View><View className="flex-row flex-wrap gap-2">{s.labOrders.map((l) => <Badge key={l} tone="neutral" label={l} />)}</View></Card> : null}
                {s.sickLeaveDays ? <Card className="flex-row items-center gap-3"><IconTile icon={FileText} tone="amber" size={40} /><View><T w="extrabold">{t('summary.sickLeave')}</T><T className="text-sm text-ink-500">{t('summary.sickLeaveDays', { n: f.num(s.sickLeaveDays) })}</T></View></Card> : null}
                <View className="gap-2">
                  <Button block icon={Star} title={t('summary.rate')} onPress={() => router.push(`/visit/${id}/review`)} />
                  <Button block variant="secondary" icon={MessageCircle} title={t('summary.followUp')} onPress={() => router.push(`/visit/${id}/followup`)} />
                  <Button block variant="secondary" icon={ShoppingBag} title={t('summary.fulfil')} onPress={() => router.push(`/visit/${id}/fulfilment`)} />
                  <Button block variant="ghost" icon={Download} title={t('common.download')} onPress={share} />
                </View>
              </View>
            ); }}
          </QueryView>
        )}
      </Screen>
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
    <Screen back title={t('fulfil.title')} end={<View className="pe-3"><Badge tone="new" label={t('common.comingSoon')} /></View>}>
      <View>
        <View className={`gap-4 ${enabled ? '' : 'opacity-40'}`} importantForAccessibility={enabled ? 'auto' : 'no-hide-descendants'} accessibilityElementsHidden={!enabled}>
          <Card><T w="extrabold" className="mb-3">{t('fulfil.pharmacies')}</T>
            {pharmacies.map((p, i) => <View key={p.n} className={`flex-row items-center justify-between py-3 ${i ? 'border-t border-border' : ''}`}><View><T w="semibold">{p.n}</T><T className="text-xs text-ink-500">~{f.num(p.eta)} {t('common.min')}</T></View><View className="flex-row items-center gap-3"><T w="bold">{f.money(p.p)}</T><Button size="sm" title={t('fulfil.order')} disabled={!enabled} onPress={() => toast(t('common.done'), 'success')} /></View></View>)}
            <View className="mt-3"><Input label={t('fulfil.address')} defaultValue="12 Al-Tisseen St, New Cairo" editable={enabled} /></View>
          </Card>
          <Card><T w="extrabold" className="mb-3">{t('fulfil.labsTitle')}</T>
            {labs.map((p, i) => <View key={p.n} className={`flex-row items-center justify-between py-3 ${i ? 'border-t border-border' : ''}`}><T w="semibold">{p.n}</T><View className="flex-row items-center gap-3"><T className="text-sm text-ink-500">{t('fulfil.estimate')}</T><T w="bold">{f.money(p.p)}</T></View></View>)}
          </Card>
        </View>
        {!enabled ? (
          <View className="absolute inset-x-0 top-12 items-center px-4">
            <Card className="items-center"><IconTile icon={ShoppingBag} tone="amber" size={52} /><T w="extrabold" className="mt-3 text-h2">{t('common.comingSoon')}</T><T className="mt-1 text-center text-sm text-ink-500">{t('fulfil.comingSoon')}</T><View className="mt-4"><Button icon={Bell} title={t('fulfil.notify')} onPress={() => toast(t('fulfil.notify'), 'success')} /></View></Card>
          </View>
        ) : null}
      </View>
    </Screen>
  );
}

/* ───────── 27. Follow-up ───────── */
export function FollowUpScreen() {
  const { id } = useLocalSearchParams<{ id: string }>(); const t = useT(); const f = useFmt(); const now = useNow(1000);
  const s = useQuery({ queryKey: ['summary', id], queryFn: () => api.getVisitSummary(id!) });
  const [msgs, setMsgs] = useState<string[]>([]); const [draft, setDraft] = useState('');
  const [reminders, setReminders] = useState<Record<string, boolean>>({});
  const send = () => { if (draft.trim()) { setMsgs((m) => [...m, draft]); setDraft(''); } };
  const attach = async () => { const r = await DocumentPicker.getDocumentAsync({ type: 'image/*' }); if (!r.canceled && r.assets[0]) setMsgs((m) => [...m, `📷 ${r.assets[0]!.name}`]); };
  return (
    <RequireAuth>
      <Screen back title={t('followup.title')}>
        <QueryView q={s}>
          {(sum) => {
            const d = doctorById(sum.prescription.doctorId)!; const until = sum.followUpChatUntil ? new Date(sum.followUpChatUntil).getTime() : 0; const open = until > now; const fu = d.followUp;
            return (
              <View className="gap-4">
                <Card className="h-[400px] p-0">
                  <View className="flex-row items-center gap-3 border-b border-border p-3"><Avatar gender={d.gender} name={f.loc(d.name)} size={40} /><View className="flex-1"><T w="bold">{f.loc(d.name)}</T>
                    <T w="semibold" className={`text-xs ${open ? 'text-success-700' : 'text-ink-500'}`}>{open ? t('followup.chatOpen', { t: f.countdown(until - now) }) : t('followup.chatClosed')}</T></View></View>
                  <ScrollView className="flex-1" contentContainerStyle={{ padding: 12, gap: 8 }}>
                    <View className="max-w-[85%] self-start rounded-2xl bg-bg-alt px-3 py-2"><T className="text-sm">{t('call.doctorMsg')}</T></View>
                    {msgs.map((m, i) => <View key={i} className="max-w-[85%] self-end rounded-2xl bg-primary-600 px-3 py-2"><T className="text-sm text-white">{m}</T></View>)}
                  </ScrollView>
                  {open ? (
                    <View className="flex-row items-center gap-2 border-t border-border p-3">
                      <Pressable accessibilityRole="button" accessibilityLabel={t('followup.attach')} onPress={attach} className="h-11 w-11 items-center justify-center rounded-full"><Paperclip size={20} color={colors.ink[500]} /></Pressable>
                      <TextInput value={draft} onChangeText={setDraft} onSubmitEditing={send} placeholder={t('followup.chatPh')} accessibilityLabel={t('followup.chatPh')} placeholderTextColor={colors.ink[400]} className="min-h-[44px] flex-1 rounded-input border border-border bg-bg-alt px-3 text-ink-900" style={{ textAlign: f.locale === 'ar' ? 'right' : 'left', outlineStyle: 'none', minWidth: 0, width: 0 } as never} />
                      <Pressable accessibilityRole="button" accessibilityLabel={t('call.send')} onPress={send} className="h-11 w-11 items-center justify-center rounded-button bg-primary-600"><DirIcon icon={Send} color="#fff" /></Pressable>
                    </View>
                  ) : <View className="items-center border-t border-border p-4"><T w="bold">{t('followup.chatClosed')}</T><T className="text-sm text-ink-500">{t('followup.chatClosedBody')}</T></View>}
                </Card>
                {fu ? (
                  <Card className="gap-3">
                    <View><T w="extrabold">{t('followup.visit')}</T><T className="text-sm text-ink-500">{fu.visitPrice === 0 ? t('followup.visitOfferFree', { days: f.num(fu.visitWithinDays) }) : t('followup.visitOffer', { days: f.num(fu.visitWithinDays), price: f.money(fu.visitPrice, d?.currency) })}</T></View>
                    <Button title={t('followup.book')} onPress={() => { track('followup_booked', { doctorId: d.id }); router.push({ pathname: '/book/[doctorId]/[step]', params: { doctorId: d.id, step: 'type' } }); }} />
                  </Card>
                ) : null}
                <Card><View className="mb-2 flex-row items-center gap-2"><Bell size={20} color={colors.primary[600]} /><T w="extrabold">{t('followup.meds')}</T></View>
                  {sum.prescription.items.map((it, i) => (
                    <View key={it.drug} className={`py-1 ${i ? 'border-t border-border' : ''}`}>
                      <Toggle value={reminders[it.drug] ?? i === 0} onChange={(v) => setReminders((r) => ({ ...r, [it.drug]: v }))} label={`${it.drug} ${it.dose}`} />
                      <T className="text-xs text-ink-500" style={{ writingDirection: 'ltr' }}>{it.frequency} · {i === 0 ? '9:00 AM' : '9:00 PM'}</T>
                    </View>
                  ))}
                </Card>
              </View>
            );
          }}
        </QueryView>
      </Screen>
    </RequireAuth>
  );
}

/* ───────── 28. Review & rate (+ low-rating re-entry loop) ───────── */
export function ReviewScreen() {
  const { id } = useLocalSearchParams<{ id: string }>(); const t = useT(); const f = useFmt();
  const appt = useQuery({ queryKey: ['appt', id], queryFn: () => api.getAppointment(id!) });
  const [stars, setStars] = useState(0); const [tags, setTags] = useState<string[]>([]); const [comment, setComment] = useState(''); const [again, setAgain] = useState<boolean>();
  const [done, setDone] = useState(false); const [complaint, setComplaint] = useState(false);
  const m = useMutation({ mutationFn: () => api.submitReview({ appointmentId: id!, stars: stars as 1, tags, comment, wouldRebook: !!again }), onSuccess: () => { track('rating_submitted', { stars }); setDone(true); } });
  const d = appt.data ? doctorById(appt.data.doctorId) : undefined; const low = stars > 0 && stars <= 2;
  return (
    <RequireAuth>
      <Screen back title={t('review.title')}>
        {done && !low ? (
          <View className="items-center py-10"><IconTile icon={HeartHandshake} tone="teal" size={64} /><H1 className="mt-4 text-center">{t('review.thanks')}</H1><T className="text-center text-ink-500">{t('review.thanksBody')}</T>
            <View className="mt-6"><Button size="lg" title={t('common.goHome')} onPress={() => router.replace('/')} /></View></View>
        ) : done && low ? (
          <View className="gap-3">
            <Banner tone="warning" title={t('review.needHelp')} body={t('review.needHelpBody')} />
            {complaint ? <Banner tone="success" body={t('review.complaintSent')} /> : <Button block variant="secondary" title={t('review.complaint')} onPress={() => { track('complaint_opened'); setComplaint(true); }} />}
            <Button block variant="secondary" title={t('review.refund')} onPress={() => { track('complaint_opened', { type: 'refund' }); toast(t('review.complaintSent'), 'success'); }} />
            {d ? <Button block title={t('review.another')} onPress={() => { track('rebook_other_hcp', { from: d.id }); router.push({ pathname: '/doctors', params: { specialty: d.specialty } }); }} /> : null}
          </View>
        ) : (
          <>
            <View className="items-center gap-2">{d ? <><Avatar gender={d.gender} name={f.loc(d.name)} size={64} /><T w="bold">{f.loc(d.name)}</T></> : null}<RatingStars value={stars} onChange={setStars} size={38} label={t('review.title')} /></View>
            <View><T w="bold" className="mb-2 text-sm">{t('review.tags')}</T><View className="flex-row flex-wrap gap-2">
              {['on_time', 'clear', 'listened', 'friendly', 'thorough'].map((k) => <Chip key={k} label={t(`review.t_${k}`)} selected={tags.includes(k)} onPress={() => setTags((x) => (x.includes(k) ? x.filter((y) => y !== k) : [...x, k]))} />)}</View></View>
            <Input label={t('review.comment')} placeholder={t('review.commentPh')} value={comment} onChangeText={setComment} multiline className="min-h-[88px]" />
            <View><T w="bold" className="mb-2 text-sm">{t('review.again')}</T><View className="flex-row gap-2">
              <Chip label={t('common.yes')} icon={ThumbsUp} selected={again === true} onPress={() => setAgain(true)} />
              <Chip label={t('common.no')} icon={ThumbsDown} selected={again === false} onPress={() => setAgain(false)} /></View></View>
            <Button block size="lg" title={t('review.submit')} disabled={!stars} loading={m.isPending} onPress={() => m.mutate()} />
          </>
        )}
      </Screen>
    </RequireAuth>
  );
}

/* ───────── Records tab ───────── */
export function RecordsScreen() {
  const t = useT(); const f = useFmt();
  const [tab, setTab] = useState<'timeline' | 'rx' | 'files'>('timeline'); const [member, setMember] = useState<string>('all');
  const me = useQuery({ queryKey: ['me'], queryFn: api.getMe });
  const appts = useQuery({ queryKey: ['appointments'], queryFn: api.listAppointments });
  const sums = useQuery({ queryKey: ['summaries'], queryFn: api.listSummaries });
  const files = useQuery({ queryKey: ['files'], queryFn: api.listFiles });
  const matches = (forId?: string) => member === 'all' || (member === 'self' ? !forId : forId === member);
  const done = (appts.data ?? []).filter((a) => a.status === 'completed' && matches(a.forMemberId)).reverse();
  const upload = useMutation({ mutationFn: (x: { name: string; size: number }) => api.uploadFile({ name: x.name, kind: 'other', sizeKb: Math.round(x.size / 1024) }), onSuccess: () => { void files.refetch(); toast(t('common.done'), 'success'); }, onError: () => toast(t('prep.uploadFailed'), 'error') });
  const pick = async () => { const r = await DocumentPicker.getDocumentAsync({}); if (!r.canceled && r.assets[0]) upload.mutate({ name: r.assets[0].name, size: r.assets[0].size ?? 500e3 }); };
  return (
    <RequireAuth>
      <Screen title={t('records.title')}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
          <Chip label={t('records.all')} selected={member === 'all'} onPress={() => setMember('all')} />
          <Chip label={me.data?.name ?? t('relation.self')} selected={member === 'self'} onPress={() => setMember('self')} />
          {me.data?.familyMembers.map((m) => <Chip key={m.id} label={m.name} selected={member === m.id} onPress={() => setMember(m.id)} />)}
        </ScrollView>
        <View accessibilityRole="tablist" className="flex-row rounded-xl bg-bg-alt p-1">
          {(['timeline', 'rx', 'files'] as const).map((k) => <Pressable key={k} accessibilityRole="tab" accessibilityState={{ selected: tab === k }} onPress={() => setTab(k)} className={`min-h-[44px] flex-1 items-center justify-center rounded-lg ${tab === k ? 'bg-surface' : ''}`}><T w="bold" className={`text-sm ${tab === k ? '' : 'text-ink-500'}`}>{t(`records.${k}`)}</T></Pressable>)}
        </View>
        {(appts.isLoading || sums.isLoading || files.isLoading) ? <Skeleton className="h-40 rounded-card" /> : tab === 'timeline' ? (
          done.length === 0 ? <EmptyState icon={FolderHeart} title={t('records.empty')} body={t('records.emptyBody')} /> : (
            <View className="gap-3 border-s-2 border-border ps-5">
              {done.map((a) => { const d = doctorById(a.doctorId)!; return (
                <Pressable key={a.id} onPress={() => router.push(`/visit/${a.id}/summary`)} accessibilityRole="button" className="rounded-card border border-border bg-surface p-4">
                  <View className="absolute top-5 h-4 w-4 rounded-full border-4 border-bg bg-primary-600" style={{ start: -31 }} />
                  <T w="semibold" className="text-xs text-ink-500">{f.date(a.start, 'd MMM yyyy')}</T><T w="extrabold">{f.loc(d.name)}</T><T className="text-sm text-ink-500">{t(`specialty.${d.specialty}`)} · {t(`visitType.${a.type}`)}</T>
                </Pressable>
              ); })}
            </View>
          )
        ) : tab === 'rx' ? (
          (sums.data ?? []).length === 0 ? <EmptyState icon={Pill} title={t('records.empty')} /> : <View className="gap-3">{sums.data!.map((s) => { const d = doctorById(s.prescription.doctorId)!; return (
            <Pressable key={s.appointmentId} onPress={() => router.push(`/visit/${s.appointmentId}/summary`)} accessibilityRole="button" className="flex-row items-center gap-3 rounded-card border border-border bg-surface p-4">
              <IconTile icon={Pill} tone="tealBlue" size={44} /><View className="flex-1"><T w="bold" className="text-sm" style={{ writingDirection: 'ltr' }}>{s.prescription.rxRef}</T><T className="text-sm text-ink-500">{f.loc(d.name)} · {f.date(s.prescription.issuedAt, 'd MMM yyyy')}</T></View>
              <Badge tone="eyadti" icon={Zap} label="ERP" />
            </Pressable>
          ); })}</View>
        ) : (
          <View className="gap-3">
            <Pressable onPress={pick} accessibilityRole="button" className="min-h-[48px] flex-row items-center justify-center gap-2 rounded-xl border border-dashed border-border"><Upload size={20} color={colors.cyan[700]} /><T w="semibold" className="text-cyan-700">{upload.isPending ? t('prep.uploading') : t('records.upload')}</T></Pressable>
            {(files.data ?? []).filter((x) => matches(x.forMemberId)).map((fl) => (
              <View key={fl.id} className="flex-row items-center gap-3 rounded-card border border-border bg-surface p-3"><IconTile icon={fl.kind === 'scan' ? Camera : FileText} tone={fl.kind === 'scan' ? 'blue' : 'teal'} size={40} />
                <View className="flex-1"><T w="semibold" numberOfLines={1} style={{ writingDirection: 'ltr' }}>{fl.name}</T><T className="text-xs text-ink-500">{t(`records.kind_${fl.kind}`)} · {f.date(fl.uploadedAt, 'd MMM yyyy')} · {f.num(fl.sizeKb)} KB</T></View></View>
            ))}
          </View>
        )}
      </Screen>
    </RequireAuth>
  );
}

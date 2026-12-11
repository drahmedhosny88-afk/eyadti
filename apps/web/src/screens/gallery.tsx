'use client';
import { useState } from 'react';
import { CalendarCheck, Heart, Search, ShieldCheck, Video, Zap } from 'lucide-react';
import { doctors, seedAppointmentsForGallery } from '@/screens/gallery-data';
import { useLang, useT } from '@/lib/providers';
import { useApp } from '@eyadti/core';
import { Avatar, Badge, Banner, Button, Card, Checkbox, Chip, IconTile, Input, Logo, OTPInput, PhoneInput, RatingStars, Select, Skeleton, Textarea, Toggle } from '@/components/ui/primitives';
import { BottomSheet, Modal } from '@/components/ui/overlays';
import { EmptyState, ErrorState, ListSkeleton } from '@/components/ui/states';
import { toast } from '@/components/ui/toast';
import { AppointmentCard, DoctorCard, EmergencyBanner, FileUploadTile, LanguageToggle, NotRecorded, PaymentMethodTile, PolicyBlock, PriceRow, SlotPicker, StepProgress, TabBar, TopBar, paymentIcons } from '@/components/domain';

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return <section className="space-y-3 border-t border-border pt-6"><h2 className="font-mono text-sm font-bold text-primary-700">{title}</h2><div className="space-y-3">{children}</div></section>;
}

/** Component gallery — every component and its variants (Brief §1 DoD) */
export function GalleryScreen() {
  const t = useT(); const lang = useLang(); const theme = useApp((s) => s.theme);
  const [otp, setOtp] = useState('12'); const [chk, setChk] = useState(true); const [tog, setTog] = useState(true); const [stars, setStars] = useState(4);
  const [modal, setModal] = useState(false); const [sheet, setSheet] = useState(false); const [em, setEm] = useState(false); const [pm, setPm] = useState('card'); const [slot, setSlot] = useState<string>();
  return (
    <div className="mx-auto max-w-5xl space-y-6 px-4 py-8">
      <div className="flex flex-wrap items-center justify-between gap-3"><div className="flex items-center gap-3"><Logo lang={lang} /><h1 className="text-h1">{t('nav.gallery')}</h1></div>
        <div className="flex items-center gap-2"><Button variant="secondary" size="sm" onClick={() => useApp.getState().setTheme(theme === 'dark' ? 'light' : 'dark')}>{theme === 'dark' ? t('account.light') : t('account.dark')}</Button><LanguageToggle /></div></div>

      <Section title="Tokens · gradients & tiles">
        <div className="grid grid-cols-3 gap-3">{['bg-gradient-brand', 'bg-gradient-hero', 'bg-gradient-highlight'].map((g) => <div key={g} className={`${g} flex h-20 items-end rounded-card p-2 text-xs font-bold text-white`}>{g}</div>)}</div>
        <div className="flex flex-wrap gap-3">{(['teal', 'blue', 'amber', 'rose', 'tealBlue'] as const).map((tone) => <IconTile key={tone} icon={Heart} tone={tone} />)}</div>
        <div className="flex flex-wrap gap-2">{['primary-600', 'primary-700', 'primary-300', 'primary-50', 'secondary-600', 'cyan-700', 'ink-900', 'ink-500', 'ink-400', 'border', 'bg', 'bg-alt', 'surface', 'success', 'warning', 'danger'].map((c) => <div key={c} className="text-center text-[10px]"><div className={`bg-${c} h-10 w-14 rounded-lg border border-border`} />{c}</div>)}</div>
        <div className="space-y-1"><p className="text-display">Display 32 / ٣٢</p><p className="text-h1">H1 24</p><p className="text-h2">H2 20</p><p className="text-body">Body 16 — {t('brand.tagline')}</p><p className="text-sm">Small 14</p><p className="text-xs">XS 12</p></div>
      </Section>

      <Section title="Button">
        <div className="flex flex-wrap gap-2"><Button>Primary</Button><Button variant="secondary">Secondary</Button><Button variant="ghost">Ghost</Button><Button variant="danger">Danger</Button><Button loading>Loading</Button><Button disabled>Disabled</Button><Button icon={Video}>{t('appts.join')}</Button><Button size="sm">Small</Button><Button size="lg">Large</Button></div>
        <div className="flex flex-wrap gap-2 rounded-card bg-gradient-hero p-4"><Button variant="white">White</Button><Button variant="outlineLight">Outline light</Button></div>
      </Section>

      <Section title="Input · PhoneInput · OTPInput · Select · Textarea">
        <div className="grid gap-3 md:grid-cols-2">
          <Input label={t('profile.name')} placeholder={t('profile.namePh')} icon={Search} />
          <Input label={t('profile.name')} error={t('profile.nameRequired')} />
          <PhoneInput label={t('auth.phoneLabel')} />
          <Select label={t('search.specialty')} options={[{ value: 'a', label: t('specialty.internal') }]} />
          <Textarea label={t('prep.reason')} placeholder={t('prep.reasonPh')} />
          <div><p className="mb-2 text-sm font-semibold">OTP</p><OTPInput value={otp} onChange={setOtp} label="OTP" digitLabel={(n) => `Digit ${n}`} /><div className="mt-2"><OTPInput value="123" onChange={() => {}} error label="OTP error" digitLabel={(n) => `${n}`} /></div></div>
        </div>
      </Section>

      <Section title="Checkbox · Toggle · Chip / FilterChip · Badge · Avatar · RatingStars">
        <Checkbox checked={chk} onChange={setChk} label={t('consent.checkbox')} />
        <Card className="p-0 px-4"><Toggle checked={tog} onChange={setTog} label={t('account.push')} /></Card>
        <div className="flex flex-wrap gap-2"><Chip>Default</Chip><Chip selected>Selected</Chip><Chip icon={Zap} selected removable>{t('search.eyadti')}</Chip></div>
        <div className="flex flex-wrap gap-2"><Badge tone="online" dot>{t('badges.onlineNow')}</Badge><Badge tone="verified" icon={ShieldCheck}>{t('badges.verified')}</Badge><Badge tone="new">{t('badges.new')}</Badge><Badge tone="eyadti" icon={Zap}>{t('badges.eyadti')}</Badge><Badge tone="warning">{t('status.pending_payment')}</Badge><Badge tone="danger">{t('status.cancelled')}</Badge><NotRecorded /></div>
        <div className="flex items-center gap-3"><Avatar name="Ahmed Saleh" size={32} /><Avatar name="منى فاروق" size={48} online /><Avatar name="Nour" size={64} /><RatingStars value={4.8} count="212" label="4.8" /><RatingStars value={stars} onChange={setStars} label="rate" size={24} /></div>
      </Section>

      <Section title="Banner · EmptyState · ErrorState · Skeleton">
        <Banner tone="info" title="Info">{t('triage.disclaimer')}</Banner><Banner tone="warning" title="Warning">{t('booking.prepayNoShow')}</Banner><Banner tone="danger" title="Danger">{t('auth.otpLocked')}</Banner><Banner tone="success" title="Success">{t('booking.payAtClinicBody')}</Banner>
        <div className="grid gap-3 md:grid-cols-2"><Card><EmptyState title={t('appts.emptyUpcoming')} body={t('appts.emptyUpcomingBody')} action={<Button>{t('home.findDoctor')}</Button>} /></Card><Card><ErrorState onRetry={() => toast('retry')} /></Card></div>
        <Skeleton className="h-6 w-1/2" /><ListSkeleton rows={1} />
      </Section>

      <Section title="DoctorCard · AppointmentCard">
        <div className="grid gap-3 md:grid-cols-2"><DoctorCard d={doctors[0]!} href="#" /><DoctorCard d={doctors[1]!} href="#" /></div>
        <div className="flex gap-3 overflow-x-auto"><DoctorCard d={doctors[3]!} href="#" compact /><DoctorCard d={doctors[6]!} href="#" compact /></div>
        <div className="grid gap-3 md:grid-cols-2">{seedAppointmentsForGallery.slice(0, 4).map((a) => <AppointmentCard key={a.id} a={a} actions={<Button size="sm" variant="secondary">{t('appts.reschedule')}</Button>} />)}</div>
      </Section>

      <Section title="SlotPicker · StepProgress · PriceRow · PolicyBlock">
        <Card><SlotPicker doctor={doctors[0]!} type="virtual" value={slot} onChange={setSlot} /></Card>
        <StepProgress steps={['Type', 'Time', 'Summary', 'Pay']} current={1} />
        <Card><PriceRow label={t('booking.consultation')} value="350" /><PriceRow label={t('booking.discount')} value="−35" tone="success" /><PriceRow strong label={t('booking.total')} value="315" /></Card>
        <PolicyBlock defaultOpen />
      </Section>

      <Section title="PaymentMethodTile · FileUploadTile">
        <div className="space-y-2" role="radiogroup">{(['card', 'wallet', 'instapay', 'fawry'] as const).map((m) => <PaymentMethodTile key={m} icon={paymentIcons[m]} title={t(`payment.${m}`)} sub={t(`payment.${m}Sub`)} selected={pm === m} onClick={() => setPm(m)} />)}</div>
        <div className="grid gap-3 md:grid-cols-3">{(['idle', 'uploading', 'error'] as const).map((s) => <FileUploadTile key={s} state={s} error={s === 'error' ? t('prep.uploadFailed') : undefined} onPick={() => {}} labels={{ title: t('prep.uploads'), body: t('prep.uploadsBody'), camera: t('prep.camera'), files: t('prep.files'), uploading: t('prep.uploading') }} />)}</div>
      </Section>

      <Section title="TopBar · TabBar · LanguageToggle">
        <Card className="p-0"><TopBar title={t('appts.title')} back="#" end={<LanguageToggle />} /></Card>
        <div className="relative h-20 overflow-hidden rounded-card border border-border [&_nav]:!absolute [&_nav]:!flex"><TabBar /></div>
        <Card className="max-w-xs"><TabBar variant="side" /></Card>
      </Section>

      <Section title="Modal · BottomSheet · Toast · EmergencyBanner">
        <div className="flex flex-wrap gap-2"><Button variant="secondary" onClick={() => setModal(true)}>Modal</Button><Button variant="secondary" onClick={() => setSheet(true)}>BottomSheet</Button><Button variant="secondary" onClick={() => toast(t('common.copied'), 'success')}>Toast success</Button><Button variant="secondary" onClick={() => toast(t('booking.slotTaken'), 'error')}>Toast error</Button><Button variant="danger" onClick={() => setEm(true)}>EmergencyBanner</Button></div>
        <Modal open={modal} onClose={() => setModal(false)} title={t('cancel.title')} footer={<Button block onClick={() => setModal(false)}>{t('common.done')}</Button>}><p>{t('cancel.refundFull', { amount: '350' })}</p></Modal>
        <BottomSheet open={sheet} onClose={() => setSheet(false)} title={t('auth.signInRequired')}><p className="mb-3">{t('auth.signInRequiredBody')}</p><Button block icon={CalendarCheck}>{t('welcome.continuePhone')}</Button></BottomSheet>
        {em && <EmergencyBanner onBack={() => setEm(false)} />}
      </Section>
    </div>
  );
}

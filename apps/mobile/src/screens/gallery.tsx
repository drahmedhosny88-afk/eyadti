import { useState, type ReactNode } from 'react';
import { View } from 'react-native';
import { CalendarCheck, CloudOff, Heart, Search, ShieldCheck, Video, Zap } from 'lucide-react-native';
import { doctors } from '@eyadti/mocks';
import { useApp } from '@eyadti/core';
import type { Appointment } from '@eyadti/types';
import {
  Avatar, Badge, Banner, BottomSheet, Button, Checkbox, Chip, EmptyState, ErrorState, Gradient, IconTile, Input, Modal, OTPInput, PaymentMethodTile, PhoneInput, PriceRow, RatingStars, Select, Skeleton, StepProgress, T, Toggle, toast,
} from '@eyadti/ui-mobile';
import { AppointmentCard, DoctorCard, EmergencyBanner, FileUploadTile, LanguageToggle, ListSkeleton, NotRecorded, PolicyBlock, Screen, SlotPicker } from '@/components/domain';
import { paymentIcons } from './booking';
import { useT } from '@/lib/app';

function Sec({ title, children }: { title: string; children: ReactNode }) {
  return <View className="gap-3 border-t border-border pt-5"><T w="bold" locale="en" className="text-sm text-primary-700">{title}</T>{children}</View>;
}
const sampleAppt: Appointment = { id: 'g1', doctorId: 'd0', patientId: 'p1', type: 'virtual', status: 'confirmed', start: new Date(Date.now() + 3 * 3600e3).toISOString(), fee: 350, payAtClinic: false };

/** Component gallery — every mobile component and its variants (Brief §1 DoD, Storybook substitute) */
export function GalleryScreen() {
  const t = useT(); const theme = useApp((s) => s.theme);
  const [otp, setOtp] = useState('12'); const [chk, setChk] = useState(true); const [tog, setTog] = useState(true); const [stars, setStars] = useState(4);
  const [modal, setModal] = useState(false); const [sheet, setSheet] = useState(false); const [em, setEm] = useState(false); const [pm, setPm] = useState('card'); const [slot, setSlot] = useState<string>();
  const [sel, setSel] = useState('a'); const [phone, setPhone] = useState('');
  return (
    <View className="flex-1">
      <Screen back title={t('nav.gallery')} end={<View className="flex-row"><Button variant="ghost" size="sm" title={theme === 'dark' ? t('account.light') : t('account.dark')} onPress={() => useApp.getState().setTheme(theme === 'dark' ? 'light' : 'dark')} /><LanguageToggle /></View>}>
        <Sec title="Tokens · gradients & tiles">
          <View className="flex-row gap-2">{(['brand', 'hero', 'highlight'] as const).map((g) => <Gradient key={g} kind={g} style={{ flex: 1, height: 64, borderRadius: 16, padding: 8, justifyContent: 'flex-end' }}><T w="bold" locale="en" className="text-xs text-white">{g}</T></Gradient>)}</View>
          <View className="flex-row flex-wrap gap-3">{(['teal', 'blue', 'amber', 'rose', 'tealBlue'] as const).map((tone) => <IconTile key={tone} icon={Heart} tone={tone} />)}</View>
          <View><T w="extrabold" className="text-display">Display 32 / ٣٢</T><T w="extrabold" className="text-h1">H1 24</T><T w="extrabold" className="text-h2">H2 20</T><T>Body 16 — {t('brand.tagline')}</T><T className="text-sm">Small 14</T><T className="text-xs">XS 12</T></View>
        </Sec>
        <Sec title="Button">
          <View className="flex-row flex-wrap gap-2"><Button title="Primary" /><Button variant="secondary" title="Secondary" /><Button variant="ghost" title="Ghost" /><Button variant="danger" title="Danger" /><Button loading title="Loading" /><Button disabled title="Disabled" /><Button icon={Video} title={t('appts.join')} /><Button size="sm" title="Small" /><Button size="lg" title="Large" /></View>
          <Gradient kind="hero" style={{ borderRadius: 16, padding: 16, flexDirection: 'row', gap: 8 }}><Button variant="white" title="White" /><Button variant="outlineLight" title="Outline light" /></Gradient>
        </Sec>
        <Sec title="Input · PhoneInput · OTPInput · Select">
          <Input label={t('profile.name')} placeholder={t('profile.namePh')} icon={Search} />
          <Input label="Error" error={t('profile.nameRequired')} value="x" />
          <PhoneInput label={t('auth.phoneLabel')} value={phone} onChangeText={setPhone} />
          <OTPInput autoFocus={false} value={otp} onChange={setOtp} digitLabel={(n) => t('a11y.otpDigit', { n })} />
          <Select label={t('medical.bloodType')} value={sel} onChange={setSel} options={[{ value: 'a', label: 'A+' }, { value: 'b', label: 'B+' }, { value: 'o', label: 'O+' }]} />
        </Sec>
        <Sec title="Checkbox · Toggle · Chip · RatingStars">
          <Checkbox checked={chk} onChange={setChk} label={t('consent.checkbox')} />
          <Toggle value={tog} onChange={setTog} label={t('account.push')} />
          <View className="flex-row flex-wrap gap-2"><Chip label={t('search.onlineNow')} selected /><Chip label={t('search.eyadti')} icon={Zap} /><Chip label={t('visitType.virtualShort')} icon={Video} /></View>
          <RatingStars value={stars} onChange={setStars} size={28} label="rating" />
        </Sec>
        <Sec title="Badge · Avatar · Banner">
          <View className="flex-row flex-wrap gap-2"><Badge tone="online" dot label={t('badges.onlineNow')} /><Badge tone="verified" icon={ShieldCheck} label={t('badges.verified')} /><Badge tone="eyadti" icon={Zap} label={t('badges.eyadti')} /><Badge tone="new" label={t('badges.new')} /><Badge tone="danger" label="Danger" /><NotRecorded /></View>
          <View className="flex-row gap-3"><Avatar name="سارة محمود" size={56} online /><Avatar name="Ahmed Hassan" /><Avatar name="منى" size={36} /></View>
          {(['info', 'success', 'warning', 'danger'] as const).map((tone) => <Banner key={tone} tone={tone} title={tone} body={t('policy.timing')} />)}
        </Sec>
        <Sec title="StepProgress · PriceRow · PaymentMethodTile · PolicyBlock">
          <StepProgress total={4} current={1} label="2/4" />
          <View><PriceRow label={t('booking.consultation')} value="350" /><PriceRow label={t('booking.discount')} value="−35" success /><PriceRow strong label={t('booking.total')} value="315" /></View>
          {(['card', 'wallet', 'fawry'] as const).map((m) => <PaymentMethodTile key={m} icon={paymentIcons[m]} title={t(`payment.${m}`)} sub={t(`payment.${m}Sub`)} selected={pm === m} onPress={() => setPm(m)} />)}
          <PolicyBlock />
        </Sec>
        <Sec title="DoctorCard · AppointmentCard · SlotPicker">
          <DoctorCard d={doctors[0]!} /><DoctorCard d={doctors[1]!} compact />
          <AppointmentCard a={sampleAppt} />
          <SlotPicker doctor={doctors[0]!} type="virtual" value={slot} onChange={setSlot} />
        </Sec>
        <Sec title="FileUploadTile">
          <FileUploadTile state="idle" onCamera={() => {}} onFile={() => {}} />
          <FileUploadTile state="error" error={t('prep.permissionDenied')} onCamera={() => {}} onFile={() => {}} />
        </Sec>
        <Sec title="States · Skeleton · Empty · Error">
          <ListSkeleton rows={1} /><Skeleton className="h-6 w-1/2" />
          <EmptyState icon={CalendarCheck} title={t('appts.emptyUpcoming')} body={t('appts.emptyUpcomingBody')} />
          <ErrorState icon={CloudOff} title={t('states.errorTitle')} body={t('states.errorBody')} retry={t('common.retry')} onRetry={() => {}} />
        </Sec>
        <Sec title="Overlays · Toast · EmergencyBanner">
          <View className="flex-row flex-wrap gap-2"><Button variant="secondary" title="Modal" onPress={() => setModal(true)} /><Button variant="secondary" title="BottomSheet" onPress={() => setSheet(true)} /><Button variant="secondary" title="Toast" onPress={() => toast(t('common.done'), 'success')} /><Button variant="danger" title="Emergency" onPress={() => setEm(true)} /></View>
        </Sec>
        <Modal open={modal} onClose={() => setModal(false)} title={t('cancel.title')} closeLabel={t('a11y.close')} footer={<Button block title={t('common.confirm')} onPress={() => setModal(false)} />}><T>{t('policy.timing')}</T></Modal>
        <BottomSheet open={sheet} onClose={() => setSheet(false)} title={t('common.filters')} closeLabel={t('a11y.close')}><T>{t('search.emptyBody')}</T></BottomSheet>
      </Screen>
      {em ? <EmergencyBanner onBack={() => setEm(false)} /> : null}
    </View>
  );
}

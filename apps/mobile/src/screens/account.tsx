import { useState, type ReactNode } from 'react';
import { Linking, Pressable, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Bell, ChevronRight, ClipboardList, CreditCard, FileCheck2, FlaskConical, Globe, Hash, HelpCircle, LayoutGrid, LogOut, MessageCircle, Moon, Plus, ScrollText, Shield, Trash2, User, Users, type LucideIcon } from 'lucide-react-native';
import { api, resetMockState, scenario, setScenario } from '@eyadti/mocks';
import { policyConfig, useApp } from '@eyadti/core';
import { Avatar, Banner, Button, Card, DirIcon, Input, Modal, T, Toggle, colors, toast } from '@eyadti/ui-mobile';
import { RequireAuth, Screen } from '@/components/domain';
import { useFmt, useT } from '@/lib/app';
import { FamilyEditor, MedicalForm } from './onboarding';

const SITE = 'https://eyadti.example';

function Row({ icon: I, label, value, danger, onPress }: { icon: LucideIcon; label: string; value?: string; danger?: boolean; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={value ? `${label}: ${value}` : label} className="min-h-[56px] flex-row items-center gap-3 px-4">
      <View className={`h-9 w-9 items-center justify-center rounded-lg ${danger ? 'bg-danger-50' : 'bg-primary-50'}`}><I size={18} color={danger ? colors.danger[600] : colors.primary[700]} /></View>
      <T w="semibold" className={`flex-1 ${danger ? 'text-danger' : ''}`}>{label}</T>
      {value ? <T className="text-sm text-ink-500">{value}</T> : null}
      {!danger ? <DirIcon icon={ChevronRight} size={16} color={colors.ink[400]} /> : null}
    </Pressable>
  );
}
function Group({ children }: { children: ReactNode }) { return <View className="overflow-hidden rounded-card border border-border bg-surface">{children}</View>; }
const Sep = () => <View className="ms-16 h-px bg-border" />;

export function AccountScreen() {
  const t = useT(); const locale = useApp((s) => s.locale); const digits = useApp((s) => s.digits); const theme = useApp((s) => s.theme);
  const me = useQuery({ queryKey: ['me'], queryFn: api.getMe });
  const [del, setDel] = useState(false);
  const web = (p: string) => Linking.openURL(`${SITE}${locale === 'en' ? '/en' : ''}${p}`);
  const go = (p: string) => () => router.push(p as never);
  return (
    <RequireAuth>
      <Screen title={t('account.title')}>
        {me.data ? <Card className="flex-row items-center gap-3"><Avatar gender={me.data.gender} name={me.data.name} size={56} /><View><T w="extrabold" className="text-h2">{me.data.name}</T><T className="text-sm text-ink-500" style={{ writingDirection: 'ltr' }}>{me.data.phone}</T></View></Card> : null}
        <Group>
          <Row icon={User} label={t('account.personal')} onPress={go('/account/personal')} /><Sep />
          <Row icon={ClipboardList} label={t('account.medical')} onPress={go('/account/medical')} /><Sep />
          <Row icon={Users} label={t('account.family')} value={me.data ? String(me.data.familyMembers.length) : undefined} onPress={go('/account/family')} /><Sep />
          <Row icon={CreditCard} label={t('account.payments')} onPress={go('/account/payments')} /><Sep />
          <Row icon={Bell} label={t('account.notifications')} onPress={go('/account/notifications')} />
        </Group>
        <Group>
          <Row icon={Globe} label={t('account.language')} value={locale === 'ar' ? 'العربية' : 'English'} onPress={() => useApp.getState().setLocale(locale === 'ar' ? 'en' : 'ar')} /><Sep />
          <Row icon={Hash} label={t('account.digits')} value={digits === 'arabic' ? '٠١٢' : '012'} onPress={() => useApp.getState().setDigits(digits === 'arabic' ? 'western' : 'arabic')} /><Sep />
          <Row icon={Moon} label={t('account.theme')} value={theme === 'dark' ? t('account.dark') : t('account.light')} onPress={() => useApp.getState().setTheme(theme === 'dark' ? 'light' : 'dark')} />
        </Group>
        <Group>
          <Row icon={HelpCircle} label={t('account.help')} onPress={() => web('/help')} /><Sep />
          <Row icon={MessageCircle} label={t('account.whatsapp')} onPress={() => Linking.openURL('https://wa.me/200000000000')} /><Sep />
          <Row icon={Shield} label={t('account.privacy')} onPress={() => web('/legal/privacy')} /><Sep />
          <Row icon={ScrollText} label={t('account.terms')} onPress={() => web('/legal/terms')} /><Sep />
          <Row icon={FileCheck2} label={t('account.consent')} onPress={go('/account/consent')} />
        </Group>
        <Group>
          <Row icon={FlaskConical} label={t('account.dev')} onPress={go('/account/dev')} /><Sep />
          <Row icon={LayoutGrid} label={t('nav.gallery')} onPress={go('/gallery')} />
        </Group>
        <Group>
          <Row icon={LogOut} label={t('account.logout')} danger onPress={() => { useApp.getState().signOut(); router.replace('/welcome'); }} /><Sep />
          <Row icon={Trash2} label={t('account.delete')} danger onPress={() => setDel(true)} />
        </Group>
        <Modal open={del} onClose={() => setDel(false)} title={t('account.delete')} closeLabel={t('a11y.close')}
          footer={<View className="flex-row gap-2"><View className="flex-1"><Button block variant="secondary" title={t('common.cancel')} onPress={() => setDel(false)} /></View><View className="flex-1"><Button block variant="danger" title={t('account.delete')} onPress={() => { setDel(false); useApp.getState().signOut(); useApp.setState({ onboarded: false }); router.replace('/welcome'); }} /></View></View>}>
          <Banner tone="danger" body={t('account.deleteConfirm')} />
        </Modal>
      </Screen>
    </RequireAuth>
  );
}

export function AccountSectionScreen() {
  const { section = '' } = useLocalSearchParams<{ section: string }>(); const t = useT(); const f = useFmt(); const qc = useQueryClient();
  const me = useQuery({ queryKey: ['me'], queryFn: api.getMe });
  const fulfil = useApp((s) => s.fulfilmentFlag); const locale = useApp((s) => s.locale);
  const [, force] = useState(0);
  const titles: Record<string, string> = { personal: t('account.personal'), medical: t('account.medical'), family: t('account.family'), payments: t('account.payments'), notifications: t('account.notifications'), consent: t('account.consent'), dev: t('dev.title') };
  const [notif, setNotif] = useState({ push: true, sms: true, promos: false });
  return (
    <RequireAuth>
      <Screen back title={titles[section]}>
        {section === 'personal' && me.data ? (
          <Card className="gap-4">
            <Input label={t('profile.name')} defaultValue={me.data.name} />
            <View style={{ direction: 'ltr' }}><Input label={t('auth.phoneLabel')} defaultValue={me.data.phone} editable={false} /></View>
            <Input label={t('profile.dob')} defaultValue={me.data.dob} placeholder="YYYY-MM-DD" />
            <Button title={t('common.save')} onPress={() => toast(t('common.save'), 'success')} />
          </Card>
        ) : null}
        {section === 'medical' ? <MedicalForm submitLabel={t('common.save')} onDone={() => toast(t('common.save'), 'success')} /> : null}
        {section === 'family' ? <FamilyEditor /> : null}
        {section === 'payments' ? (
          <>
            <Card className="flex-row items-center gap-3"><CreditCard size={24} color={colors.secondary[600]} /><View className="flex-1"><T w="bold" locale="en">Visa •••• 4242</T><T locale="en" className="text-xs text-ink-500">12/28</T></View><Button size="sm" variant="ghost" icon={Trash2} accessibilityLabel={t('common.remove')} /></Card>
            <Button block variant="secondary" icon={Plus} title={t('account.addCard')} onPress={() => toast(t('common.mocked'), 'info')} />
          </>
        ) : null}
        {section === 'notifications' ? (
          <Card className="px-4 py-1">
            <Toggle value={notif.push} onChange={(v) => setNotif({ ...notif, push: v })} label={t('account.push')} />
            <Toggle value={notif.sms} onChange={(v) => setNotif({ ...notif, sms: v })} label={t('account.smsWa')} />
            <Toggle value={notif.promos} onChange={(v) => setNotif({ ...notif, promos: v })} label={t('account.promos')} />
          </Card>
        ) : null}
        {section === 'consent' && me.data?.consent ? (
          <Card className="gap-2">
            <T w="bold">{t('consent.teleConsent')}</T>
            <T className="text-sm text-ink-500">{t('account.consentAccepted', { v: me.data.consent.version, date: f.date(me.data.consent.acceptedAt, 'd MMM yyyy') })}</T>
            <T className="text-xs text-ink-400">{t('consent.version', { v: policyConfig.consentVersion })}</T>
            <Button variant="ghost" title={t('consent.readFull')} onPress={() => Linking.openURL(`${SITE}${locale === 'en' ? '/en' : ''}/legal/consent`)} />
          </Card>
        ) : null}
        {section === 'dev' ? (
          <>
            <Banner tone="info" body={t('dev.body')} />
            <Card className="px-4 py-1">
              {([['networkError', 'networkError'], ['slotTakenNext', 'slotTaken'], ['paymentFailNext', 'paymentFail'], ['poorConnection', 'poorConnection'], ['doctorLate', 'doctorLate'], ['doctorNoShow', 'doctorNoShow']] as const).map(([k, l]) => (
                <Toggle key={k} value={scenario[k]} onChange={(v) => { setScenario(k, v); force((x) => x + 1); void qc.invalidateQueries(); }} label={t(`dev.${l}`)} />
              ))}
              <Toggle value={fulfil} onChange={(v) => useApp.getState().setFulfilmentFlag(v)} label={t('dev.fulfilment')} />
            </Card>
            <Button variant="secondary" title={t('dev.reset')} onPress={() => { resetMockState(); void qc.invalidateQueries(); toast(t('common.done'), 'success'); }} />
            <Button variant="ghost" icon={LayoutGrid} title={t('nav.gallery')} onPress={() => router.push('/gallery')} />
          </>
        ) : null}
      </Screen>
    </RequireAuth>
  );
}

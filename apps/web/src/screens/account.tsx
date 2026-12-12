'use client';
import { useState } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Bell, ChevronRight, CreditCard, FileCheck2, FlaskConical, Globe, HelpCircle, Languages, LogOut, Moon, Plus, ScrollText, Shield, Trash2, User, Users, ClipboardList, MessageCircle, Hash,
} from 'lucide-react';
import { api, resetMockState, scenario, setScenario } from '@eyadti/mocks';
import { policyConfig, useApp } from '@eyadti/core';
import { cn } from '@/lib/cn';
import { useFmt, useHref } from '@/lib/hooks';
import { useLang, useT } from '@/lib/providers';
import { Avatar, Banner, Button, Card, Input, Toggle } from '@/components/ui/primitives';
import { Modal } from '@/components/ui/overlays';
import { toast } from '@/components/ui/toast';
import { TopBar } from '@/components/domain';
import { RequireAuth } from '@/components/shell';
import { FamilyEditor, MedicalForm } from './onboarding';

function Row({ icon: I, label, href, value, danger, onClick }: { icon: typeof User; label: string; href?: string; value?: string; danger?: boolean; onClick?: () => void }) {
  const inner = (
    <>
      <span className={cn('flex h-9 w-9 flex-none items-center justify-center rounded-lg', danger ? 'bg-danger-50 text-danger' : 'bg-primary-50 text-primary-700 dark:bg-primary-600/15 dark:text-primary-300')}><I className="h-[18px] w-[18px]" aria-hidden /></span>
      <span className={cn('flex-1 font-semibold', danger && 'text-danger')}>{label}</span>
      {value && <span className="text-sm text-ink-500">{value}</span>}
      {!danger && <ChevronRight className="rtl-flip h-4 w-4 text-ink-400" aria-hidden />}
    </>
  );
  const cls = 'flex min-h-[56px] w-full items-center gap-3 px-4 text-start hover:bg-bg-alt';
  return href ? <Link href={href} className={cls}>{inner}</Link> : <button onClick={onClick} className={cls}>{inner}</button>;
}
function Group({ children }: { children: React.ReactNode }) { return <div className="divide-y divide-border overflow-hidden rounded-card border border-border bg-surface">{children}</div>; }

export function AccountScreen() {
  const t = useT(); const href = useHref(); const lang = useLang(); const router = useRouter();
  const me = useQuery({ queryKey: ['me'], queryFn: api.getMe });
  const digits = useApp((s) => s.digits); const theme = useApp((s) => s.theme);
  const [del, setDel] = useState(false);
  const switchLang = () => { const p = window.location.pathname; window.location.href = lang === 'ar' ? `/en${p}` : p.replace(/^\/en/, '') || '/'; };
  return (
    <RequireAuth>
      <div className="space-y-5 px-4 md:px-0">
        <TopBar title={t('account.title')} />
        {me.data && <Card className="flex items-center gap-3"><Avatar gender={me.data.gender} name={me.data.name} size={56} /><div><p className="text-h2">{me.data.name}</p><p className="text-sm text-ink-500" dir="ltr">{me.data.phone}</p></div></Card>}
        <Group>
          <Row icon={User} label={t('account.personal')} href={href('/app/account/personal')} />
          <Row icon={ClipboardList} label={t('account.medical')} href={href('/app/account/medical')} />
          <Row icon={Users} label={t('account.family')} href={href('/app/account/family')} value={me.data ? String(me.data.familyMembers.length) : undefined} />
          <Row icon={CreditCard} label={t('account.payments')} href={href('/app/account/payments')} />
          <Row icon={Bell} label={t('account.notifications')} href={href('/app/account/notifications')} />
        </Group>
        <Group>
          <Row icon={Globe} label={t('account.language')} value={lang === 'ar' ? 'العربية' : 'English'} onClick={switchLang} />
          <Row icon={Hash} label={t('account.digits')} value={digits === 'arabic' ? '٠١٢' : '012'} onClick={() => useApp.getState().setDigits(digits === 'arabic' ? 'western' : 'arabic')} />
          <Row icon={Moon} label={t('account.theme')} value={theme === 'dark' ? t('account.dark') : t('account.light')} onClick={() => useApp.getState().setTheme(theme === 'dark' ? 'light' : 'dark')} />
        </Group>
        <Group>
          <Row icon={HelpCircle} label={t('account.help')} href={href('/help')} />
          <Row icon={MessageCircle} label={t('account.whatsapp')} href="https://wa.me/200000000000" />
          <Row icon={Shield} label={t('account.privacy')} href={href('/legal/privacy')} />
          <Row icon={ScrollText} label={t('account.terms')} href={href('/legal/terms')} />
          <Row icon={FileCheck2} label={t('account.consent')} href={href('/app/account/consent')} />
        </Group>
        <Group>
          <Row icon={FlaskConical} label={t('account.dev')} href={href('/app/account/dev')} />
        </Group>
        <Group>
          <Row icon={LogOut} label={t('account.logout')} danger onClick={() => { useApp.getState().signOut(); router.push(href('/app/welcome')); }} />
          <Row icon={Trash2} label={t('account.delete')} danger onClick={() => setDel(true)} />
        </Group>
        <Modal open={del} onClose={() => setDel(false)} title={t('account.delete')} closeLabel={t('a11y.close')}
          footer={<div className="flex gap-2"><Button variant="secondary" className="flex-1" onClick={() => setDel(false)}>{t('common.cancel')}</Button><Button variant="danger" className="flex-1" onClick={() => { useApp.getState().signOut(); useApp.setState({ onboarded: false }); router.push(href('/app/welcome')); }}>{t('account.delete')}</Button></div>}>
          <Banner tone="danger">{t('account.deleteConfirm')}</Banner>
        </Modal>
      </div>
    </RequireAuth>
  );
}

export function AccountSectionScreen() {
  const { section } = useParams<{ section: string }>(); const t = useT(); const f = useFmt(); const href = useHref(); const qc = useQueryClient();
  const me = useQuery({ queryKey: ['me'], queryFn: api.getMe });
  const fulfil = useApp((s) => s.fulfilmentFlag);
  const [, force] = useState(0);
  const titles: Record<string, string> = { personal: t('account.personal'), medical: t('account.medical'), family: t('account.family'), payments: t('account.payments'), notifications: t('account.notifications'), consent: t('account.consent'), dev: t('dev.title') };
  const [notif, setNotif] = useState({ push: true, sms: true, promos: false });
  return (
    <RequireAuth>
      <div className="px-4 md:px-0">
        <TopBar back={href('/app/account')} title={titles[section]} />
        <div className="mx-auto max-w-xl space-y-4 pt-2">
          {section === 'personal' && me.data && (
            <Card className="space-y-4">
              <Input label={t('profile.name')} defaultValue={me.data.name} />
              <Input label={t('auth.phoneLabel')} defaultValue={me.data.phone} dir="ltr" disabled />
              <Input type="date" label={t('profile.dob')} defaultValue={me.data.dob} />
              <Button onClick={() => toast(t('common.save'), 'success')}>{t('common.save')}</Button>
            </Card>
          )}
          {section === 'medical' && <MedicalForm submitLabel={t('common.save')} onDone={() => toast(t('common.save'), 'success')} />}
          {section === 'family' && <FamilyEditor />}
          {section === 'payments' && (
            <>
              <Card className="flex items-center gap-3"><CreditCard className="h-6 w-6 text-secondary-600" aria-hidden /><div className="flex-1"><p className="font-bold" dir="ltr">Visa •••• 4242</p><p className="text-xs text-ink-500" dir="ltr">12/28</p></div><Button size="sm" variant="ghost" icon={Trash2} aria-label={t('common.remove')} /></Card>
              <Button block variant="secondary" icon={Plus}>{t('account.addCard')}</Button>
            </>
          )}
          {section === 'notifications' && (
            <Card className="divide-y divide-border p-0 px-4">
              <Toggle checked={notif.push} onChange={(v) => setNotif({ ...notif, push: v })} label={t('account.push')} />
              <Toggle checked={notif.sms} onChange={(v) => setNotif({ ...notif, sms: v })} label={t('account.smsWa')} />
              <Toggle checked={notif.promos} onChange={(v) => setNotif({ ...notif, promos: v })} label={t('account.promos')} />
            </Card>
          )}
          {section === 'consent' && me.data?.consent && (
            <Card className="space-y-2">
              <p className="font-bold">{t('consent.teleConsent')}</p>
              <p className="text-sm text-ink-500">{t('account.consentAccepted', { v: me.data.consent.version, date: f.date(me.data.consent.acceptedAt, 'd MMM yyyy') })}</p>
              <p className="text-xs text-ink-400">{t('consent.version', { v: policyConfig.consentVersion })}</p>
              <Link href={href('/legal/consent')} className="inline-flex min-h-[44px] items-center font-semibold text-cyan-700">{t('consent.readFull')}</Link>
            </Card>
          )}
          {section === 'dev' && (
            <>
              <Banner tone="info">{t('dev.body')}</Banner>
              <Card className="divide-y divide-border p-0 px-4">
                {([['networkError', 'networkError'], ['slotTakenNext', 'slotTaken'], ['paymentFailNext', 'paymentFail'], ['poorConnection', 'poorConnection'], ['doctorLate', 'doctorLate'], ['doctorNoShow', 'doctorNoShow']] as const).map(([k, l]) => (
                  <Toggle key={k} checked={scenario[k] as boolean} onChange={(v) => { setScenario(k, v); force((x) => x + 1); qc.invalidateQueries(); }} label={t(`dev.${l}`)} />
                ))}
                <Toggle checked={fulfil} onChange={(v) => useApp.getState().setFulfilmentFlag(v)} label={t('dev.fulfilment')} />
              </Card>
              <Button variant="secondary" onClick={() => { resetMockState(); qc.invalidateQueries(); toast(t('common.done'), 'success'); }}>{t('dev.reset')}</Button>
              <Link href={href('/gallery')} className="block font-semibold text-cyan-700">{t('nav.gallery')} →</Link>
            </>
          )}
        </div>
      </div>
    </RequireAuth>
  );
}

export { Languages };

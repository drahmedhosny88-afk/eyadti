import type { Metadata } from 'next';
import { ChevronDown, CreditCard, Landmark, MessageCircle, Receipt, Smartphone } from 'lucide-react';
import { asLocale, getT } from '@/lib/i18n-server';
import { SiteFooter, SiteHeader } from '@/components/site/chrome';
import { IconTile } from '@/components/ui/static';

export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }): Promise<Metadata> { const t = getT(asLocale((await params).lang)); return { title: t('web.help.title') }; }
export default async function Help({ params }: { params: Promise<{ lang: string }> }) {
  const lang = asLocale((await params).lang); const t = getT(lang);
  return (
    <>
      <SiteHeader lang={lang} />
      <main id="main" className="mx-auto max-w-4xl space-y-12 px-4 py-12 md:px-6">
        <h1 className="text-[32px]">{t('web.help.title')}</h1>
        <section><h2 className="text-h1">{t('web.faq.title')}</h2>
          <div className="mt-4 space-y-3">{[1, 2, 3, 4, 5, 6].map((n) => (
            <details key={n} className="group rounded-card border border-border bg-surface px-5"><summary className="flex min-h-[60px] cursor-pointer list-none items-center justify-between gap-3 font-bold">{t(`web.faq.q${n}`)}<ChevronDown className="h-5 w-5 text-ink-400 group-open:rotate-180" aria-hidden /></summary><p className="pb-5 text-ink-500">{t(`web.faq.a${n}`)}</p></details>
          ))}</div></section>
        <section id="payments"><h2 className="text-h1">{t('web.help.payments')}</h2>
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            {([[CreditCard, 'blue', 'payment.card', 'payment.cardSub'], [Smartphone, 'teal', 'payment.wallet', 'payment.walletSub'], [Landmark, 'tealBlue', 'payment.instapay', 'payment.instapaySub'], [Receipt, 'amber', 'payment.fawry', 'payment.fawrySub']] as const).map(([I, tone, k, s]) => (
              <div key={k} className="flex items-center gap-3 rounded-card border border-border bg-surface p-4"><IconTile icon={I} tone={tone} size={44} /><div><p className="font-bold">{t(k)}</p><p className="text-sm text-ink-500">{t(s)}</p></div></div>
            ))}
          </div></section>
        <section id="refunds"><h2 className="text-h1">{t('web.help.refunds')}</h2>
          <ul className="mt-4 space-y-2 rounded-card border border-border bg-surface p-5">{['full24', 'less24', 'noShow', 'doctor', 'tech', 'timing'].map((k) => <li key={k} className="flex gap-2 text-ink-700 dark:text-ink-500"><span className="text-primary-600">✓</span>{t(`policy.${k}`)}</li>)}</ul></section>
        <section className="rounded-3xl bg-gradient-brand p-8 text-white"><h2 className="text-h1">{t('web.help.contact')}</h2><p className="mt-1 text-white/85">{t('web.help.contactBody')}</p>
          <a href="https://wa.me/200000000000" className="mt-5 inline-flex min-h-[48px] items-center gap-2 rounded-button bg-white px-5 font-bold text-ink-900"><MessageCircle className="h-5 w-5" aria-hidden />{t('account.whatsapp')}</a></section>
      </main>
      <SiteFooter lang={lang} />
    </>
  );
}

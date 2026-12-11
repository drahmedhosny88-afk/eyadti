import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { AlertTriangle } from 'lucide-react';
import { asLocale, getT, lp } from '@/lib/i18n-server';
import { SiteFooter, SiteHeader } from '@/components/site/chrome';

const docs = ['privacy', 'terms', 'consent', 'refund'] as const;
export function generateStaticParams() { return docs.flatMap((d) => [{ lang: 'ar', doc: d }, { lang: 'en', doc: d }]); }
export async function generateMetadata({ params }: { params: Promise<{ lang: string; doc: string }> }): Promise<Metadata> { const p = await params; const t = getT(asLocale(p.lang)); return { title: t(`web.legal.${p.doc}`), robots: { index: false } }; }

/** Placeholder legal texts — LEGAL REVIEW REQUIRED (Brief §7.1, §11, §13.2) */
const lorem = {
  ar: ['هذا نص مؤقت لأغراض التصميم فقط ولا يمثل الصياغة القانونية النهائية.', 'يُوضَّح هنا نطاق جمع البيانات الشخصية والصحية، والغرض من معالجتها، ومدة الاحتفاظ بها، وحقوق صاحب البيانات وفقًا للقانون رقم ١٥١ لسنة ٢٠٢٠.', 'يُوضَّح هنا أيضًا دور الطبيب والمنصة، وحدود الاستشارة عن بُعد، وآلية إصدار الروشتات الإلكترونية من نظام عيادتي للعيادة.'],
  en: ['This is placeholder text for design purposes only and is not the final legal wording.', 'This section will describe what personal and health data is collected, why it is processed, how long it is kept, and data-subject rights under Law No. 151 of 2020.', 'It will also describe the roles of the doctor and the platform, the limits of tele-consultation, and how e-prescriptions are issued via the Eyadti clinic system.'],
};
export default async function Legal({ params }: { params: Promise<{ lang: string; doc: string }> }) {
  const p = await params; const lang = asLocale(p.lang); const t = getT(lang);
  if (!(docs as readonly string[]).includes(p.doc)) notFound();
  return (
    <>
      <SiteHeader lang={lang} />
      <main id="main" className="mx-auto grid max-w-5xl gap-8 px-4 py-12 md:grid-cols-[200px_1fr] md:px-6">
        <nav aria-label={t('web.footer.legal')} className="space-y-1">{docs.map((d) => <Link key={d} href={lp(lang, `/legal/${d}`)} aria-current={d === p.doc ? 'page' : undefined} className={`block min-h-[44px] rounded-lg px-3 py-2.5 text-sm font-semibold ${d === p.doc ? 'bg-primary-50 text-primary-700' : 'text-ink-500 hover:bg-bg-alt'}`}>{t(`web.legal.${d}`)}</Link>)}</nav>
        <article>
          <div role="note" className="mb-6 flex gap-3 rounded-xl border-2 border-warning bg-warning-50 p-4 text-warning-700"><AlertTriangle className="h-6 w-6 flex-none" aria-hidden /><div><p className="font-extrabold tracking-wide">{t('web.legal.review')}</p><p className="text-sm">{t('web.legal.reviewBody')}</p></div></div>
          <h1 className="text-[32px]">{t(`web.legal.${p.doc}`)}</h1>
          <p className="mt-1 text-sm text-ink-500">{t('web.legal.updated', { date: '2026-12-01' })}</p>
          {p.doc === 'refund' ? (
            <ul className="mt-6 space-y-3">{['full24', 'less24', 'noShow', 'doctor', 'tech', 'timing'].map((k) => <li key={k} className="rounded-xl border border-border bg-surface p-4">{t(`policy.${k}`)}</li>)}</ul>
          ) : [1, 2, 3].map((s) => (
            <section key={s} className="mt-8"><h2 className="text-h2">{s}. {t(`web.legal.${p.doc}`)} — §{s}</h2>{lorem[lang].map((para, i) => <p key={i} className="mt-3 leading-relaxed text-ink-700 dark:text-ink-500">{para}</p>)}</section>
          ))}
        </article>
      </main>
      <SiteFooter lang={lang} />
    </>
  );
}

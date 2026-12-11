import type { Metadata } from 'next';
import { QRCodeSVG } from 'qrcode.react';
import { asLocale, getT } from '@/lib/i18n-server';
import { SiteFooter, SiteHeader, StoreBadges } from '@/components/site/chrome';

export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }): Promise<Metadata> { const t = getT(asLocale((await params).lang)); return { title: t('web.download.title') }; }
export default async function Download({ params }: { params: Promise<{ lang: string }> }) {
  const lang = asLocale((await params).lang); const t = getT(lang);
  return (
    <>
      <SiteHeader lang={lang} dark />
      <main id="main" className="flex min-h-[80vh] items-center bg-gradient-hero px-4 pb-16 pt-28 text-white">
        <div className="mx-auto flex max-w-4xl flex-wrap items-center justify-between gap-10">
          <div className="max-w-md"><h1 className="text-[40px] font-extrabold">{t('web.download.title')}</h1><p className="mt-3 text-lg text-white/80">{t('web.download.body')}</p><div className="mt-8"><StoreBadges lang={lang} light /></div></div>
          <div className="glass rounded-3xl p-6 text-center"><div className="rounded-2xl bg-white p-4"><QRCodeSVG value="https://eyadti.app/download" size={180} /></div><p className="mt-3 text-white/80">{t('web.app.scan')}</p></div>
        </div>
      </main>
      <SiteFooter lang={lang} />
    </>
  );
}

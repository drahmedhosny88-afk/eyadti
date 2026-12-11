import type { Metadata } from 'next';
import '@fontsource/cairo/400.css'; import '@fontsource/cairo/600.css'; import '@fontsource/cairo/700.css'; import '@fontsource/cairo/800.css';
import '@fontsource/plus-jakarta-sans/400.css'; import '@fontsource/plus-jakarta-sans/600.css'; import '@fontsource/plus-jakarta-sans/700.css'; import '@fontsource/plus-jakarta-sans/800.css';
import '../globals.css';
import { dir } from '@eyadti/i18n';
import { Providers } from '@/lib/providers';
import { asLocale, getT } from '@/lib/i18n-server';

export function generateStaticParams() { return [{ lang: 'ar' }, { lang: 'en' }]; }

export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }): Promise<Metadata> {
  const lang = asLocale((await params).lang); const t = getT(lang);
  return {
    title: { default: t('web.seo.homeTitle'), template: `%s | ${t('brand.name')}` }, description: t('web.seo.homeDesc'),
    alternates: { languages: { ar: '/', en: '/en' } },
  };
}

export default async function RootLayout({ children, params }: { children: React.ReactNode; params: Promise<{ lang: string }> }) {
  const lang = asLocale((await params).lang);
  return (
    <html lang={lang} dir={dir(lang)} suppressHydrationWarning>
      <body>
        <Providers lang={lang}>{children}</Providers>
      </body>
    </html>
  );
}

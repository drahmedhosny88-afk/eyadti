import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { api, doctors } from '@eyadti/mocks';
import { asLocale, getT } from '@/lib/i18n-server';
import { SiteFooter, SiteHeader } from '@/components/site/chrome';
import { PublicDoctor } from '@/components/site/public-doctor';

export function generateStaticParams() { return doctors.flatMap((d) => [{ lang: 'ar', slug: d.slug }, { lang: 'en', slug: d.slug }]); }

export async function generateMetadata({ params }: { params: Promise<{ lang: string; slug: string }> }): Promise<Metadata> {
  const p = await params; const lang = asLocale(p.lang); const t = getT(lang);
  const d = doctors.find((x) => x.slug === p.slug); if (!d) return {};
  return { title: `${d.name[lang]} — ${t(`specialty.${d.specialty}`)}`, description: `${t(`specialty.${d.specialty}`)} · ${d.clinic ? t(`area.${d.clinic.area}`) : ''}. ${t('web.seo.homeDesc')}`,
    alternates: { languages: { ar: `/doctors/${d.slug}`, en: `/en/doctors/${d.slug}` } } };
}

export default async function DoctorPage({ params }: { params: Promise<{ lang: string; slug: string }> }) {
  const p = await params; const lang = asLocale(p.lang);
  const d = await api.getDoctor(p.slug).catch(() => null); if (!d) notFound();
  const t = getT(lang);
  // Physician structured data (Brief §7.1)
  const ld = {
    '@context': 'https://schema.org', '@type': 'Physician', name: d.name[lang], medicalSpecialty: t(`specialty.${d.specialty}`),
    ...(d.syndicateNo ? { identifier: d.syndicateNo } : {}),
    ...(d.reviewsCount > 0 ? { aggregateRating: { '@type': 'AggregateRating', ratingValue: d.rating, reviewCount: d.reviewsCount } } : {}),
    priceRange: `${d.currency ?? 'EGP'} ${Math.min(d.fees.virtual ?? 1e9, d.fees.physical ?? 1e9)}–${Math.max(d.fees.virtual ?? 0, d.fees.physical ?? 0)}`,
    ...(d.clinic ? { address: { '@type': 'PostalAddress', addressRegion: d.clinic.address[lang], addressLocality: t(`area.${d.clinic.area}`), addressCountry: 'EG' }, geo: { '@type': 'GeoCoordinates', latitude: d.clinic.lat, longitude: d.clinic.lng } } : {}),
    availableService: [d.fees.virtual != null && { '@type': 'MedicalProcedure', name: t('visitType.virtual') }, d.fees.physical != null && { '@type': 'MedicalProcedure', name: t('visitType.physical') }].filter(Boolean),
  };
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld) }} />
      <SiteHeader lang={lang} />
      <main id="main" className="mx-auto max-w-6xl px-4 py-8 md:px-6"><PublicDoctor d={d} /></main>
      <SiteFooter lang={lang} />
    </>
  );
}

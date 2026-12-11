import Link from 'next/link';
export default function NotFound() {
  return <main className="flex min-h-screen flex-col items-center justify-center gap-4 p-6 text-center"><p className="text-display text-primary-600">404</p><h1 className="text-h1">مش لاقيين الصفحة دي · Page not found</h1><Link href="/" className="inline-flex min-h-[44px] items-center rounded-button bg-gradient-brand px-5 font-bold text-white">عيادتي · Eyadti</Link></main>;
}

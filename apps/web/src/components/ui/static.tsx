import type { ReactNode } from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import type { LucideIcon } from 'lucide-react';
import { cn } from '@/lib/cn';

/* Server-safe primitives (no hooks) — usable from server and client components. */
/* ───────── Badge ───────── */
const badge = cva('inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap', {
  variants: { tone: {
    online: 'bg-success-50 text-success-700', verified: 'bg-secondary-50 text-secondary-700', new: 'bg-warning-50 text-warning-700',
    eyadti: 'bg-primary-50 text-primary-700', neutral: 'bg-bg-alt text-ink-700 dark:text-ink-500', danger: 'bg-danger-50 text-danger-700',
    dark: 'bg-white/10 text-primary-100 border border-white/10', warning: 'bg-warning-50 text-warning-700', success: 'bg-success-50 text-success-700',
  } }, defaultVariants: { tone: 'neutral' },
});
export function Badge({ tone, icon: I, children, className, dot }: VariantProps<typeof badge> & { icon?: LucideIcon; children: ReactNode; className?: string; dot?: boolean }) {
  return <span className={cn(badge({ tone }), className)}>{dot && <span className="h-1.5 w-1.5 rounded-full bg-current" aria-hidden />}{I && <I className="h-3.5 w-3.5" aria-hidden />}{children}</span>;
}

/* ───────── Avatar ───────── */
const avatarGrads = ['bg-tile-teal', 'bg-tile-blue', 'bg-tile-tealBlue', 'bg-tile-amber', 'bg-tile-rose'];
/** Person silhouette (no initials): woman / man / neutral */
export function PersonGlyph({ gender, size }: { gender?: 'male' | 'female'; size: number }) {
  return (
    <svg viewBox="0 0 64 64" width={size} height={size} aria-hidden>
      {gender === 'female' && <path d="M17 30c0-11 6.5-18 15-18s15 7 15 18v13c-4 2-9 2-12 0H29c-3 2-8 2-12 0z" fill="rgba(255,255,255,.55)" />}
      <circle cx="32" cy="27" r={gender === 'female' ? 10 : 11} fill="#fff" />
      {gender === 'male' && <path d="M21 25c0-8 5-13 11-13s11 5 11 13c-2-4-6-6-11-6s-9 2-11 6z" fill="rgba(255,255,255,.55)" />}
      <path d={gender === 'female' ? 'M14 64c0-12 8-20 18-20s18 8 18 20z' : 'M11 64c0-12 9-21 21-21s21 9 21 21z'} fill="#fff" />
    </svg>
  );
}
export function Avatar({ name, size = 48, online, className, label, gender }: { name: string; size?: number; online?: boolean; className?: string; label?: string; gender?: 'male' | 'female' }) {
  const clean = name.replace(/^(Dr\.|د\.)\s*/, '');
  const g = avatarGrads[[...clean].reduce((a, c) => a + c.charCodeAt(0), 0) % avatarGrads.length];
  return (
    <span role="img" aria-label={label ?? name} className={cn('relative inline-flex flex-none items-end justify-center overflow-hidden rounded-full', g, className)} style={{ width: size, height: size }}>
      <PersonGlyph gender={gender} size={size} />
      {online && <span className="absolute bottom-0 end-0 h-3.5 w-3.5 rounded-full border-2 border-surface bg-success" aria-hidden />}
    </span>
  );
}

/* ───────── IconTile ───────── */
export type TileTone = 'teal' | 'blue' | 'amber' | 'rose' | 'tealBlue';
const tileCls: Record<TileTone, string> = { teal: 'bg-tile-teal', blue: 'bg-tile-blue', amber: 'bg-tile-amber', rose: 'bg-tile-rose', tealBlue: 'bg-tile-tealBlue' };
export function IconTile({ icon: I, tone = 'teal', size = 44, className }: { icon: LucideIcon; tone?: TileTone; size?: number; className?: string }) {
  return <span className={cn('inline-flex flex-none items-center justify-center rounded-xl text-white shadow-sm', tileCls[tone], className)} style={{ width: size, height: size }} aria-hidden><I style={{ width: size * 0.5, height: size * 0.5 }} /></span>;
}

/* ───────── Card ───────── */
export function Card({ className, children, as: As = 'div', ...p }: { className?: string; children: ReactNode; as?: 'div' | 'section' | 'article' } & Record<string, unknown>) {
  return <As className={cn('rounded-card border border-border bg-surface p-4 shadow-card', className)} {...p}>{children}</As>;
}

/* ───────── Logo ───────── */
export function Logo({ lang, light, compact }: { lang: 'ar' | 'en'; light?: boolean; compact?: boolean }) {
  return (
    <span className="inline-flex items-center gap-2.5">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/brand/eyadti-mark.png" alt="" width={48} height={48} className="h-12 w-12 rounded-full shadow-sm" aria-hidden />
      {!compact && <span className={cn('text-[20px] font-extrabold tracking-tight', light ? 'text-white' : lang === 'ar' ? 'text-[#E0861F]' : 'text-[#2F4F66]')}>{lang === 'ar' ? 'عيادتي' : 'Eyadti'}</span>}
    </span>
  );
}

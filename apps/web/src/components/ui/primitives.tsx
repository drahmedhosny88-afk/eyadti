'use client';
import { forwardRef, useId, useRef, type ButtonHTMLAttributes, type InputHTMLAttributes, type ReactNode, type SelectHTMLAttributes, type TextareaHTMLAttributes } from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { AlertCircle, AlertTriangle, Check, Info, Loader2, Star, type LucideIcon } from 'lucide-react';
import { cn } from '@/lib/cn';
export { Avatar, Badge, Card, IconTile, Logo, type TileTone } from './static';

/* ───────── Button ───────── */
const button = cva(
  'inline-flex items-center justify-center gap-2 rounded-button font-semibold transition select-none disabled:opacity-50 disabled:cursor-not-allowed min-h-[44px] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary-600/25',
  {
    variants: {
      variant: {
        primary: 'bg-gradient-brand text-white shadow-sm hover:brightness-110 active:brightness-95',
        secondary: 'bg-surface text-cyan-700 border border-border hover:bg-primary-50 active:bg-primary-100/40 dark:text-primary-300',
        ghost: 'text-cyan-700 hover:bg-primary-50 dark:text-primary-300 dark:hover:bg-white/5',
        danger: 'bg-danger text-white hover:bg-danger-700',
        outlineLight: 'border border-white/25 text-white hover:bg-white/10',
        white: 'bg-white text-ink-900 hover:bg-white/90',
      },
      size: { sm: 'px-3 text-sm min-h-[40px]', md: 'px-5 text-body', lg: 'px-6 text-body min-h-[52px]' },
      block: { true: 'w-full' },
    },
    defaultVariants: { variant: 'primary', size: 'md' },
  },
);
export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement>, VariantProps<typeof button> {
  loading?: boolean; icon?: LucideIcon; iconEnd?: LucideIcon; flipIcon?: boolean;
}
export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { className, variant, size, block, loading, icon: I, iconEnd: IE, flipIcon, children, disabled, ...p }, ref) {
  return (
    <button ref={ref} className={cn(button({ variant, size, block }), className)} disabled={disabled || loading} aria-busy={loading || undefined} {...p}>
      {loading ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : I ? <I className={cn('h-[18px] w-[18px]', flipIcon && 'rtl-flip')} aria-hidden /> : null}
      {children}
      {IE && !loading && <IE className={cn('h-[18px] w-[18px]', flipIcon !== false && 'rtl-flip')} aria-hidden />}
    </button>
  );
});
export const buttonClass = button;

/* ───────── Field wrapper ───────── */
export function Field({ label, error, hint, children, htmlFor, optional }: { label?: string; error?: string; hint?: string; children: ReactNode; htmlFor?: string; optional?: string }) {
  return (
    <div className="space-y-1.5">
      {label && <label htmlFor={htmlFor} className="block text-sm font-semibold text-ink-900">{label}{optional && <span className="ms-1 font-normal text-ink-500">({optional})</span>}</label>}
      {children}
      {error ? <p role="alert" className="flex items-center gap-1 text-xs font-medium text-danger"><AlertCircle className="h-3.5 w-3.5" aria-hidden />{error}</p>
        : hint ? <p className="text-xs text-ink-500">{hint}</p> : null}
    </div>
  );
}

const inputBase = 'w-full rounded-input border border-border bg-bg-alt px-3.5 min-h-[48px] text-body text-ink-900 placeholder:text-ink-400 outline-none transition focus:border-primary-600 focus:bg-surface focus:shadow-ring aria-[invalid=true]:border-danger';

/* ───────── Input ───────── */
export interface InputProps extends InputHTMLAttributes<HTMLInputElement> { icon?: LucideIcon; label?: string; error?: string; hint?: string; optional?: string; end?: ReactNode }
export const Input = forwardRef<HTMLInputElement, InputProps>(function Input({ icon: I, label, error, hint, className, id, optional, end, ...p }, ref) {
  const autoId = useId(); const iid = id ?? autoId;
  return (
    <Field label={label} error={error} hint={hint} htmlFor={iid} optional={optional}>
      <div className="relative">
        {I && <I className="pointer-events-none absolute start-3.5 top-1/2 h-[18px] w-[18px] -translate-y-1/2 text-ink-400" aria-hidden />}
        <input ref={ref} id={iid} aria-invalid={!!error || undefined} className={cn(inputBase, I && 'ps-10', end && 'pe-24', className)} {...p} />
        {end && <div className="absolute end-1.5 top-1/2 -translate-y-1/2">{end}</div>}
      </div>
    </Field>
  );
});

export const Textarea = forwardRef<HTMLTextAreaElement, TextareaHTMLAttributes<HTMLTextAreaElement> & { label?: string; error?: string }>(function Textarea({ label, error, className, id, ...p }, ref) {
  const autoId = useId(); const iid = id ?? autoId;
  return <Field label={label} error={error} htmlFor={iid}><textarea ref={ref} id={iid} className={cn(inputBase, 'min-h-[96px] py-3', className)} {...p} /></Field>;
});

/* ───────── Select ───────── */
export const Select = forwardRef<HTMLSelectElement, SelectHTMLAttributes<HTMLSelectElement> & { label?: string; error?: string; options: { value: string; label: string }[]; placeholder?: string }>(
  function Select({ label, error, options, placeholder, className, id, ...p }, ref) {
    const autoId = useId(); const iid = id ?? autoId;
    return (
      <Field label={label} error={error} htmlFor={iid}>
        <select ref={ref} id={iid} aria-invalid={!!error || undefined} className={cn(inputBase, 'appearance-none bg-[length:16px] bg-no-repeat pe-10', className)}
          style={{ backgroundImage: "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='%2394A3B8' stroke-width='2'%3E%3Cpath d='m6 9 6 6 6-6'/%3E%3C/svg%3E\")", backgroundPosition: 'var(--sel-pos, right 12px center)' }} {...p}>
          {placeholder && <option value="">{placeholder}</option>}
          {options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
        </select>
      </Field>
    );
  });

/* ───────── PhoneInput (+20) ───────── */
export const PhoneInput = forwardRef<HTMLInputElement, InputProps & { code?: string; flag?: string }>(function PhoneInput({ label, error, hint, id, className, code = '+20', flag = '🇪🇬', placeholder = '10 1234 5678', ...p }, ref) {
  const autoId = useId(); const iid = id ?? autoId;
  return (
    <Field label={label} error={error} hint={hint} htmlFor={iid}>
      <div dir="ltr" className={cn('flex items-stretch overflow-hidden rounded-input border border-border bg-bg-alt focus-within:border-primary-600 focus-within:bg-surface focus-within:shadow-ring', error && 'border-danger')}>
        <span className="flex items-center gap-1.5 border-e border-border px-3 text-body font-semibold text-ink-900"><span aria-hidden>{flag}</span>{code}</span>
        <input ref={ref} id={iid} type="tel" inputMode="numeric" autoComplete="tel-national" placeholder={placeholder} aria-invalid={!!error || undefined}
          className={cn('min-h-[48px] flex-1 bg-transparent px-3 text-body tracking-wide outline-none placeholder:text-ink-400', className)} {...p} />
      </div>
    </Field>
  );
});

/* ───────── OTPInput (6) ───────── */
export function OTPInput({ value, onChange, error, label, length = 6, digitLabel }: { value: string; onChange: (v: string) => void; error?: boolean; label: string; length?: number; digitLabel: (n: number) => string }) {
  const refs = useRef<(HTMLInputElement | null)[]>([]);
  const set = (i: number, ch: string) => {
    const arr = value.padEnd(length, ' ').split('');
    arr[i] = ch || ' ';
    onChange(arr.join('').replace(/\s+$/, ''));
  };
  return (
    <div role="group" aria-label={label} dir="ltr" className="flex justify-center gap-2">
      {Array.from({ length }).map((_, i) => (
        <input key={i} ref={(el) => { refs.current[i] = el; }} inputMode="numeric" autoComplete={i === 0 ? 'one-time-code' : 'off'} maxLength={1}
          aria-label={digitLabel(i + 1)} value={value[i]?.trim() ?? ''}
          onChange={(e) => { const d = e.target.value.replace(/\D/g, '').slice(-1); set(i, d); if (d) refs.current[i + 1]?.focus(); }}
          onKeyDown={(e) => { if (e.key === 'Backspace' && !value[i] && i > 0) refs.current[i - 1]?.focus(); }}
          onPaste={(e) => { const d = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, length); if (d) { e.preventDefault(); onChange(d); refs.current[Math.min(d.length, length - 1)]?.focus(); } }}
          className={cn('h-14 w-12 rounded-input border bg-bg-alt text-center text-h2 font-bold text-ink-900 outline-none transition focus:border-primary-600 focus:bg-surface focus:shadow-ring',
            error ? 'border-danger' : 'border-border')} />
      ))}
    </div>
  );
}

/* ───────── Checkbox / Toggle ───────── */
export function Checkbox({ checked, onChange, label, id }: { checked: boolean; onChange: (v: boolean) => void; label: ReactNode; id?: string }) {
  const autoId = useId(); const iid = id ?? autoId;
  return (
    <label htmlFor={iid} className="flex min-h-[44px] cursor-pointer items-start gap-3 text-sm text-ink-900">
      <span className="relative mt-0.5 flex-none">
        <input id={iid} type="checkbox" className="peer sr-only" checked={checked} onChange={(e) => onChange(e.target.checked)} />
        <span className={cn('flex h-6 w-6 items-center justify-center rounded-md border-2 transition peer-focus-visible:ring-4 peer-focus-visible:ring-primary-600/25', checked ? 'border-primary-600 bg-primary-600' : 'border-ink-400 bg-surface')}>
          {checked && <Check className="h-4 w-4 text-white" strokeWidth={3} aria-hidden />}
        </span>
      </span>
      <span className="leading-relaxed">{label}</span>
    </label>
  );
}
export function Toggle({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <button type="button" role="switch" aria-checked={checked} aria-label={label} onClick={() => onChange(!checked)}
      className="flex min-h-[44px] w-full items-center justify-between gap-3 text-start text-body">
      <span>{label}</span>
      <span className={cn('relative h-7 w-12 flex-none rounded-full transition', checked ? 'bg-primary-600' : 'bg-ink-400/50')}>
        <span className={cn('absolute top-0.5 h-6 w-6 rounded-full bg-white shadow transition-all', checked ? 'start-[22px]' : 'start-0.5')} />
      </span>
    </button>
  );
}

/* ───────── Chip / FilterChip ───────── */
export function Chip({ selected, children, onClick, icon: I, className, removable, ariaLabel }: { selected?: boolean; children: ReactNode; onClick?: () => void; icon?: LucideIcon; className?: string; removable?: boolean; ariaLabel?: string }) {
  return (
    <button type="button" onClick={onClick} aria-pressed={selected} aria-label={ariaLabel}
      className={cn('inline-flex min-h-[40px] flex-none items-center gap-1.5 whitespace-nowrap rounded-full border px-3.5 text-sm font-semibold transition',
        selected ? 'border-primary-600 bg-primary-50 text-primary-700 dark:bg-primary-600/15 dark:text-primary-300' : 'border-border bg-surface text-ink-700 hover:border-primary-300 dark:text-ink-900', className)}>
      {I && <I className="h-4 w-4" aria-hidden />}{children}{removable && selected && <span aria-hidden className="ms-0.5 text-base leading-none">×</span>}
    </button>
  );
}

/* ───────── Banner ───────── */
const bannerTone = {
  info: { cls: 'bg-secondary-50 border-secondary-100 text-secondary-700 dark:bg-secondary-600/10', I: Info },
  warning: { cls: 'bg-warning-50 border-warning/30 text-warning-700 dark:bg-warning/10', I: AlertTriangle },
  danger: { cls: 'bg-danger-50 border-danger/30 text-danger-700 dark:bg-danger/10', I: AlertCircle },
  success: { cls: 'bg-success-50 border-success/30 text-success-700 dark:bg-success/10', I: Check },
};
export function Banner({ tone = 'info', title, children, action, icon }: { tone?: keyof typeof bannerTone; title?: string; children?: ReactNode; action?: ReactNode; icon?: LucideIcon }) {
  const { cls, I } = bannerTone[tone]; const Ic = icon ?? I;
  return (
    <div role={tone === 'danger' ? 'alert' : 'status'} className={cn('flex items-start gap-3 rounded-xl border p-3.5 text-sm', cls)}>
      <Ic className="mt-0.5 h-5 w-5 flex-none" aria-hidden />
      <div className="flex-1 space-y-0.5">{title && <p className="font-bold">{title}</p>}{children && <div className="opacity-90">{children}</div>}</div>
      {action}
    </div>
  );
}

/* ───────── Skeleton ───────── */
export function Skeleton({ className }: { className?: string }) { return <div className={cn('skeleton rounded-lg', className)} aria-hidden />; }

/* ───────── RatingStars ───────── */
export function RatingStars({ value, onChange, size = 16, label, count }: { value: number; onChange?: (v: number) => void; size?: number; label: string; count?: string }) {
  if (!onChange) return (
    <span className="inline-flex items-center gap-1" aria-label={label} role="img">
      <Star className="fill-amber-400 text-amber-400" style={{ width: size, height: size }} aria-hidden />
      <span className="text-sm font-bold text-ink-900">{value.toFixed(1)}</span>{count && <span className="text-sm text-ink-500">({count})</span>}
    </span>
  );
  return (
    <div role="radiogroup" aria-label={label} className="flex gap-1" dir="ltr">
      {[1, 2, 3, 4, 5].map((n) => (
        <button key={n} type="button" role="radio" aria-checked={value === n} aria-label={`${n}`} onClick={() => onChange(n)} className="flex h-12 w-12 items-center justify-center rounded-lg hover:bg-bg-alt">
          <Star className={cn(n <= value ? 'fill-amber-400 text-amber-400' : 'text-ink-400')} style={{ width: size, height: size }} aria-hidden />
        </button>
      ))}
    </div>
  );
}


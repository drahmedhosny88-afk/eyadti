/**
 * Eyadti React Native component library (Brief §3.4) — NativeWind + design tokens.
 * Direction: the app root sets `direction: rtl|ltr`; use start/end classes everywhere.
 */
import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import {
  ActivityIndicator, Animated, Modal as RNModal, Pressable, ScrollView, Text, TextInput, View,
  type PressableProps, type StyleProp, type TextInputProps, type TextProps, type ViewStyle,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Svg, { Circle, Path } from 'react-native-svg';
import { AlertCircle, AlertTriangle, Check, CheckCircle2, ChevronDown, Info, Star, X, type LucideIcon } from 'lucide-react-native';
import { gradientStops, tiles, colors } from '@eyadti/tokens';

/* ───────── Direction / font context ───────── */
export interface UiCtx { rtl: boolean; locale: 'ar' | 'en'; dark: boolean }
const Ctx = createContext<UiCtx>({ rtl: true, locale: 'ar', dark: false });
export const UiProvider = Ctx.Provider;
export const useUi = () => useContext(Ctx);

type Weight = 'regular' | 'semibold' | 'bold' | 'extrabold';
const fam = {
  ar: { regular: 'Cairo_400Regular', semibold: 'Cairo_600SemiBold', bold: 'Cairo_700Bold', extrabold: 'Cairo_800ExtraBold' },
  en: { regular: 'PlusJakartaSans_400Regular', semibold: 'PlusJakartaSans_600SemiBold', bold: 'PlusJakartaSans_700Bold', extrabold: 'PlusJakartaSans_800ExtraBold' },
};
/** Text with locale-aware font family (Cairo first in Arabic) and weight */
export function T({ w = 'regular', className, style, locale: force, ...p }: TextProps & { w?: Weight; className?: string; locale?: 'ar' | 'en' }) {
  const ui = useUi(); const locale = force ?? ui.locale; const rtl = force ? force === 'ar' : ui.rtl;
  const hasColor = /(^|\s)text-(ink|white|primary|secondary|cyan|danger|success|warning|amber|\[#)/.test(className ?? '');
  return <Text {...p} className={`${hasColor ? '' : 'text-ink-900 '}${className ?? ''}`} style={[{ fontFamily: fam[locale][w], writingDirection: rtl ? 'rtl' : 'ltr', textAlign: 'auto', lineHeight: undefined }, style]} />;
}
export const H1 = (p: TextProps & { className?: string }) => <T w="extrabold" accessibilityRole="header" {...p} className={`text-h1 ${p.className ?? ''}`} />;
export const H2 = (p: TextProps & { className?: string }) => <T w="extrabold" accessibilityRole="header" {...p} className={`text-h2 ${p.className ?? ''}`} />;

/** Directional icon: mirrored in RTL (arrows, chevrons) */
export function DirIcon({ icon: I, size = 20, color }: { icon: LucideIcon; size?: number; color?: string }) {
  const { rtl } = useUi();
  return <View style={{ transform: [{ scaleX: rtl ? -1 : 1 }] }}><I size={size} color={color ?? colors.ink[900]} /></View>;
}

/* ───────── Gradient ───────── */
export function Gradient({ kind = 'brand', style, className, children }: { kind?: 'brand' | 'hero' | 'highlight'; style?: StyleProp<ViewStyle>; className?: string; children?: ReactNode }) {
  const g = gradientStops[kind];
  const angle = kind === 'hero' ? { start: { x: 0.2, y: 0 }, end: { x: 0.8, y: 1 } } : { start: { x: 0, y: 0.3 }, end: { x: 1, y: 0.7 } };
  return <LinearGradient colors={g.colors as [string, string, ...string[]]} locations={g.locations as [number, number, ...number[]]} {...angle} style={style} className={className}>{children}</LinearGradient>;
}

/* ───────── Button ───────── */
type BtnVariant = 'primary' | 'secondary' | 'ghost' | 'danger' | 'white' | 'outlineLight';
export function Button({ title, onPress, variant = 'primary', loading, disabled, icon: I, iconEnd: IE, size = 'md', block, className, accessibilityLabel }: {
  title?: string; onPress?: () => void; variant?: BtnVariant; loading?: boolean; disabled?: boolean; icon?: LucideIcon; iconEnd?: LucideIcon; size?: 'sm' | 'md' | 'lg'; block?: boolean; className?: string; accessibilityLabel?: string;
}) {
  const h = size === 'sm' ? 'min-h-[40px] px-3' : size === 'lg' ? 'min-h-[54px] px-6' : 'min-h-[48px] px-5';
  const fg = variant === 'primary' || variant === 'danger' || variant === 'outlineLight' ? '#fff' : variant === 'white' ? colors.ink[900] : colors.cyan[700];
  const box = { secondary: 'bg-surface border border-border', ghost: '', danger: 'bg-danger', white: 'bg-white', outlineLight: 'border border-white/30', primary: '' }[variant];
  const inner = (
    <View className={`flex-row items-center justify-center gap-2 rounded-button ${h} ${box}`}>
      {loading ? <ActivityIndicator color={fg} /> : I ? <I size={18} color={fg} /> : null}
      {title ? <T w="bold" style={{ color: fg }} className={size === 'sm' ? 'text-sm' : 'text-body'}>{title}</T> : null}
      {IE && !loading ? <DirIcon icon={IE} size={18} color={fg} /> : null}
    </View>
  );
  return (
    <Pressable onPress={onPress} disabled={disabled || loading} accessibilityRole="button" accessibilityLabel={accessibilityLabel ?? title} accessibilityState={{ disabled: !!(disabled || loading), busy: !!loading }}
      className={`${block ? 'self-stretch' : 'self-start'} ${disabled ? 'opacity-50' : ''} ${className ?? ''}`} style={({ pressed }) => ({ opacity: pressed ? 0.85 : 1 })}>
      {variant === 'primary' ? <Gradient style={{ borderRadius: 12 }}>{inner}</Gradient> : inner}
    </Pressable>
  );
}

/* ───────── Inputs ───────── */
export function Field({ label, error, hint, children, optional }: { label?: string; error?: string; hint?: string; children: ReactNode; optional?: string }) {
  return (
    <View className="gap-1.5">
      {label ? <T w="semibold" className="text-sm">{label}{optional ? <T className="text-sm text-ink-500"> ({optional})</T> : null}</T> : null}
      {children}
      {error ? <View className="flex-row items-center gap-1"><AlertCircle size={14} color={colors.danger.DEFAULT} /><T accessibilityRole="alert" className="text-xs text-danger">{error}</T></View>
        : hint ? <T className="text-xs text-ink-500">{hint}</T> : null}
    </View>
  );
}
export function Input({ label, error, hint, icon: I, optional, className, ...p }: TextInputProps & { label?: string; error?: string; hint?: string; icon?: LucideIcon; optional?: string; className?: string }) {
  const [focus, setFocus] = useState(false); const { rtl, locale } = useUi();
  return (
    <Field label={label} error={error} hint={hint} optional={optional}>
      <View className={`min-h-[50px] flex-row items-center rounded-input border px-3.5 ${error ? 'border-danger' : focus ? 'border-primary-600 bg-surface' : 'border-border bg-bg-alt'}`}>
        {I ? <I size={18} color={colors.ink[400]} /> : null}
        <TextInput {...p} accessibilityLabel={p.accessibilityLabel ?? label} placeholderTextColor={colors.ink[400]} onFocus={(e) => { setFocus(true); p.onFocus?.(e); }} onBlur={(e) => { setFocus(false); p.onBlur?.(e); }}
          className={`flex-1 py-3 text-body text-ink-900 ${I ? 'ms-2.5' : ''} ${className ?? ''}`} style={{ fontFamily: fam[locale].regular, textAlign: rtl ? 'right' : 'left', outlineStyle: 'none' } as never} />
      </View>
    </Field>
  );
}
export function PhoneInput({ value, onChangeText, label, error, code = '+20', flag = '🇪🇬', placeholder = '10 1234 5678' }: { value: string; onChangeText: (v: string) => void; label: string; error?: string; code?: string; flag?: string; placeholder?: string }) {
  return (
    <Field label={label} error={error}>
      <View style={{ direction: 'ltr' }} className={`min-h-[50px] flex-row items-center overflow-hidden rounded-input border ${error ? 'border-danger' : 'border-border'} bg-bg-alt`}>
        <View className="h-full flex-row items-center gap-1.5 border-e border-border px-3"><T>{flag}</T><T w="semibold">{`\u200E${code}`}</T></View>
        <TextInput value={value} onChangeText={onChangeText} keyboardType="phone-pad" autoComplete="tel" textContentType="telephoneNumber" placeholder={placeholder} placeholderTextColor={colors.ink[400]} accessibilityLabel={label}
          className="flex-1 px-3 py-3 text-body text-ink-900" style={{ fontFamily: fam.en.regular, outlineStyle: 'none' } as never} />
      </View>
    </Field>
  );
}
export function OTPInput({ value, onChange, error, digitLabel, autoFocus = true }: { value: string; onChange: (v: string) => void; error?: boolean; digitLabel: (n: number) => string; autoFocus?: boolean }) {
  const ref = useRef<{ focus: () => void } | null>(null);
  return (
    <Pressable onPress={() => ref.current?.focus()} style={{ direction: 'ltr' }} className="flex-row justify-center gap-2" accessibilityLabel={digitLabel(1)}>
      {Array.from({ length: 6 }).map((_, i) => (
        <View key={i} className={`h-14 w-12 items-center justify-center rounded-input border ${error ? 'border-danger' : value.length === i ? 'border-primary-600 bg-surface' : 'border-border bg-bg-alt'}`}>
          <T w="bold" className="text-h2">{value[i] ?? ''}</T>
        </View>
      ))}
      <TextInput ref={ref as never} value={value} onChangeText={(v) => onChange(v.replace(/\D/g, '').slice(0, 6))} keyboardType="number-pad" textContentType="oneTimeCode" autoComplete="sms-otp" maxLength={6} autoFocus={autoFocus}
        accessibilityLabel={digitLabel(1)} style={{ position: 'absolute', opacity: 0.01, width: '100%', height: '100%' }} />
    </Pressable>
  );
}

/* ───────── Select (bottom-sheet picker) ───────── */
export function Select({ label, value, options, onChange, placeholder, error }: { label?: string; value?: string; options: { value: string; label: string }[]; onChange: (v: string) => void; placeholder?: string; error?: string }) {
  const [open, setOpen] = useState(false);
  const cur = options.find((o) => o.value === value);
  return (
    <Field label={label} error={error}>
      <Pressable onPress={() => setOpen(true)} accessibilityRole="button" accessibilityLabel={label} className="min-h-[50px] flex-row items-center justify-between rounded-input border border-border bg-bg-alt px-3.5">
        <T className={cur ? '' : 'text-ink-400'}>{cur?.label ?? placeholder ?? '—'}</T><ChevronDown size={18} color={colors.ink[400]} />
      </Pressable>
      <BottomSheet open={open} onClose={() => setOpen(false)} title={label}>
        {options.map((o) => (
          <Pressable key={o.value} onPress={() => { onChange(o.value); setOpen(false); }} accessibilityRole="radio" accessibilityState={{ checked: o.value === value }} className="min-h-[52px] flex-row items-center justify-between border-b border-border">
            <T w={o.value === value ? 'bold' : 'regular'}>{o.label}</T>{o.value === value ? <Check size={18} color={colors.primary[600]} /> : null}
          </Pressable>
        ))}
      </BottomSheet>
    </Field>
  );
}

/* ───────── Checkbox / Toggle ───────── */
export function Checkbox({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <Pressable onPress={() => onChange(!checked)} accessibilityRole="checkbox" accessibilityState={{ checked }} className="min-h-[44px] flex-row items-start gap-3">
      <View className={`mt-0.5 h-6 w-6 items-center justify-center rounded-md border-2 ${checked ? 'border-primary-600 bg-primary-600' : 'border-ink-400 bg-surface'}`}>{checked ? <Check size={16} color="#fff" strokeWidth={3} /> : null}</View>
      <T className="flex-1 text-sm">{label}</T>
    </Pressable>
  );
}
export function Toggle({ value, onChange, label }: { value: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <Pressable onPress={() => onChange(!value)} accessibilityRole="switch" accessibilityState={{ checked: value }} accessibilityLabel={label} className="min-h-[52px] flex-row items-center justify-between gap-3">
      <T className="flex-1">{label}</T>
      <View className={`h-7 w-12 justify-center rounded-full px-0.5 ${value ? 'items-end bg-primary-600' : 'items-start bg-ink-400/50'}`} style={{ direction: 'ltr', alignItems: value ? 'flex-end' : 'flex-start' }}><View className="h-6 w-6 rounded-full bg-white" /></View>
    </Pressable>
  );
}

/* ───────── Chip / Badge ───────── */
export function Chip({ label, selected, onPress, icon: I }: { label: string; selected?: boolean; onPress?: () => void; icon?: LucideIcon }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityState={{ selected: !!selected }} className={`min-h-[40px] flex-row items-center gap-1.5 rounded-full border px-3.5 ${selected ? 'border-primary-600 bg-primary-50' : 'border-border bg-surface'}`}>
      {I ? <I size={15} color={selected ? colors.primary[700] : colors.ink[700]} /> : null}
      <T w="semibold" className={`text-sm ${selected ? 'text-primary-700' : 'text-ink-700'}`}>{label}</T>
    </Pressable>
  );
}
const badgeTone = {
  online: ['bg-success-50', colors.success[700]], verified: ['bg-secondary-50', colors.secondary[700]], new: ['bg-warning-50', colors.warning[700]],
  eyadti: ['bg-primary-50', colors.primary[700]], neutral: ['bg-bg-alt', colors.ink[700]], danger: ['bg-danger-50', colors.danger[700]],
  warning: ['bg-warning-50', colors.warning[700]], success: ['bg-success-50', colors.success[700]], dark: ['bg-white/10', colors.primary[100]],
} as const;
export function Badge({ label, tone = 'neutral', icon: I, dot }: { label: string; tone?: keyof typeof badgeTone; icon?: LucideIcon; dot?: boolean }) {
  const [bg, fg] = badgeTone[tone];
  return (
    <View className={`flex-row items-center gap-1 self-start rounded-full px-2.5 py-0.5 ${bg}`}>
      {dot ? <View className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: fg }} /> : null}{I ? <I size={13} color={fg} /> : null}
      <T w="semibold" className="text-xs" style={{ color: fg }}>{label}</T>
    </View>
  );
}

/* ───────── Avatar / IconTile ───────── */
const tileList = Object.values(tiles);
/** Person silhouette (no initials): woman / man / neutral */
export function Avatar({ name, size = 48, online, gender }: { name: string; size?: number; online?: boolean; gender?: 'male' | 'female' }) {
  const clean = name.replace(/^(Dr\.|د\.)\s*/, '');
  const g = tileList[[...clean].reduce((a, c) => a + c.charCodeAt(0), 0) % tileList.length]!;
  const f = gender === 'female';
  return (
    <View accessibilityRole="image" accessibilityLabel={name} style={{ width: size, height: size }}>
      <LinearGradient colors={g} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ width: size, height: size, borderRadius: size / 2, overflow: 'hidden' }}>
        <Svg viewBox="0 0 64 64" width={size} height={size}>
          {f ? <Path d="M17 30c0-11 6.5-18 15-18s15 7 15 18v13c-4 2-9 2-12 0H29c-3 2-8 2-12 0z" fill="rgba(255,255,255,0.55)" /> : null}
          <Circle cx="32" cy="27" r={f ? 10 : 11} fill="#fff" />
          {gender === 'male' ? <Path d="M21 25c0-8 5-13 11-13s11 5 11 13c-2-4-6-6-11-6s-9 2-11 6z" fill="rgba(255,255,255,0.55)" /> : null}
          <Path d={f ? 'M14 64c0-12 8-20 18-20s18 8 18 20z' : 'M11 64c0-12 9-21 21-21s21 9 21 21z'} fill="#fff" />
        </Svg>
      </LinearGradient>
      {online ? <View className="absolute bottom-0 end-0 h-3.5 w-3.5 rounded-full border-2 border-surface bg-success" /> : null}
    </View>
  );
}
export type TileTone = keyof typeof tiles;
export function IconTile({ icon: I, tone = 'teal', size = 44 }: { icon: LucideIcon; tone?: TileTone; size?: number }) {
  return (
    <LinearGradient colors={tiles[tone]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ width: size, height: size, borderRadius: size * 0.27, alignItems: 'center', justifyContent: 'center' }}>
      <I size={size * 0.5} color="#fff" />
    </LinearGradient>
  );
}

/* ───────── Card / Banner ───────── */
export function Card({ children, className, style }: { children: ReactNode; className?: string; style?: StyleProp<ViewStyle> }) {
  return <View className={`rounded-card border border-border bg-surface p-4 ${className ?? ''}`} style={[{ shadowColor: '#0F172A', shadowOpacity: 0.05, shadowRadius: 12, shadowOffset: { width: 0, height: 4 }, elevation: 1 }, style]}>{children}</View>;
}
const bannerTone = {
  info: ['bg-secondary-50 border-secondary-100', colors.secondary[700], Info], warning: ['bg-warning-50 border-warning/30', colors.warning[700], AlertTriangle],
  danger: ['bg-danger-50 border-danger/30', colors.danger[700], AlertCircle], success: ['bg-success-50 border-success/30', colors.success[700], CheckCircle2],
} as const;
export function Banner({ tone = 'info', title, body, action, icon }: { tone?: keyof typeof bannerTone; title?: string; body?: string; action?: ReactNode; icon?: LucideIcon }) {
  const [cls, fg, DI] = bannerTone[tone]; const I = icon ?? DI;
  return (
    <View accessibilityRole={tone === 'danger' ? 'alert' : 'summary'} className={`flex-row items-start gap-3 rounded-xl border p-3.5 ${cls}`}>
      <I size={20} color={fg} />
      <View className="flex-1 gap-0.5">{title ? <T w="bold" style={{ color: fg }}>{title}</T> : null}{body ? <T className="text-sm" style={{ color: fg }}>{body}</T> : null}</View>
      {action}
    </View>
  );
}

/* ───────── Skeleton ───────── */
export function Skeleton({ className, style }: { className?: string; style?: StyleProp<ViewStyle> }) {
  const a = useRef(new Animated.Value(0.5)).current;
  useEffect(() => { const l = Animated.loop(Animated.sequence([Animated.timing(a, { toValue: 1, duration: 700, useNativeDriver: true }), Animated.timing(a, { toValue: 0.5, duration: 700, useNativeDriver: true })])); l.start(); return () => l.stop(); }, [a]);
  return <Animated.View accessibilityElementsHidden importantForAccessibility="no" className={`rounded-lg bg-bg-alt ${className ?? ''}`} style={[{ opacity: a }, style]} />;
}

/* ───────── RatingStars ───────── */
export function RatingStars({ value, onChange, size = 16, count, label }: { value: number; onChange?: (v: number) => void; size?: number; count?: string; label: string }) {
  if (!onChange) return (
    <View accessibilityLabel={label} className="flex-row items-center gap-1"><Star size={size} color="#FBBF24" fill="#FBBF24" /><T w="bold" className="text-sm">{value.toFixed(1)}</T>{count ? <T className="text-sm text-ink-500">({count})</T> : null}</View>
  );
  return (
    <View accessibilityRole="radiogroup" accessibilityLabel={label} style={{ direction: 'ltr' }} className="flex-row justify-center gap-1">
      {[1, 2, 3, 4, 5].map((n) => <Pressable key={n} onPress={() => onChange(n)} accessibilityRole="radio" accessibilityLabel={String(n)} accessibilityState={{ checked: value === n }} className="h-12 w-12 items-center justify-center">
        <Star size={size} color={n <= value ? '#FBBF24' : colors.ink[400]} fill={n <= value ? '#FBBF24' : 'transparent'} /></Pressable>)}
    </View>
  );
}

/* ───────── BottomSheet / Modal ───────── */
export function BottomSheet({ open, onClose, title, children, closeLabel = 'Close' }: { open: boolean; onClose: () => void; title?: string; children: ReactNode; closeLabel?: string }) {
  const ui = useUi();
  return (
    <RNModal visible={open} transparent animationType="slide" onRequestClose={onClose}>
      <UiProvider value={ui}>
        <View style={{ flex: 1, direction: ui.rtl ? 'rtl' : 'ltr' }} className={ui.dark ? 'dark' : ''}>
          <Pressable onPress={onClose} accessibilityLabel={closeLabel} className="flex-1 bg-black/40" />
          <View className="max-h-[85%] rounded-t-sheet bg-surface pb-8">
            <View className="mt-2.5 h-1.5 w-10 self-center rounded-full bg-border" />
            {title ? <View className="flex-row items-center justify-between px-5 pt-2"><H2>{title}</H2><Pressable onPress={onClose} accessibilityRole="button" accessibilityLabel={closeLabel} className="h-11 w-11 items-center justify-center"><X size={20} color={colors.ink[500]} /></Pressable></View> : null}
            <ScrollView className="px-5 pt-2" contentContainerStyle={{ paddingBottom: 12, gap: 8 }}>{children}</ScrollView>
          </View>
        </View>
      </UiProvider>
    </RNModal>
  );
}
export function Modal({ open, onClose, title, children, footer, closeLabel }: { open: boolean; onClose: () => void; title: string; children: ReactNode; footer?: ReactNode; closeLabel?: string }) {
  return <BottomSheet open={open} onClose={onClose} title={title} closeLabel={closeLabel}>{children}{footer ? <View className="mt-3">{footer}</View> : null}</BottomSheet>;
}

/* ───────── Toast ───────── */
type ToastItem = { id: number; text: string; tone: 'success' | 'error' | 'info' };
let pushToast: (t: ToastItem) => void = () => {};
export const toast = (text: string, tone: ToastItem['tone'] = 'info') => pushToast({ id: Date.now(), text, tone });
export function ToastHost() {
  const [list, setList] = useState<ToastItem[]>([]);
  useEffect(() => { pushToast = (t) => { setList((l) => [...l, t]); setTimeout(() => setList((l) => l.filter((x) => x.id !== t.id)), 3500); }; }, []);
  return (
    <View pointerEvents="none" className="absolute inset-x-4 bottom-28 items-center gap-2" accessibilityLiveRegion="polite">
      {list.map((t) => <View key={t.id} className={`rounded-xl px-4 py-3 ${t.tone === 'success' ? 'bg-success-700' : t.tone === 'error' ? 'bg-danger-700' : 'bg-ink-900'}`}><T w="semibold" style={{ color: '#fff' }}>{t.text}</T></View>)}
    </View>
  );
}

/* ───────── Empty / Error ───────── */
export function EmptyState({ icon: I, title, body, action }: { icon: LucideIcon; title: string; body?: string; action?: ReactNode }) {
  return (
    <View className="items-center px-6 py-12">
      <View className="mb-4 h-16 w-16 items-center justify-center rounded-2xl bg-primary-50"><I size={32} color={colors.primary[600]} /></View>
      <H2 className="text-center">{title}</H2>{body ? <T className="mt-1.5 text-center text-sm text-ink-500">{body}</T> : null}
      {action ? <View className="mt-5">{action}</View> : null}
    </View>
  );
}
export function ErrorState({ title, body, retry, onRetry, icon: I }: { title: string; body: string; retry: string; onRetry?: () => void; icon: LucideIcon }) {
  return (
    <View accessibilityRole="alert" className="items-center px-6 py-12">
      <View className="mb-4 h-16 w-16 items-center justify-center rounded-2xl bg-danger-50"><I size={32} color={colors.danger.DEFAULT} /></View>
      <H2 className="text-center">{title}</H2><T className="mt-1.5 text-center text-sm text-ink-500">{body}</T>
      {onRetry ? <Button className="mt-5" title={retry} onPress={onRetry} /> : null}
    </View>
  );
}

/* ───────── StepProgress / PriceRow ───────── */
export function StepProgress({ total, current, label }: { total: number; current: number; label: string }) {
  return (
    <View accessibilityLabel={label} accessibilityRole="progressbar" accessibilityValue={{ min: 0, max: total, now: current + 1 }} className="flex-row gap-1.5">
      {Array.from({ length: total }).map((_, i) => i === current
        ? <Gradient key={i} style={{ flex: 1, height: 6, borderRadius: 3 }} />
        : <View key={i} className={`h-1.5 flex-1 rounded-full ${i < current ? 'bg-primary-600' : 'bg-border'}`} />)}
    </View>
  );
}
export function PriceRow({ label, value, strong, success }: { label: string; value: string; strong?: boolean; success?: boolean }) {
  return (
    <View className={`flex-row items-center justify-between py-1.5 ${strong ? 'mt-1 border-t border-border pt-3' : ''}`}>
      <T w={strong ? 'bold' : 'regular'} className={strong ? '' : 'text-sm text-ink-500'}>{label}</T>
      <T w={strong ? 'extrabold' : 'semibold'} className={`${strong ? 'text-h2' : 'text-sm'} ${success ? 'text-success-700' : ''}`}>{value}</T>
    </View>
  );
}

/* ───────── PaymentMethodTile / Option tile ───────── */
export function SelectTile({ icon: I, title, sub, selected, onPress, end }: { icon: LucideIcon; title: string; sub?: string; selected: boolean; onPress: () => void; end?: ReactNode }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="radio" accessibilityState={{ checked: selected }} className={`min-h-[64px] flex-row items-center gap-3 rounded-xl border p-3.5 ${selected ? 'border-primary-600 bg-primary-50' : 'border-border bg-surface'}`}>
      <View className={`h-11 w-11 items-center justify-center rounded-xl ${selected ? 'bg-primary-600' : 'bg-bg-alt'}`}><I size={20} color={selected ? '#fff' : colors.ink[700]} /></View>
      <View className="flex-1"><T w="bold">{title}</T>{sub ? <T className="text-xs text-ink-500">{sub}</T> : null}</View>
      {end}
      <View className={`h-6 w-6 items-center justify-center rounded-full border-2 ${selected ? 'border-primary-600 bg-primary-600' : 'border-ink-400'}`}>{selected ? <Check size={14} color="#fff" strokeWidth={3} /> : null}</View>
    </Pressable>
  );
}
export const PaymentMethodTile = SelectTile;

/* ───────── Screen helpers ───────── */
export function Section({ title, action, children }: { title?: string; action?: ReactNode; children: ReactNode }) {
  return <View className="gap-3">{title ? <View className="flex-row items-center justify-between"><H2>{title}</H2>{action}</View> : null}{children}</View>;
}
export { colors };

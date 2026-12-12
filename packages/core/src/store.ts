import { create } from 'zustand';
import type { CountryId, Locale, VisitType } from '@eyadti/types';
import type { DigitStyle } from './format';
import { isAvailableCountry } from './countries';

export interface BookingDraft {
  doctorId?: string; type?: VisitType; slotStart?: string; forMemberId?: string;
  promo?: string; appointmentId?: string; rescheduleOf?: string;
}

interface AppState {
  locale: Locale; digits: DigitStyle; theme: 'light' | 'dark';
  /** patient's country: filters doctors and sets the phone dialling code */
  country: CountryId;
  signedIn: boolean; guest: boolean; onboarded: boolean;
  pendingPhone?: string;
  /** who the visit is for: undefined = self, otherwise family member id */
  activeProfile?: string;
  medicalSkipped: boolean;
  booking: BookingDraft;
  /** where to return after sign-in (Brief §8.10) */
  returnTo?: string;
  fulfilmentFlag: boolean;
  hydrated: boolean;
  setLocale: (l: Locale) => void; setCountry: (c: CountryId) => void; setDigits: (d: DigitStyle) => void; setTheme: (t: 'light' | 'dark') => void;
  signIn: () => void; signOut: () => void; continueAsGuest: () => void; finishOnboarding: () => void;
  setPendingPhone: (p: string) => void; setActiveProfile: (id?: string) => void; skipMedical: (v: boolean) => void;
  setBooking: (p: Partial<BookingDraft>) => void; resetBooking: (p?: Partial<BookingDraft>) => void;
  setReturnTo: (p?: string) => void; setFulfilmentFlag: (v: boolean) => void;
}

export const useApp = create<AppState>((set) => ({
  locale: 'ar', digits: 'western', theme: 'light', country: 'eg',
  signedIn: false, guest: false, onboarded: false, medicalSkipped: false,
  booking: {}, fulfilmentFlag: false, hydrated: false,
  setLocale: (locale) => set({ locale }), setCountry: (country) => set({ country }), setDigits: (digits) => set({ digits }), setTheme: (theme) => set({ theme }),
  signIn: () => set({ signedIn: true, guest: false }),
  signOut: () => set({ signedIn: false, guest: false }),
  continueAsGuest: () => set({ guest: true, signedIn: false }),
  finishOnboarding: () => set({ onboarded: true }),
  setPendingPhone: (pendingPhone) => set({ pendingPhone }),
  setActiveProfile: (activeProfile) => set({ activeProfile }),
  skipMedical: (medicalSkipped) => set({ medicalSkipped }),
  setBooking: (p) => set((s) => ({ booking: { ...s.booking, ...p } })),
  resetBooking: (p = {}) => set({ booking: p }),
  setReturnTo: (returnTo) => set({ returnTo }),
  setFulfilmentFlag: (fulfilmentFlag) => set({ fulfilmentFlag }),
}));

/** Persist a subset of app state through any key/value storage (localStorage, AsyncStorage). */
const PERSIST_KEYS = ['locale', 'country', 'digits', 'theme', 'signedIn', 'guest', 'onboarded', 'activeProfile', 'medicalSkipped', 'booking', 'returnTo', 'fulfilmentFlag'] as const;
export interface KV { getItem(k: string): string | null | Promise<string | null>; setItem(k: string, v: string): void | Promise<void> }
export async function hydrateApp(storage: KV, key = 'eyadti-app') {
  try {
    const raw = await storage.getItem(key);
    if (raw) { const st = JSON.parse(raw); if (!isAvailableCountry(st.country)) st.country = 'eg'; useApp.setState(st); }
  } catch { /* ignore corrupt state */ }
  useApp.setState({ hydrated: true });
  return useApp.subscribe((s) => {
    const out: Record<string, unknown> = {};
    for (const k of PERSIST_KEYS) out[k] = s[k];
    void storage.setItem(key, JSON.stringify(out));
  });
}

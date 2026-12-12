import { ApiError, type Appointment, type AppNotification, type Doctor, type DoctorFilters, type Paged, type Patient,
  type Payment, type PaymentMethod, type Review, type Slot, type UploadedFile, type VisitSummary, type VisitType } from '@eyadti/types';
import { cancelOutcome, policyConfig, requiresPrepayment } from '@eyadti/core';
import { demoDoctor, doctors } from './doctors';
import { countryOf } from './areas';
/** directory (real roster) + hidden demo account used by the sample patient's history */
const allDoctors = [...doctors, demoDoctor];
import { seedAppointments, seedFiles, seedNotifications, seedPatient, seedSummaries } from './seed';

/**
 * Mock service layer. Every screen talks to `api` only; replace this object with a
 * real HTTP client implementing `EyadtiApi` to plug in the backend.
 *
 * Deterministic triggers for edge flows (Brief §8):
 *  - OTP: 123456 ok · 000000 expired · anything else wrong · 5 wrong → locked
 *  - Payment: card number ending 0002 → declined; method 'fawry' → pending reference
 *  - `scenario` toggles (Dev panel) force slot-taken, payment failure, network errors, poor connection, doctor no-show
 */
export const scenario = {
  latencyMs: 450,
  networkError: false,
  slotTakenNext: false,
  paymentFailNext: false,
  poorConnection: false,
  doctorNoShow: false,
  doctorLate: false,
};
type ScenarioKey = Exclude<keyof typeof scenario, 'latencyMs'>;
const SCENARIO_KEY = 'eyadti-scenario';
const ls = () => (typeof globalThis !== 'undefined' && 'localStorage' in globalThis ? (globalThis as { localStorage?: Storage }).localStorage : undefined);
try { const raw = ls()?.getItem(SCENARIO_KEY); if (raw) Object.assign(scenario, JSON.parse(raw)); } catch { /* ignore */ }
/** Set a demo scenario toggle; persisted in browsers so it survives reloads. */
export function setScenario(k: ScenarioKey, v: boolean) {
  scenario[k] = v;
  try { ls()?.setItem(SCENARIO_KEY, JSON.stringify(scenario)); } catch { /* ignore */ }
}

const state = {
  patient: seedPatient() as Patient | null,
  appointments: seedAppointments(),
  summaries: seedSummaries(),
  files: seedFiles(),
  notifications: seedNotifications(),
  reviews: [] as Review[],
  otpAttempts: 0,
  takenSlots: new Set<string>(),
};

const wait = (ms = scenario.latencyMs) => new Promise((r) => setTimeout(r, ms));
async function call<T>(fn: () => T, ms?: number): Promise<T> {
  await wait(ms);
  if (scenario.networkError) throw new ApiError('network');
  return structuredClone(fn());
}

function nextAvailableFor(d: Doctor) {
  const now = new Date();
  const base = new Date(now); base.setMinutes(0, 0, 0);
  const offset = d.onlineNow ? 1 : 3 + (Number(d.id.slice(1)) % 30);
  return new Date(base.getTime() + offset * 36e5).toISOString();
}

function slotsFor(doctorId: string, day: Date, type: VisitType): Slot[] {
  const out: Slot[] = [];
  if (!allDoctors.find((d) => d.id === doctorId)?.acceptingBookings) return out;
  const seed = Number(doctorId.slice(1));
  const hours = [10, 10.5, 11, 11.5, 12, 13, 17, 17.5, 18, 18.5, 19, 20, 20.5, 21];
  for (const h of hours) {
    const s = new Date(day); s.setHours(Math.floor(h), (h % 1) * 60, 0, 0);
    if (s.getTime() < Date.now() + 15 * 60e3) continue;
    const e = new Date(s.getTime() + 30 * 60e3);
    const key = `${doctorId}|${s.toISOString()}`;
    const available = (Math.floor(h * 2) + s.getDate() + seed) % 4 !== 0 && !state.takenSlots.has(key);
    out.push({ doctorId, start: s.toISOString(), end: e.toISOString(), type, available });
  }
  if (day.getDay() === 5) return out.map((s) => ({ ...s, available: false })); // Fridays closed
  return out;
}

export const api = {
  // ── Auth ───────────────────────────────────────────────
  sendOtp: (phone: string) => call(() => { state.otpAttempts = 0; return { phone, resendIn: policyConfig.otpResendSeconds }; }),
  verifyOtp: (code: string) => call(() => {
    if (state.otpAttempts >= policyConfig.otpMaxAttempts) throw new ApiError('otp_locked');
    if (code === '000000') throw new ApiError('otp_expired');
    if (code !== '123456') {
      state.otpAttempts += 1;
      if (state.otpAttempts >= policyConfig.otpMaxAttempts) throw new ApiError('otp_locked');
      throw new ApiError('otp_invalid', String(policyConfig.otpMaxAttempts - state.otpAttempts));
    }
    return { token: 'mock-token', isNewUser: true };
  }),
  resolveInvite: (code: string) => call(() => {
    const d = allDoctors.find((x) => x.slug === code || x.id === code);
    if (!d) throw new ApiError('invalid_link');
    return { ...d, nextAvailable: d.acceptingBookings ? nextAvailableFor(d) : undefined };
  }),

  // ── Patient ────────────────────────────────────────────
  getMe: () => call(() => state.patient),
  updateMe: (patch: Partial<Patient>) => call(() => { state.patient = { ...(state.patient ?? seedPatient()), ...patch }; return state.patient; }),
  acceptConsent: () => call(() => {
    const consent = { version: policyConfig.consentVersion, acceptedAt: new Date().toISOString() };
    if (state.patient) state.patient.consent = consent;
    return consent;
  }),

  // ── Doctors ────────────────────────────────────────────
  listDoctors: (f: DoctorFilters = {}) => call<Paged<Doctor>>(() => {
    let list = doctors.map((d) => ({ ...d, nextAvailable: d.acceptingBookings ? nextAvailableFor(d) : undefined }));
    const q = f.q?.trim().toLowerCase();
    if (q) list = list.filter((d) => d.name.ar.includes(q) || d.name.en.toLowerCase().includes(q) || d.specialty.includes(q));
    if (f.specialty) list = list.filter((d) => d.specialty === f.specialty);
    if (f.onlineNow) list = list.filter((d) => d.onlineNow);
    if (f.visitType) list = list.filter((d) => d.fees[f.visitType!] != null);
    if (f.priceMax) list = list.filter((d) => Math.min(d.fees.virtual ?? 1e9, d.fees.physical ?? 1e9) <= f.priceMax!);
    if (f.area) list = list.filter((d) => d.clinic?.area === f.area);
    if (f.country) list = list.filter((d) => countryOf(d.clinic?.area) === f.country);
    if (f.language) list = list.filter((d) => d.languages.includes(f.language!));
    if (f.minRating) list = list.filter((d) => d.rating >= f.minRating!);
    if (f.eyadtiOnly) list = list.filter((d) => d.usesEyadtiErp);
    const sort = f.sort ?? 'soonest';
    list.sort((a, b) => Number(b.acceptingBookings) - Number(a.acceptingBookings) || (sort === 'price'
      ? Math.min(a.fees.virtual ?? 1e9, a.fees.physical ?? 1e9) - Math.min(b.fees.virtual ?? 1e9, b.fees.physical ?? 1e9)
      : sort === 'rating' ? b.rating - a.rating
      : (a.nextAvailable ?? '').localeCompare(b.nextAvailable ?? '')));
    const page = f.page ?? 1; const pageSize = f.pageSize ?? 50;
    return { items: list.slice((page - 1) * pageSize, page * pageSize), total: list.length, page, pageSize };
  }),
  getDoctor: (idOrSlug: string) => call(() => {
    const d = allDoctors.find((x) => x.id === idOrSlug || x.slug === idOrSlug);
    if (!d) throw new ApiError('not_found');
    return { ...d, nextAvailable: d.acceptingBookings ? nextAvailableFor(d) : undefined };
  }),
  getSlots: (doctorId: string, dayIso: string, type: VisitType) => call(() => slotsFor(doctorId, new Date(dayIso), type), 300),
  getReviews: (doctorId: string) => call(() => {
    // Real physicians: no reviews until real patients leave them (never fabricate reviews)
    return [...state.reviews].filter((r) => state.appointments.find((a) => a.id === r.appointmentId)?.doctorId === doctorId)
      .map((r) => ({ name: '—', stars: r.stars, text: { ar: r.comment ?? '', en: r.comment ?? '' }, daysAgo: 0 }));
  }),

  // ── Booking ────────────────────────────────────────────
  holdSlot: (p: { doctorId: string; type: VisitType; start: string; forMemberId?: string }) => call<Appointment>(() => {
    const key = `${p.doctorId}|${p.start}`;
    if (scenario.slotTakenNext || state.takenSlots.has(key)) {
      setScenario('slotTakenNext', false); state.takenSlots.add(key);
      throw new ApiError('slot_taken');
    }
    const d = allDoctors.find((x) => x.id === p.doctorId)!;
    const prepay = requiresPrepayment(p.type, d, state.patient);
    const appt: Appointment = {
      id: `a${Date.now()}`, patientId: state.patient?.id ?? 'p1', forMemberId: p.forMemberId, doctorId: p.doctorId,
      type: p.type, start: p.start, status: prepay ? 'held' : 'confirmed', fee: d.fees[p.type] ?? 0, payAtClinic: !prepay,
      holdExpiresAt: prepay ? new Date(Date.now() + policyConfig.bookingHoldMinutes * 60e3).toISOString() : undefined,
    };
    state.appointments.push(appt);
    return appt;
  }),
  confirmPayAtClinic: (id: string) => call(() => {
    const a = state.appointments.find((x) => x.id === id)!; a.status = 'confirmed'; a.payAtClinic = true; state.takenSlots.add(`${a.doctorId}|${a.start}`); return a;
  }),
  pay: (id: string, method: PaymentMethod, opts: { cardNumber?: string; amount: number }) => call<Appointment>(() => {
    const a = state.appointments.find((x) => x.id === id);
    if (!a) throw new ApiError('not_found');
    if (a.holdExpiresAt && new Date(a.holdExpiresAt).getTime() < Date.now()) { a.status = 'cancelled'; throw new ApiError('hold_expired'); }
    const declined = scenario.paymentFailNext || opts.cardNumber?.replace(/\s/g, '').endsWith('0002');
    if (declined) {
      setScenario('paymentFailNext', false);
      a.payment = { method, status: 'failed', amount: opts.amount, failureReason: 'declined' };
      throw new ApiError('payment_declined');
    }
    if (method === 'fawry') {
      a.status = 'pending_payment';
      a.payment = { method, status: 'pending', amount: opts.amount, fawryRef: String(Math.floor(1e9 + Math.random() * 9e9)).replace(/(\d{4})(\d{4})(\d+)/, '$1 $2 $3'),
        fawryExpiresAt: new Date(Date.now() + policyConfig.fawryExpiryHours * 36e5).toISOString() };
      return a;
    }
    a.status = 'confirmed'; a.holdExpiresAt = undefined;
    a.payment = { method, status: 'paid', amount: opts.amount } satisfies Payment;
    state.takenSlots.add(`${a.doctorId}|${a.start}`);
    return a;
  }, 1100),
  /** Mock: simulate Fawry payment arriving */
  simulateFawryPaid: (id: string) => call(() => {
    const a = state.appointments.find((x) => x.id === id)!;
    a.status = 'confirmed'; if (a.payment) a.payment.status = 'paid'; return a;
  }),
  releaseHold: (id: string) => call(() => { const a = state.appointments.find((x) => x.id === id); if (a) a.status = 'cancelled'; return true; }),

  // ── Appointments ───────────────────────────────────────
  listAppointments: () => call(() => [...state.appointments].sort((a, b) => a.start.localeCompare(b.start))),
  getAppointment: (id: string) => call(() => {
    const a = state.appointments.find((x) => x.id === id);
    if (!a) throw new ApiError('not_found');
    return a;
  }),
  cancelAppointment: (id: string, refundTo: 'original' | 'wallet') => call(() => {
    const a = state.appointments.find((x) => x.id === id)!;
    const o = cancelOutcome(a);
    a.status = 'cancelled';
    if (a.payment && o.refund > 0) a.payment.status = 'refunded';
    return { ...o, refundTo };
  }),
  reschedule: (id: string, start: string) => call(() => {
    const a = state.appointments.find((x) => x.id === id)!;
    a.start = start; a.rescheduledOnce = true; return a;
  }),
  checkIn: (id: string) => call(() => { const a = state.appointments.find((x) => x.id === id)!; a.status = 'checked_in'; a.queuePosition = 3; return a; }),
  resolveNoShow: (id: string, choice: 'refund' | 'rebook') => call(() => {
    const a = state.appointments.find((x) => x.id === id)!; a.status = 'no_show_doctor';
    if (choice === 'refund' && a.payment) a.payment.status = 'refunded';
    return { choice };
  }),
  completeSession: (id: string) => call(() => {
    const a = state.appointments.find((x) => x.id === id)!; a.status = 'completed';
    if (!state.summaries.some((s) => s.appointmentId === id)) {
      const base = state.summaries[0]!;
      state.summaries.push({ ...structuredClone(base), appointmentId: id, prescription: { ...base.prescription, doctorId: a.doctorId, rxRef: `ERX-2026-${String(Date.now()).slice(-6)}`, issuedAt: new Date().toISOString() },
        followUpChatUntil: new Date(Date.now() + policyConfig.followUpChatDays * 864e5).toISOString() });
    }
    return a;
  }),

  // ── Records ────────────────────────────────────────────
  listSummaries: () => call(() => state.summaries),
  /** GET /visits/:id/prescription — returns the ERP-issued Rx (source: 'erp') */
  getVisitSummary: (appointmentId: string) => call(() => {
    const s = state.summaries.find((x) => x.appointmentId === appointmentId);
    if (!s) throw new ApiError('not_found');
    return s;
  }),
  listFiles: () => call(() => state.files),
  uploadFile: (f: { name: string; kind: UploadedFile['kind']; sizeKb: number }) => call(() => {
    if (f.sizeKb > 10_000) throw new ApiError('upload_failed');
    const file = { ...f, id: `u${Date.now()}`, uploadedAt: new Date().toISOString() }; state.files.unshift(file); return file;
  }, 900),
  submitReview: (r: Review) => call(() => { state.reviews.push(r); return r; }),
  listNotifications: () => call(() => state.notifications),
  markNotificationsRead: () => call(() => { state.notifications.forEach((n) => (n.read = true)); return true; }),
  submitLead: (lead: { name: string; specialty: string; area: string; phone: string }) => call(() => ({ ok: true, lead })),
};

export type EyadtiApi = typeof api;
export function resetMockState() {
  state.patient = seedPatient(); state.appointments = seedAppointments(); state.summaries = seedSummaries();
  state.files = seedFiles(); state.notifications = seedNotifications(); state.reviews = []; state.otpAttempts = 0; state.takenSlots.clear();
}
export function doctorById(id: string) { return allDoctors.find((d) => d.id === id); }
export { doctors };

// Shared domain models (Brief §9). Keep in sync with the future backend contract.
export type Locale = 'ar' | 'en';
export type VisitType = 'virtual' | 'physical';
export type AppointmentStatus =
  | 'held' | 'pending_payment' | 'confirmed' | 'checked_in'
  | 'in_progress' | 'completed' | 'cancelled' | 'no_show_patient' | 'no_show_doctor';

export type SpecialtyId =
  | 'internal' | 'pediatrics' | 'dermatology' | 'gynecology' | 'cardiology'
  | 'orthopedics' | 'ent' | 'psychiatry' | 'neurology' | 'dentistry';

export type AreaId =
  | 'sheikh_zayed' | 'october' | 'nasr_city' | 'maadi' | 'heliopolis' | 'new_cairo' | 'alexandria';

export interface Localized { ar: string; en: string }

export interface FamilyMember { id: string; name: string; relation: 'child' | 'parent' | 'spouse' | 'other'; dob: string }

export interface Patient {
  id: string; name: string; phone: string; gender: 'male' | 'female'; dob: string;
  chronicConditions: string[]; allergies: string[]; medications: string[]; bloodType?: string;
  familyMembers: FamilyMember[]; consent?: { version: string; acceptedAt: string };
  noShowCount: number;
}

export interface Doctor {
  id: string; slug: string; name: Localized; title: Localized;
  specialty: SpecialtyId; syndicateNo: string; verified: boolean; photoUrl: string;
  fees: { virtual?: number; physical?: number }; rating: number; reviewsCount: number;
  languages: Locale[]; gender: 'male' | 'female'; onlineNow: boolean;
  about: Localized; yearsExperience: number;
  clinic?: { name: Localized; address: Localized; area: AreaId; lat: number; lng: number };
  usesEyadtiErp: boolean; requiresPrepayment: boolean;
  followUp?: { freeChatDays: number; visitWithinDays: number; visitPrice: number };
  nextAvailable?: string;
}

export interface Slot { doctorId: string; start: string; end: string; type: VisitType; available: boolean }

export type PaymentMethod = 'card' | 'meeza' | 'wallet' | 'instapay' | 'fawry';
export interface Payment {
  method: PaymentMethod; status: 'pending' | 'paid' | 'failed' | 'refunded';
  amount: number; fawryRef?: string; fawryExpiresAt?: string; failureReason?: string;
}

export interface Appointment {
  id: string; patientId: string; forMemberId?: string; doctorId: string;
  type: VisitType; start: string; status: AppointmentStatus; fee: number; payAtClinic: boolean;
  payment?: Payment; holdExpiresAt?: string; rescheduledOnce?: boolean; queuePosition?: number;
}

export interface RxItem { drug: string; dose: string; frequency: string; durationDays: number }
export interface VisitSummary {
  appointmentId: string; notes: string;
  prescription: { source: 'erp'; rxRef: string; issuedAt: string; doctorId: string; items: RxItem[] };
  labOrders: string[]; sickLeaveDays?: number; followUpChatUntil?: string;
}

export interface Review {
  appointmentId: string; stars: 1 | 2 | 3 | 4 | 5; tags: string[]; comment?: string; wouldRebook: boolean;
}

export interface UploadedFile { id: string; name: string; kind: 'lab' | 'scan' | 'prescription' | 'other'; uploadedAt: string; forMemberId?: string; sizeKb: number }

export interface AppNotification { id: string; kind: 'reminder_24h' | 'reminder_1h' | 'payment' | 'rx' | 'followup'; appointmentId?: string; createdAt: string; read: boolean }

export interface DoctorFilters {
  q?: string; specialty?: SpecialtyId; onlineNow?: boolean; visitType?: VisitType;
  priceMax?: number; area?: AreaId; gender?: 'male' | 'female'; language?: Locale;
  minRating?: number; eyadtiOnly?: boolean; sort?: 'soonest' | 'price' | 'rating';
  page?: number; pageSize?: number;
}

export interface Paged<T> { items: T[]; total: number; page: number; pageSize: number }

export type ApiErrorCode =
  | 'network' | 'otp_invalid' | 'otp_expired' | 'otp_locked' | 'slot_taken'
  | 'payment_declined' | 'payment_insufficient' | 'hold_expired' | 'invalid_link' | 'not_found' | 'upload_failed';
export class ApiError extends Error {
  constructor(public code: ApiErrorCode, message?: string) { super(message ?? code); }
}

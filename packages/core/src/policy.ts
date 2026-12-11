import type { Appointment, Doctor, Patient, VisitType } from '@eyadti/types';

/** Brief §13.1 — every policy is configuration, never hard-coded in screens. */
export const policyConfig = {
  physicalPayAtClinicDefault: true,
  noShowsBeforePrepayment: 2,
  virtualRequiresPrepayment: true,
  fullRefundHoursBefore: 24,
  freeRescheduleMinHoursBefore: 2,
  doctorLateGraceMinutes: 15,
  refundDaysText: { min: 7, max: 14 },
  bookingHoldMinutes: 10,
  followUpChatDays: 7,
  followUpVisitWithinDays: 14,
  reminderHoursBefore: [24, 1],
  joinOpensMinutesBefore: 10,
  otpResendSeconds: 60,
  otpMaxAttempts: 5,
  consentVersion: '2026.1-draft',
  fawryExpiryHours: 24,
} as const;

export type PolicyConfig = typeof policyConfig;

export function requiresPrepayment(type: VisitType, doctor: Doctor, patient?: Pick<Patient, 'noShowCount'> | null) {
  if (type === 'virtual') return policyConfig.virtualRequiresPrepayment;
  if (doctor.requiresPrepayment) return true;
  if (patient && patient.noShowCount >= policyConfig.noShowsBeforePrepayment) return true;
  return !policyConfig.physicalPayAtClinicDefault;
}

export type CancelOutcome =
  | { kind: 'full_refund'; refund: number }
  | { kind: 'no_refund_free_reschedule'; refund: 0 }
  | { kind: 'no_refund'; refund: 0 }
  | { kind: 'nothing_paid'; refund: 0 };

export function hoursUntil(startIso: string, now = new Date()) {
  return (new Date(startIso).getTime() - now.getTime()) / 36e5;
}

export function cancelOutcome(a: Appointment, now = new Date()): CancelOutcome {
  const paid = a.payment?.status === 'paid' ? a.payment.amount : 0;
  if (!paid) return { kind: 'nothing_paid', refund: 0 };
  const h = hoursUntil(a.start, now);
  if (h >= policyConfig.fullRefundHoursBefore) return { kind: 'full_refund', refund: paid };
  if (h >= policyConfig.freeRescheduleMinHoursBefore && !a.rescheduledOnce) return { kind: 'no_refund_free_reschedule', refund: 0 };
  return { kind: 'no_refund', refund: 0 };
}

export function canRescheduleFree(a: Appointment, now = new Date()) {
  const h = hoursUntil(a.start, now);
  if (h >= policyConfig.fullRefundHoursBefore) return true;
  return h >= policyConfig.freeRescheduleMinHoursBefore && !a.rescheduledOnce;
}

export function canJoin(a: Appointment, now = new Date()) {
  const mins = (new Date(a.start).getTime() - now.getTime()) / 6e4;
  return a.type === 'virtual' && a.status === 'confirmed' && mins <= policyConfig.joinOpensMinutesBefore && mins > -60;
}

export interface FeeBreakdown { consultation: number; serviceFee: number; discount: number; total: number }
/** Prices are shown all-inclusive (Brief §11). Service fee is 0 by default and listed explicitly. */
export function feeBreakdown(fee: number, promo?: string | null): FeeBreakdown {
  const discount = promo && promo.trim().toUpperCase() === 'EYADTI10' ? Math.round(fee * 0.1) : 0;
  return { consultation: fee, serviceFee: 0, discount, total: fee - discount };
}
export const validPromo = (code: string) => code.trim().toUpperCase() === 'EYADTI10';

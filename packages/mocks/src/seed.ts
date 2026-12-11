import type { Appointment, AppNotification, Patient, Review, UploadedFile, VisitSummary } from '@eyadti/types';

const H = 36e5;
const at = (hoursFromNow: number, roundTo = 30) => {
  const d = new Date(Date.now() + hoursFromNow * H);
  d.setMinutes(Math.round(d.getMinutes() / roundTo) * roundTo, 0, 0);
  return d.toISOString();
};

export function seedPatient(): Patient {
  return {
    id: 'p1', name: 'سارة محمود', phone: '+20 10 1234 5678', gender: 'female', dob: '1992-04-18',
    chronicConditions: ['hypertension'], allergies: ['Penicillin'], medications: ['Amlodipine 5mg'], bloodType: 'A+',
    familyMembers: [
      { id: 'f1', name: 'يوسف', relation: 'child', dob: '2019-09-02' },
      { id: 'f2', name: 'محمود عبد الله', relation: 'parent', dob: '1958-01-11' },
    ],
    consent: { version: '2026.1-draft', acceptedAt: new Date(Date.now() - 40 * 24 * H).toISOString() },
    noShowCount: 0,
  };
}

/** 4+ appointments in different statuses */
export function seedAppointments(): Appointment[] {
  return [
    { id: 'a1', patientId: 'p1', doctorId: 'd1', type: 'virtual', start: at(0.12, 1), status: 'confirmed', fee: 350, payAtClinic: false,
      payment: { method: 'card', status: 'paid', amount: 350 } },
    { id: 'a2', patientId: 'p1', forMemberId: 'f1', doctorId: 'd4', type: 'physical', start: at(50), status: 'confirmed', fee: 450, payAtClinic: true },
    { id: 'a3', patientId: 'p1', doctorId: 'd7', type: 'virtual', start: at(30), status: 'pending_payment', fee: 500, payAtClinic: false,
      payment: { method: 'fawry', status: 'pending', amount: 500, fawryRef: '9182 7364 55', fawryExpiresAt: at(20) } },
    { id: 'a4', patientId: 'p1', doctorId: 'd11', type: 'virtual', start: at(-24 * 6), status: 'completed', fee: 700, payAtClinic: false,
      payment: { method: 'wallet', status: 'paid', amount: 700 } },
    { id: 'a5', patientId: 'p1', forMemberId: 'f2', doctorId: 'd15', type: 'physical', start: at(-24 * 20), status: 'cancelled', fee: 400, payAtClinic: true },
  ];
}

export function seedSummaries(): VisitSummary[] {
  return [{
    appointmentId: 'a4',
    notes: 'Palpitations likely related to caffeine intake and poor sleep. ECG normal. Lifestyle advice given; reassess in 2 weeks if symptoms persist.',
    prescription: {
      source: 'erp', rxRef: 'ERX-2026-118734', issuedAt: at(-24 * 6 + 0.5), doctorId: 'd11',
      items: [
        { drug: 'Bisoprolol', dose: '2.5 mg', frequency: 'Once daily (morning)', durationDays: 14 },
        { drug: 'Magnesium citrate', dose: '400 mg', frequency: 'Once daily (evening)', durationDays: 30 },
      ],
    },
    labOrders: ['CBC', 'TSH', 'Serum electrolytes'],
    sickLeaveDays: 1,
    followUpChatUntil: at(24 * 1),
  }];
}

export function seedFiles(): UploadedFile[] {
  return [
    { id: 'u1', name: 'CBC_Oct2026.pdf', kind: 'lab', uploadedAt: at(-24 * 30), sizeKb: 220 },
    { id: 'u2', name: 'Chest_Xray.jpg', kind: 'scan', uploadedAt: at(-24 * 70), sizeKb: 1480, forMemberId: 'f2' },
  ];
}

export function seedNotifications(): AppNotification[] {
  return [
    { id: 'n1', kind: 'reminder_1h', appointmentId: 'a1', createdAt: at(-0.5, 1), read: false },
    { id: 'n2', kind: 'reminder_24h', appointmentId: 'a2', createdAt: at(-1, 1), read: false },
    { id: 'n3', kind: 'payment', appointmentId: 'a3', createdAt: at(-3, 1), read: true },
    { id: 'n4', kind: 'rx', appointmentId: 'a4', createdAt: at(-24 * 6 + 1), read: true },
  ];
}

export const seedReviews: Review[] = [];

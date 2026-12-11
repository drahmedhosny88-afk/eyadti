import { doctors } from '@eyadti/mocks';
import type { Appointment } from '@eyadti/types';
const at = (h: number) => new Date(Date.now() + h * 36e5).toISOString();
export const seedAppointmentsForGallery: Appointment[] = [
  { id: 'g1', patientId: 'p1', doctorId: 'd1', type: 'virtual', start: at(2), status: 'confirmed', fee: 350, payAtClinic: false },
  { id: 'g2', patientId: 'p1', doctorId: 'd4', type: 'physical', start: at(30), status: 'pending_payment', fee: 450, payAtClinic: false },
  { id: 'g3', patientId: 'p1', doctorId: 'd7', type: 'virtual', start: at(-50), status: 'completed', fee: 500, payAtClinic: false },
  { id: 'g4', patientId: 'p1', doctorId: 'd9', type: 'physical', start: at(-90), status: 'cancelled', fee: 600, payAtClinic: true },
];
export { doctors };

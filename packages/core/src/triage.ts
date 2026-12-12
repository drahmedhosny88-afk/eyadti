import type { SpecialtyId } from '@eyadti/types';

export const symptoms = [
  { id: 'fever', specialty: 'internal' },
  { id: 'cough', specialty: 'chest' },
  { id: 'stomach', specialty: 'gastro' },
  { id: 'headache', specialty: 'internal' },
  { id: 'skin_rash', specialty: 'dermatology' },
  { id: 'ear_throat', specialty: 'general' },
  { id: 'joint_pain', specialty: 'general' },
  { id: 'anxiety', specialty: 'general' },
  { id: 'palpitations', specialty: 'cardiology' },
  { id: 'sugar_thyroid', specialty: 'endocrinology' },
  { id: 'child_sick', specialty: 'pediatrics' },
  { id: 'womens_health', specialty: 'gynecology' },
] as const satisfies readonly { id: string; specialty: SpecialtyId }[];
export type SymptomId = (typeof symptoms)[number]['id'];

export const durations = ['today', 'days', 'week', 'month'] as const;
export const severities = ['mild', 'moderate', 'severe'] as const;
export const redFlags = ['chest_pain', 'breathing', 'fainting', 'bleeding', 'stroke'] as const;
export type RedFlag = (typeof redFlags)[number];

export interface TriageAnswers {
  symptom?: SymptomId; duration?: (typeof durations)[number];
  severity?: (typeof severities)[number]; redFlags: RedFlag[];
}

export function triageResult(a: TriageAnswers): { emergency: true } | { emergency: false; specialty: SpecialtyId; preferVirtual: boolean } {
  if (a.redFlags.length > 0) return { emergency: true };
  const s = symptoms.find((x) => x.id === a.symptom);
  return { emergency: false, specialty: s?.specialty ?? 'internal', preferVirtual: a.severity !== 'severe' };
}

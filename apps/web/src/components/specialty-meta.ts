import { Baby, Bone, Brain, BrainCircuit, Ear, Flower2, HeartPulse, Smile, Sparkles, Stethoscope, type LucideIcon } from 'lucide-react';
import type { SpecialtyId } from '@eyadti/types';
import type { TileTone } from './ui/static';

export const specialtyMeta: Record<SpecialtyId, { icon: LucideIcon; tone: TileTone }> = {
  internal: { icon: Stethoscope, tone: 'teal' }, pediatrics: { icon: Baby, tone: 'blue' }, dermatology: { icon: Sparkles, tone: 'amber' },
  gynecology: { icon: Flower2, tone: 'rose' }, cardiology: { icon: HeartPulse, tone: 'rose' }, orthopedics: { icon: Bone, tone: 'tealBlue' },
  ent: { icon: Ear, tone: 'teal' }, psychiatry: { icon: Brain, tone: 'blue' }, neurology: { icon: BrainCircuit, tone: 'tealBlue' }, dentistry: { icon: Smile, tone: 'amber' },
};

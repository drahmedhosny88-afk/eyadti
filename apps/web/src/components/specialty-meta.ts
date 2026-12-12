import { Activity, Baby, Droplet, Flower2, HeartPulse, Pill, Scissors, Sparkles, Stethoscope, Wind, type LucideIcon } from 'lucide-react';
import type { SpecialtyId } from '@eyadti/types';
import type { TileTone } from './ui/static';

export const specialtyMeta: Record<SpecialtyId, { icon: LucideIcon; tone: TileTone }> = {
  general: { icon: Stethoscope, tone: 'teal' }, internal: { icon: Activity, tone: 'tealBlue' }, pediatrics: { icon: Baby, tone: 'blue' },
  dermatology: { icon: Sparkles, tone: 'amber' }, gynecology: { icon: Flower2, tone: 'rose' }, cardiology: { icon: HeartPulse, tone: 'rose' },
  chest: { icon: Wind, tone: 'blue' }, gastro: { icon: Pill, tone: 'teal' }, endocrinology: { icon: Droplet, tone: 'amber' }, surgery: { icon: Scissors, tone: 'tealBlue' },
};

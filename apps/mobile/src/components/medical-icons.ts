import { createLucideIcon } from 'lucide-react-native';
import { medicalIconPaths as P } from '@eyadti/core';

const make = (name: string, paths: readonly string[]) => createLucideIcon(name, paths.map((d, i) => ['path', { d, key: `p${i}` }]));
export const Lungs = make('lungs', P.lungs);
export const Stomach = make('stomach', P.stomach);
export const Skin = make('skin', P.skin);
export const PregnantWoman = make('pregnant-woman', P.pregnant);

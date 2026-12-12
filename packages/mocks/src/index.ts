export * from './api';
export { areaNames, areaCoords, specialtyNames } from './doctors';
export const specialtyIds = ['general', 'internal', 'pediatrics', 'dermatology', 'gynecology', 'cardiology', 'chest', 'gastro', 'endocrinology', 'surgery'] as const;
export const areaIds = ['nasr_city', 'mataria', 'alexandria', 'damanhour', 'kom_hamada', 'itay_elbaroud', 'beheira', 'kafr_elsheikh', 'desouk', 'baltim', 'tanta', 'mahalla', 'qutur', 'kafr_elzayat', 'menoufia', 'sharkia', 'damietta', 'canal', 'beni_suef', 'assiut', 'sohag', 'qena', 'libya'] as const;
/** Areas outside Egypt — the finder groups them under "Outside Egypt" */
export const abroadAreas: readonly string[] = ['libya'];
export const isAbroad = (a?: string) => !!a && abroadAreas.includes(a);
export const countryIds = ['eg', 'ly'] as const;
/** Country of a territory */
export const countryOf = (a?: string): 'eg' | 'ly' => (a === 'libya' ? 'ly' : 'eg');

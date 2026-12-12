export * from './api';
export { areaNames, areaCoords, specialtyNames } from './doctors';
export const specialtyIds = ['general', 'internal', 'pediatrics', 'dermatology', 'gynecology', 'cardiology', 'chest', 'gastro', 'endocrinology', 'surgery'] as const;
export const areaIds = ['nasr_city', 'mataria', 'alexandria', 'damanhour', 'kom_hamada', 'itay_elbaroud', 'beheira', 'kafr_elsheikh', 'desouk', 'baltim', 'tanta', 'mahalla', 'qutur', 'kafr_elzayat', 'menoufia', 'sharkia', 'damietta', 'canal', 'beni_suef', 'assiut', 'sohag', 'qena', 'libya', 'baghdad'] as const;
export { countryOf } from './areas';

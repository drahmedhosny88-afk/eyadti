import type { CountryId } from '@eyadti/types';

/** Country of a territory (every area not listed here is in Egypt) */
const areaCountry: Record<string, CountryId> = { libya: 'ly', baghdad: 'iq' };
export const countryOf = (a?: string): CountryId => (a && areaCountry[a]) || 'eg';

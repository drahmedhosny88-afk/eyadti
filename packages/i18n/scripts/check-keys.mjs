// Ensures ar.json and en.json have identical key sets.
import { readFileSync } from 'node:fs';
const load = (f) => JSON.parse(readFileSync(new URL(`../src/${f}`, import.meta.url)));
const flat = (o, p = '') => Object.entries(o).flatMap(([k, v]) => (typeof v === 'object' ? flat(v, `${p}${k}.`) : [`${p}${k}`]));
const a = new Set(flat(load('ar.json'))), e = new Set(flat(load('en.json')));
const missAr = [...e].filter((k) => !a.has(k)), missEn = [...a].filter((k) => !e.has(k));
if (missAr.length || missEn.length) { console.error({ missAr, missEn }); process.exit(1); }
console.log(`i18n OK — ${a.size} keys in both locales`);

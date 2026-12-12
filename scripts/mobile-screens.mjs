// Screenshots of the Expo app (web export) for QA — AR + EN, phone viewport.
// Usage: node scripts/mobile-screens.mjs [baseUrl] [filter]
import { createRequire } from 'node:module';
import { mkdirSync } from 'node:fs';
const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const base = process.argv[2] ?? 'http://localhost:8081';
const filter = process.argv[3];
const out = new URL('../docs/screens/mobile/', import.meta.url).pathname; mkdirSync(out, { recursive: true });

const signed = { signedIn: true, onboarded: true };
const screens = [
  ['01-welcome', '/welcome', { signedIn: false, onboarded: false }],
  ['02-invite', '/invite/heba-antar', { signedIn: false }],
  ['03-phone', '/auth/phone', { signedIn: false }],
  ['04-otp', '/auth/otp', { signedIn: false }],
  ['05-profile', '/onboarding/profile', { signedIn: false }],
  ['06-medical', '/onboarding/medical', { signedIn: false }],
  ['07-family', '/onboarding/family', signed],
  ['08-consent', '/onboarding/consent', { signedIn: false }],
  ['10-home', '/', signed],
  ['10b-home-guest', '/', { signedIn: false, guest: true }],
  ['11-triage', '/triage', signed],
  ['12-doctors', '/doctors', signed],
  ['13-doctor', '/doctor/d1', signed],
  ['13b-doctor-joining', '/doctor/d4', signed],
  ['14-book-type', '/book/d1/type?type=virtual', { ...signed, booking: { doctorId: 'd1', type: 'virtual' } }],
  ['15-book-slot', '/book/d1/slot', { ...signed, booking: { doctorId: 'd1', type: 'virtual' } }],
  ['16-book-summary', '/book/d2/summary', { ...signed, booking: { doctorId: 'd2', type: 'physical', slotStart: new Date(Date.now() + 2 * 864e5).toISOString().slice(0, 11) + '10:00:00.000Z' } }],
  ['17-fawry', '/book/d7/fawry?appt=a3', signed],
  ['18-confirmed', '/book/d1/confirmed?appt=a1', signed],
  ['19-appointments', '/appointments', signed],
  ['20-appt-cancel', '/appointment/a2?action=cancel', signed],
  ['21-notifications', '/notifications', signed],
  ['22-prep', '/visit/a1/prep', signed],
  ['23-checkin', '/visit/a2/checkin', signed],
  ['24-waiting', '/visit/a1/waiting', signed],
  ['25-call', '/visit/a1/call', signed],
  ['26-no-show', '/visit/a1/no-show', signed],
  ['27-summary', '/visit/a4/summary', signed],
  ['28-fulfilment', '/visit/a4/fulfilment', signed],
  ['29-followup', '/visit/a4/followup', signed],
  ['30-review', '/visit/a4/review', signed],
  ['31-records', '/records', signed],
  ['32-account', '/account', signed],
  ['33-account-dev', '/account/dev', signed],
  ['34-gallery', '/gallery', signed],
];
const browser = await chromium.launch();
let errors = 0;
for (const locale of ['ar', 'en']) {
  for (const [name, path, st] of screens) {
    if (filter && !name.includes(filter)) continue;
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
    const state = { locale, digits: 'western', theme: 'light', guest: false, medicalSkipped: false, fulfilmentFlag: false, ...st };
    await ctx.addInitScript((s) => { localStorage.setItem('eyadti-app', JSON.stringify(s)); localStorage.removeItem('eyadti-scenario'); }, state);
    const page = await ctx.newPage();
    page.on('pageerror', (e) => { errors++; console.log(`  [${locale}/${name}] pageerror: ${e.message.split('\n')[0]}`); });
    page.on('console', (m) => { if (m.type() === 'error') console.log(`  [${locale}/${name}] console: ${m.text().slice(0, 160)}`); });
    await page.goto(base + path, { waitUntil: 'networkidle' });
    await page.waitForTimeout(name.includes('call') ? 1500 : 1300);
    await page.screenshot({ path: `${out}${name}-${locale}.png` });
    console.log(`ok ${locale} ${name}`);
    await ctx.close();
  }
}
await browser.close();
console.log(errors ? `${errors} page errors` : 'no page errors');

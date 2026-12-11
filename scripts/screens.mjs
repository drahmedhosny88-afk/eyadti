// Screenshots of every web screen in Arabic + English, mobile + desktop → docs/screens/web
// Usage: start the web app on :3000, then `node scripts/screens.mjs [filter]`
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');
import { mkdirSync } from 'node:fs';

const BASE = process.env.BASE ?? 'http://localhost:3000';
const OUT = new URL('../docs/screens/web/', import.meta.url).pathname;
mkdirSync(OUT, { recursive: true });
const filter = process.argv[2];

const signedIn = { signedIn: true, onboarded: true, guest: false, locale: 'ar', digits: 'western', theme: 'light', booking: {} };
const guest = { signedIn: false, onboarded: false, guest: false, booking: {} };
// [name, path, state, opts]
const screens = [
  ['site-home', '/', null, { full: true }], ['site-directory', '/doctors', null, { full: true }], ['site-doctor', '/doctors/ahmed-saleh', null, { full: true }],
  ['site-specialty', '/specialties/cardiology', null], ['site-for-doctors', '/for-doctors', null, { full: true }], ['site-help', '/help', null],
  ['site-legal', '/legal/privacy', null], ['site-download', '/download', null], ['gallery', '/gallery', null, { full: true }],
  ['01-invite', '/app/invite/ahmed-saleh', guest], ['01b-invite-invalid', '/app/invite/nope', guest], ['02-welcome', '/app/welcome', guest], ['03-phone', '/app/auth/phone', guest], ['03b-otp', '/app/auth/otp', guest],
  ['04-profile', '/app/onboarding/profile', guest], ['05-medical', '/app/onboarding/medical', guest], ['06-family', '/app/onboarding/family', guest], ['07-consent', '/app/onboarding/consent', guest],
  ['08-home', '/app', signedIn, { full: true }], ['09-triage', '/app/triage', signedIn], ['10-search', '/app/doctors', signedIn], ['10b-search-empty', '/app/doctors?q=zzzz', signedIn],
  ['11-doctor-profile', '/app/doctors/d1', signedIn, { full: true }], ['12-type', '/app/book/d1/type?type=virtual', signedIn], ['13-slot', '/app/book/d1/slot?type=virtual', signedIn],
  ['15b-fawry', '/app/book/d7/fawry?appt=a3', signedIn], ['15a-failed', '/app/book/d1/failed?appt=a1&reason=payment_declined', signedIn],
  ['17-appointments', '/app/appointments', signedIn], ['17b-cancel', '/app/appointments/a2?action=cancel', signedIn], ['17c-reschedule', '/app/appointments/a2?action=reschedule', signedIn],
  ['18-notifications', '/app/notifications', signedIn, { full: true }], ['19-prep', '/app/visit/a1/prep', signedIn], ['20-checkin', '/app/visit/a2/checkin', signedIn],
  ['21-waiting', '/app/visit/a1/waiting', signedIn], ['22-call', '/app/visit/a1/call', signedIn], ['24-no-show', '/app/visit/a1/no-show', signedIn],
  ['25-summary', '/app/visit/a4/summary', signedIn, { full: true }], ['26-fulfilment', '/app/visit/a4/fulfilment', signedIn], ['27-followup', '/app/visit/a4/followup', signedIn], ['28-review', '/app/visit/a4/review', signedIn],
  ['records', '/app/records', signedIn], ['account', '/app/account', signedIn, { full: true }], ['account-dev', '/app/account/dev', signedIn], ['guest-gate', '/app/appointments', { ...guest, guest: true }],
];
const viewports = { mobile: { width: 390, height: 844 }, desktop: { width: 1366, height: 860 } };

const browser = await chromium.launch();
for (const [vpName, vp] of Object.entries(viewports)) {
  const ctx = await browser.newContext({ viewport: vp, deviceScaleFactor: 1, permissions: [] });
  for (const [name, path, state, opts = {}] of screens) {
    if (filter && !name.includes(filter)) continue;
    for (const lang of ['ar', 'en']) {
      const page = await ctx.newPage();
      if (state) await page.addInitScript((s) => { localStorage.setItem('eyadti-app', JSON.stringify(s)); }, state);
      else await page.addInitScript(() => localStorage.removeItem('eyadti-app'));
      const url = BASE + (lang === 'en' ? `/en${path === '/' ? '' : path}` : path);
      try {
        await page.goto(url, { waitUntil: 'networkidle' });
        await page.waitForTimeout(name.includes('call') || name.includes('waiting') ? 1200 : 900);
        await page.screenshot({ path: `${OUT}${name}.${lang}.${vpName}.png`, fullPage: !!opts.full });
      } catch (e) { console.error('FAIL', name, lang, vpName, e.message); }
      await page.close();
    }
  }
  await ctx.close();
}
await browser.close();
console.log('done →', OUT);

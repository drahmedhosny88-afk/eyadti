// Flow checks against the Expo web export (node scripts/mobile-e2e.mjs [baseUrl])
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const base = process.argv[2] ?? 'http://localhost:8081';
const browser = await chromium.launch();
const results = [];
async function flow(name, state, fn) {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } });
  await ctx.addInitScript((s) => { if (!sessionStorage.getItem('seeded')) { localStorage.setItem('eyadti-app', JSON.stringify(s)); localStorage.removeItem('eyadti-scenario'); sessionStorage.setItem('seeded', '1'); } }, { locale: 'en', digits: 'western', theme: 'light', ...state });
  const page = await ctx.newPage(); const errs = []; page.on('pageerror', (e) => errs.push(e.message));
  try { await fn(page); if (errs.length) throw new Error(errs[0]); results.push([name, 'PASS']); }
  catch (e) { results.push([name, 'FAIL ' + e.message.split('\n')[0]]); await page.screenshot({ path: `/tmp/claude-0/s/195576560231/scratchpad/fail-${name}.png` }); }
  await ctx.close();
}
// expo-router keeps earlier stack screens mounted (hidden) — only act on visible elements
const vis = (l) => l.filter({ visible: true }).last();
const click = (p, text) => vis(p.getByText(text, { exact: true })).click();
const see = (p, text) => vis(p.getByText(text)).waitFor({ timeout: 8000 });
/** Click the first free slot; if today is fully booked (late in the day), move to the next day */
const pickSlot = async (p) => {
  const slot = () => p.locator('[role=button]:not([disabled]):not([aria-disabled="true"])').filter({ hasText: /^\d{1,2}:\d{2} (AM|PM)$/, visible: true }).first();
  for (let i = 1; i < 7; i++) {
    try { await slot().waitFor({ timeout: 3000 }); break; } catch { await vis(p.getByText(String(new Date(Date.now() + i * 864e5).getDate()), { exact: true })).click(); }
  }
  await slot().click();
};

await flow('finder-specialty-area-doctor-slot', { signedIn: true, onboarded: true }, async (p) => {
  await p.goto(base + '/doctors'); await see(p, 'Which specialty do you need?'); await click(p, 'Dermatology');
  await see(p, 'Choose the area'); await click(p, 'Nasr City');
  await see(p, 'Choose your doctor'); await see(p, 'Dr. Heba Antar'); await click(p, 'Choose');
  await see(p, 'Pick a date and time'); await pickSlot(p); await click(p, 'Continue');
  await see(p, 'Booking summary');
});
await flow('guest-book-signin-return', { signedIn: false, onboarded: true }, async (p) => {
  await p.goto(base + '/welcome'); await click(p, 'Browse as guest'); await see(p, 'Book a doctor');
  await p.goto(base + '/doctor/d1'); await click(p, 'Book video visit');
  await see(p, 'How would you like to see the doctor?'); await click(p, 'Continue');
  await see(p, 'Choose a date and time'); await pickSlot(p); await click(p, 'Continue');
  await see(p, 'Sign in to book'); await p.getByText('Continue with phone').last().click();
  await vis(p.getByLabel('Mobile number')).fill('1012345678'); await click(p, 'Send code');
  await see(p, 'Enter the code'); await p.keyboard.type('123456');
  await see(p, 'Booking summary');
});
await flow('otp-wrong-then-lock', { signedIn: false }, async (p) => {
  await p.goto(base + '/auth/phone'); await vis(p.getByLabel('Mobile number')).fill('1012345678'); await click(p, 'Send code');
  await see(p, 'Enter the code');
  for (let i = 0; i < 5; i++) { await p.keyboard.type('111111'); await p.waitForTimeout(900); for (let j = 0; j < 6; j++) await p.keyboard.press('Backspace'); }
  await see(p, /locked|Too many/i);
});
await flow('triage-red-flag', { signedIn: true, onboarded: true }, async (p) => {
  await p.goto(base + '/triage'); await click(p, 'Fever'); await p.getByRole('radio').first().click(); await p.getByRole('radio').first().click();
  await p.getByRole('checkbox').first().click(); await click(p, 'Continue'); await see(p, '123');
});
await flow('virtual-card-success', { signedIn: true, onboarded: true }, async (p) => {
  await p.goto(base + '/book/d1/type?type=virtual'); await click(p, 'Continue');
  await pickSlot(p); await click(p, 'Continue');
  await click(p, 'Continue to payment');
  await vis(p.getByLabel('Card number')).fill('4242 4242 4242 4242'); await vis(p.getByText(/^Pay EGP/)).click();
  await see(p, "You're booked!");
});
await flow('payment-declined', { signedIn: true, onboarded: true }, async (p) => {
  await p.goto(base + '/book/d1/type?type=virtual'); await click(p, 'Continue');
  await pickSlot(p); await click(p, 'Continue');
  await click(p, 'Continue to payment'); await vis(p.getByLabel('Card number')).fill('4000 0000 0000 0002'); await vis(p.getByText(/^Pay EGP/)).click();
  await see(p, 'Payment didn'); await click(p, 'Try again');
});
await flow('fawry-pending-confirmed', { signedIn: true, onboarded: true }, async (p) => {
  await p.goto(base + '/book/d7/fawry?appt=a3'); await see(p, 'Reference code'); await click(p, 'Simulate payment received (demo)'); await see(p, "You're booked!");
});
await flow('ar-rtl', { signedIn: true, onboarded: true, locale: 'ar' }, async (p) => {
  await p.goto(base + '/'); await see(p, 'أهلًا');
  const dir = await p.evaluate(() => document.documentElement.dir); if (dir !== 'rtl') throw new Error('dir=' + dir);
});
await browser.close();
for (const [n, r] of results) console.log(r.padEnd(5).slice(0, 60), n);

// End-to-end smoke test of the edge flows in Brief §8 against the mock API.
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');
const B = process.env.BASE ?? 'http://localhost:3000';
const OUT = new URL('../docs/screens/web/', import.meta.url).pathname;
const browser = await chromium.launch();
const results = [];
async function flow(name, fn) {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } }); const p = await ctx.newPage();
  const errs = []; p.on('pageerror', (e) => errs.push(e.message));
  try { await fn(p); results.push([name, errs.length ? 'PASS (page errors: ' + errs.join('; ') + ')' : 'PASS']); }
  catch (e) { results.push([name, 'FAIL ' + e.message.split('\n')[0]]); await p.screenshot({ path: `${OUT}FAIL-${name}.png` }); }
  await ctx.close();
}
const signIn = (p) => p.addInitScript(() => { if (!localStorage.getItem('eyadti-app')) localStorage.setItem('eyadti-app', JSON.stringify({ signedIn: true, onboarded: true, booking: {} })); });

/** Click the first free slot; if today is fully booked (late in the day), move to the next day */
async function pickSlot(p, scope = '') {
  const slots = p.locator(`${scope}button[aria-pressed]:not([disabled])`);
  for (let i = 1; i < 7; i++) {
    try { await slots.first().waitFor({ timeout: 2500 }); break; } catch { await p.locator('[role=listbox] [role=option]').nth(i).click(); }
  }
  await slots.first().click();
}

await flow('finder-specialty-area-doctor-slot', async (p) => {
  await signIn(p); await p.goto(B + '/en/app/doctors'); await p.getByText('7 doctors').first().waitFor(); await p.waitForTimeout(500); await p.getByRole('button', { name: /Dermatology/ }).click(); await p.getByText('Choose the area').waitFor();
  await p.getByRole('button', { name: /Nasr City/ }).click(); await p.getByText('Dr. Heba Antar').first().waitFor();
  await p.getByRole('button', { name: 'Choose' }).click(); await p.getByText('Pick a date and time').waitFor();
  await pickSlot(p, 'section '); await p.getByRole('button', { name: 'Continue' }).click();
  await p.waitForURL('**/book/d1/summary**'); await p.getByText('Booking summary').first().waitFor();
});
await flow('10-guest-book-signin-return', async (p) => {
  await p.goto(B + '/en/app/welcome'); await p.getByRole('button', { name: 'Browse as guest' }).click();
  await p.waitForURL('**/app/doctors'); await p.goto(B + '/en/app/doctors/d1');
  await p.getByRole('link', { name: 'Book video visit' }).click(); await p.getByRole('button', { name: 'Continue' }).click();
  await pickSlot(p); await p.getByRole('button', { name: 'Continue' }).click();
  await p.getByText('Sign in to book').first().waitFor();
  await p.getByRole('dialog').getByRole('button', { name: 'Continue with phone' }).click();
  await p.getByLabel('Mobile number').fill('1012345678'); await p.getByRole('button', { name: 'Send code' }).click();
  await p.waitForURL('**/auth/otp'); await p.getByLabel('Digit 1').fill('1'); for (const [i, d] of [[2, '2'], [3, '3'], [4, '4'], [5, '5'], [6, '6']]) await p.getByLabel(`Digit ${i}`).fill(d);
  await p.waitForURL('**/onboarding/profile'); await p.getByLabel('Full name').fill('Sara Test'); await p.getByRole('radio', { name: 'Female' }).click(); await p.getByLabel('Date of birth').fill('1990-01-01');
  await p.getByRole('button', { name: 'Continue' }).click(); await p.getByRole('button', { name: 'Skip for now' }).click(); await p.getByRole('button', { name: 'Skip for now' }).click();
  await p.getByText('I have read and agree').click(); await p.getByRole('button', { name: 'Agree and continue' }).click();
  await p.waitForURL('**/book/d1/summary'); await p.getByText('Booking summary').first().waitFor();
});
await flow('2-otp-wrong-then-lock', async (p) => {
  await p.goto(B + '/en/app/auth/otp');
  for (let k = 0; k < 5; k++) { for (let i = 1; i <= 6; i++) await p.getByLabel(`Digit ${i}`).fill(i === 6 ? String(k) : '9'); await p.waitForTimeout(700); for (let i = 6; i >= 1; i--) await p.getByLabel(`Digit ${i}`).fill(''); }
  await p.getByText('Too many attempts').waitFor();
});
await flow('1-triage-red-flag', async (p) => {
  await signIn(p); await p.goto(B + '/en/app/triage');
  await p.getByRole('button', { name: 'Fever' }).click(); await p.getByRole('radio', { name: 'Today' }).click(); await p.getByRole('radio', { name: 'Severe' }).click();
  await p.getByRole('checkbox', { name: 'Chest pain or pressure' }).click(); await p.getByRole('button', { name: 'Continue' }).click();
  await p.getByRole('alertdialog').getByText('Call 123').waitFor(); await p.screenshot({ path: OUT + '09b-emergency.en.mobile.png' });
});
async function toPayment(p) {
  await signIn(p); await p.goto(B + '/en/app/book/d1/type?type=virtual'); await p.getByRole('button', { name: 'Continue' }).click();
  await pickSlot(p); await p.getByRole('button', { name: 'Continue' }).click();
  await p.getByRole('button', { name: 'Continue to payment' }).click(); await p.waitForURL('**/payment');
}
await flow('virtual-card-success', async (p) => {
  await toPayment(p); await p.getByLabel('Card number').fill('4242 4242 4242 4242'); await p.screenshot({ path: OUT + '15-payment.en.mobile.png' });
  await p.getByRole('button', { name: /^Pay/ }).click(); await p.waitForURL('**/confirmed**'); await p.getByText("You're booked!").waitFor();
  await p.screenshot({ path: OUT + '16-confirmation.en.mobile.png', fullPage: true });
});
await flow('4-payment-failed-retry', async (p) => {
  await toPayment(p); await p.getByLabel('Card number').fill('4000 0000 0000 0002'); await p.getByRole('button', { name: /^Pay/ }).click();
  await p.waitForURL('**/failed**'); await p.getByText("Payment didn't go through").first().waitFor(); await p.getByText(/Your slot is held|Slot held/).waitFor();
  await p.getByRole('button', { name: 'Use another method' }).click(); await p.waitForURL('**/payment');
});
await flow('5-fawry-pending-confirmed', async (p) => {
  await toPayment(p); await p.getByRole('radio', { name: /Fawry/ }).click(); await p.getByRole('button', { name: 'Get Fawry code' }).click();
  await p.waitForURL('**/fawry**'); await p.getByText('Reference code').first().waitFor(); await p.screenshot({ path: OUT + '15b-fawry-live.en.mobile.png' }); await p.getByRole('button', { name: /Simulate payment/ }).click(); await p.waitForURL('**/confirmed**');
});
await flow('3-slot-taken', async (p) => {
  await signIn(p); await p.goto(B + '/en/app/account/dev'); await p.getByRole('switch', { name: /slot taken/ }).click();
  await p.getByRole('link', { name: 'Doctors' }).first().click(); await p.goto(B + '/en/app/doctors/d1');
  await p.getByRole('link', { name: 'Book video visit' }).click(); await p.getByRole('button', { name: 'Continue' }).click();
  await pickSlot(p); await p.getByRole('button', { name: 'Continue' }).click();
  await p.getByRole('button', { name: 'Continue to payment' }).click(); await p.getByText('that slot was just taken').waitFor(); await p.waitForURL('**/slot');
});
await flow('6-cancel-refund-preview', async (p) => {
  await signIn(p); await p.goto(B + '/en/app/appointments'); await p.getByRole('link', { name: 'Cancel' }).first().click();
  await p.getByRole('dialog').waitFor(); await p.getByRole('dialog').getByRole('button', { name: 'Cancel visit' }).click(); await p.waitForURL('**/appointments');
});
await flow('8-poor-connection-fallback', async (p) => {
  await signIn(p); await p.goto(B + '/en/app/visit/a1/call'); await p.getByRole('button', { name: 'Simulate poor connection' }).click();
  await p.getByText('Your connection is weak').waitFor(); await p.screenshot({ path: OUT + '23-fallback.en.mobile.png' });
  await p.getByRole('button', { name: 'Switch to audio' }).click(); await p.getByText('Audio only').waitFor();
});
await flow('9-low-rating-reentry', async (p) => {
  await signIn(p); await p.goto(B + '/en/app/visit/a4/review'); await p.getByRole('radio', { name: '1' }).click(); await p.getByRole('button', { name: 'Submit review' }).click();
  await p.getByText('Need help?').waitFor(); await p.screenshot({ path: OUT + '28b-low-rating.en.mobile.png' });
  await p.getByRole('button', { name: 'Find another doctor' }).click(); await p.waitForURL('**/doctors?specialty=internal');
});
await flow('7-doctor-no-show', async (p) => {
  await signIn(p); await p.goto(B + '/en/app/account/dev'); await p.getByRole('switch', { name: /no-show/i }).click();
  await p.getByRole('link', { name: 'Appointments' }).first().click(); await p.getByRole('link', { name: 'Join' }).first().click();
  await p.waitForURL('**/no-show', { timeout: 15000 }); await p.getByText('Full refund').waitFor();
});
await flow('ar-booking-rtl', async (p) => {
  await signIn(p); await p.goto(B + '/app/book/d1/type?type=virtual'); await p.getByRole('button', { name: 'متابعة' }).click();
  await pickSlot(p); await p.getByRole('button', { name: 'متابعة' }).click();
  await p.getByText('سياسة الإلغاء والاسترداد').waitFor(); await p.screenshot({ path: OUT + '14-summary.ar.mobile.png', fullPage: true });
});
await browser.close();
for (const [n, r] of results) console.log(r.startsWith('PASS') ? '✓' : '✗', n, '—', r);
process.exit(results.some(([, r]) => !r.startsWith('PASS')) ? 1 : 0);

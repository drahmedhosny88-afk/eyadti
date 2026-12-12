# Eyadti (عيادتي) — UI build

UI-only build of the Eyadti patient experience, per `Eyadti_UI_Build_Brief.md`:

| Surface | Where | Stack |
|---|---|---|
| Patient mobile app (screens 1–28 + Records + Account) | `apps/mobile` | Expo SDK 58, expo-router, NativeWind |
| Public website (SEO marketing, directory, doctor pages, specialties, for-doctors, help, legal, download) | `apps/web` → `/`, `/en/...` | Next.js 16 (App Router), Tailwind |
| Patient web app (`/app/*`, responsive; desktop booking with sticky summary) | `apps/web` → `/app/...` | same |

Shared packages: `tokens` (colours, gradients, type, Tailwind preset), `i18n` (AR/EN strings, 756 keys, parity-checked), `types`, `core` (policy config §13.1, triage, formatting, analytics stubs, app store), `mocks` (25 doctors, seed patient, service layer), `ui-mobile` (RN component library).

Arabic (RTL) is the default; English (LTR) is a toggle everywhere and mirrors layout and directional icons.

## Run it

```bash
pnpm install
```

```bash
pnpm dev:web        # http://localhost:3000  (Arabic) · /en (English) · /app (web app) · /gallery
```

```bash
pnpm dev:mobile     # Expo dev server — press i / a / w (iOS, Android, web)
```

Checks:

```bash
pnpm typecheck && pnpm i18n:check
```

QA (need a running server — web on :3000, mobile web export served on :8081):

```bash
pnpm e2e            # 12 web edge-flow tests
pnpm e2e:mobile     # 7 mobile flow tests
pnpm screens        # web screenshots AR/EN × mobile/desktop → docs/screens/web
pnpm screens:mobile # app screenshots AR/EN → docs/screens/mobile
```

## Demo triggers (all mocked)

| Flow | How |
|---|---|
| OTP | `123456` works · `000000` expired · 5 wrong codes → locked |
| Card declined | card number ending `0002` |
| Fawry pending → confirmed | pay with Fawry, then "Simulate payment received" |
| Promo code | `EYADTI10` |
| Slot taken, payment failure, network errors, poor connection, doctor late / no-show, Fulfilment flag | Account → **Demo scenario controls** |
| Red-flag emergency | Triage → tick any red-flag symptom |
| Guest → sign-in → return to same step | browse as guest, book, sign in at the summary step |

## What is mocked

Everything behind `packages/mocks/src/api.ts` (one service layer, shared by web and mobile, in-memory with simulated latency): auth/OTP, patient profile, doctor directory and slots, holds/payments (card, wallet, InstaPay, Fawry), appointments, check-in queue, video session, visit summaries and ERP e-prescriptions, uploads, reviews, notifications, doctor leads. Also mocked: camera/video streams (placeholder tiles), maps (static tile + deep link), calendar export (.ics), push/SMS/WhatsApp (in-app previews), analytics (`track()` no-op sink).

## Deviations from the brief

- **No MSW**: both apps call the same in-memory service layer instead (swap `api` for real clients later).
- **No Storybook**: a component gallery page covers every component and variant — web `/gallery`, mobile Account → Component gallery.
- Doctor `title` and `about` are localized objects (`{ ar, en }`).
- A "Demo scenario controls" screen was added to reach the §8 edge flows on demand.

## Open items (need EGPI input)

- Final logo and app icon (placeholder shield mark used)
- Partner pharmacy and lab names for Fulfilment (shown as "Pharmacy A (mock)")
- Legal texts — privacy, terms, tele-consultation consent and refund policy pages are placeholders marked **LEGAL REVIEW REQUIRED**
- Real store links, support WhatsApp number, production domain

## Physician roster

`packages/mocks/src/doctors.ts` holds the 51 physicians from the *Telemedicine leads* sheet — name, specialty, territory and
onboarding status only. Fees and time slots are placeholders. Ratings, reviews, syndicate numbers, years of experience and
titles are deliberately left empty for real physicians. Doctors not yet onboarded show "Joining soon" and can't be booked.
The sample patient's history belongs to a hidden demo account (`d0`).

## Hosted preview (Claude artifact)

```bash
pnpm export:mobile-web
python3 scripts/package-artifact.py <export-dir> <out-dir>
```
Then publish `<out-dir>` as a multi-file artifact.

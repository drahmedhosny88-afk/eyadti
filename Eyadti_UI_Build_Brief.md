# Eyadti (عيادتي) Telemedicine: UI Build Brief for Claude Code

> **How to use this file:** put it in the root of an empty repo and tell Claude Code:
> *"Read Eyadti_UI_Build_Brief.md and build the UI exactly as specified, milestone by milestone. Ask me before changing scope."*

---

## 0. Context

**Eyadti (عيادتي)** is an Egyptian clinic-management ERP from EGPI. Doctors who use the ERP get a patient-facing telemedicine and booking platform. Patients can:

- find a doctor (often their own doctor, who invites them with a QR code at the clinic)
- book a **virtual** (video) or **physical** (in-clinic) visit
- pay online
- attend a non-recorded video consultation
- get a visit summary, e-prescription, and follow-up

The platform is open to **all doctors**. For doctors who use the Eyadti ERP, every visit and e-prescription syncs with their ERP record. This connection to the ERP is the product's main advantage over competitors, so it should be visible in the UI (for example "Your doctor already uses Eyadti", or "Slots are live from your doctor's clinic").

**Market:** Egypt. **Default language:** Arabic (RTL). English is a secondary language. **Currency:** EGP. **Phone format:** +20 1X XXXX XXXX.

---

## 1. Scope of this build

Build **UI only**, with realistic mock data and mocked APIs. There is no real backend, payment, or video integration yet. Design every API call behind a service layer so the real backend can be plugged in later.

| Surface | What to build |
|---|---|
| **Patient mobile app** | iOS and Android, covering the full patient journey (Section 6) |
| **Website: public** | Marketing site, doctor directory and SEO doctor pages, a "For doctors" page, help, and legal pages (Section 7) |
| **Website: patient web app** | The same booking journey as the mobile app, responsive, for patients who do not install the app |

**Out of scope for now:** the doctor dashboard (it lives in the Eyadti ERP), the admin panel, and real integrations.

### Definition of done
- Every screen in Sections 6 and 7 exists, can be reached, and is navigable end to end with mock data.
- Every screen has **loading, empty, and error** states.
- Arabic RTL and English LTR both work through a language toggle. Layout mirrors correctly, including icons with direction such as arrows and chevrons.
- Light mode is required. Dark mode is a nice-to-have, so build the tokens to support it.
- Accessibility: WCAG 2.1 AA contrast, touch targets of at least 44×44, and screen-reader labels on all interactive elements.
- A Storybook (web) or component gallery screen (app) shows every component and its variants.

---

## 2. Tech stack (recommended; keep it unless there is a strong reason to change)

Use a monorepo (pnpm workspaces + Turborepo):

```
eyadti/
├─ apps/
│  ├─ mobile/        # Expo (React Native) + Expo Router + NativeWind
│  └─ web/           # Next.js (App Router) + Tailwind CSS + shadcn/ui
├─ packages/
│  ├─ tokens/        # design tokens (colors, type, spacing, radius) → Tailwind preset + RN theme
│  ├─ ui-mobile/     # RN components
│  ├─ i18n/          # ar.json, en.json, shared keys, RTL helpers
│  ├─ types/         # shared TypeScript models (Section 9)
│  └─ mocks/         # mock data + mock API service (MSW for web, in-memory for mobile)
```

- TypeScript in strict mode everywhere.
- Forms: react-hook-form + zod.
- State: Zustand for app state and TanStack Query for server state against the mocks.
- i18n: i18next. Arabic is the default. Store all strings in JSON and never hard-code copy.
- Icons: lucide (web) and lucide-react-native (mobile).
- Dates: date-fns with the `ar-EG` locale. Show times in 12h format with ص/م in Arabic.
- Numbers: Western digits (0–9) by default, with a setting toggle for Arabic-Indic digits (٠–٩).

---

## 3. Design system

### 3.1 Brand tokens (taken from the live Eyadti ERP login page, https://wh-clinic.com/login)

The patient app and website must look like the same family as the doctors' ERP. All values below were read from that page's computed styles; they map closely to the Tailwind teal, cyan, blue and slate scales.

**Signature gradients**

| Token | Value | Use |
|---|---|---|
| `gradient-brand` | `linear-gradient(120deg, #0D9488 0%, #0E7490 45%, #2563EB 100%)` | Primary buttons, active step, key CTAs |
| `gradient-hero` | `linear-gradient(155deg, #042F2E 0%, #064E4B 28%, #0B4A6F 62%, #0A2A5C 100%)` | Welcome screen, website hero, auth side panel, splash |
| `gradient-highlight` | `linear-gradient(90deg, #5EEAD4, #93C5FD)` | Highlighted words in headlines on dark backgrounds (e.g. "connected care.") |
| Hero glows | radial `rgba(45,212,191,.55)`, `rgba(59,130,246,.55)`, `rgba(251,191,36,.22)` → transparent | Soft blurred blobs behind hero content (optional, subtle) |

**Solid colors**

| Token | Value | Use |
|---|---|---|
| `primary-600` | `#0D9488` | Primary solid color, focus ring, input focus border, links |
| `primary-700` | `#0F766E` | Pressed state |
| `primary-300` | `#5EEAD4` | Accent text / icons on dark backgrounds |
| `primary-100` | `#99F6E4` | Badges on dark backgrounds |
| `primary-50` | `#F0FDFA` | Selected chips, soft tinted backgrounds |
| `secondary-600` | `#2563EB` | Secondary accent (end of brand gradient), info |
| `cyan-700` | `#0E7490` | Mid-gradient, secondary buttons text |
| `ink-900` | `#0F172A` | Primary text, headings on light |
| `ink-500` | `#64748B` | Secondary text |
| `ink-400` | `#94A3B8` | Placeholders, disabled, inactive icons |
| `border` | `#DFE7EC` | Input and card borders, dividers |
| `bg` | `#F8FBFC` | App/page background |
| `bg-alt` | `#F3F7F8` | Input fill, section backgrounds |
| `surface` | `#FFFFFF` | Cards, sheets |
| `overlay-dark` | `rgba(4,30,40,.32)` / `rgba(4,30,40,.38)` | Glass cards on the dark hero (with 1px border `rgba(255,255,255,.09–.12)`) |
| `success` | `#16A34A` | Confirmed, paid |
| `warning` | `#D97706` | Reminders, pending payment |
| `danger` | `#E11D48` | Errors, **emergency / red flags** only |

**Icon tiles** (rounded squares with white icon, as on the ERP login role cards and Mission/Vision cards): teal `#2DD4BF→#0F766E`, blue `#60A5FA→#1D4ED8`, amber `#FBBF24→#D97706`, rose `#FB7185→#E11D48`, teal-blue `#14B8A6→#2563EB` (all 135deg). Use them for specialties, Home quick actions and the website "how it works" steps.

All text/background pairs must pass WCAG AA. White text on `gradient-brand` is fine; never put `ink-500` text on the dark hero.

### 3.2 Typography (same as the ERP)
- Latin: **Plus Jakarta Sans**. Arabic: **Cairo**. CSS stack: `"Plus Jakarta Sans", Cairo, system-ui, sans-serif`. When the UI language is Arabic, put Cairo first.
- Headings: weight **800** (as on the ERP). Body 400, labels and buttons 600.
- Scale: 32 / 24 / 20 / 16 (body) / 14 / 12. Line height 1.5 (Latin), 1.6–1.7 (Arabic).
- The ERP shows bilingual labels (English + smaller Arabic under or beside it, e.g. "Role / الدور"). Do **not** do this in the patient app: show one language at a time, set by the language toggle. Bilingual labels are allowed only on the website's "For doctors" page to echo the ERP.

### 3.3 Spacing, radius, elevation
- Spacing scale: 4 / 8 / 12 / 16 / 24 / 32 / 48.
- Radius: **10–12** (inputs, buttons; the ERP uses 10–12px), 16 (cards), 20 (sheets and modals), full (avatars, pills).
- Inputs: `bg-alt` fill, 1px `border`, leading icon in `ink-400`; on focus, border `primary-600` + soft teal ring.
- Shadows: one soft card shadow. Prefer borders over heavy shadows. Clean, clinical and modern, matching the ERP.

### 3.4 Core components (build these first)
`Button` (primary / secondary / ghost / danger; loading state) · `Input` · `PhoneInput (+20)` · `OTPInput (6 digits)` · `Select` · `Chip/FilterChip` · `Badge` (Online now, Verified, New) · `Avatar` · `DoctorCard` · `SlotPicker` (day strip + time grid) · `AppointmentCard` · `StepProgress` · `PriceRow` · `PaymentMethodTile` · `Banner` (info / warning / danger) · `EmptyState` · `ErrorState` · `Skeleton` · `BottomSheet` · `Modal` · `Toast` · `RatingStars` · `FileUploadTile` · `TabBar` · `TopBar` · `LanguageToggle` · `EmergencyBanner`.

---

## 4. Information architecture (mobile app)

**Bottom tabs (RTL order is mirrored automatically):**
1. **الرئيسية Home**
2. **الأطباء Doctors** (search)
3. **مواعيدي Appointments**
4. **ملفي الطبي Records** (visit summaries, prescriptions, uploaded files)
5. **حسابي Account** (profile, family members, payment methods, language, help, legal)

A **profile switcher** at the top of Home and the booking flow lets the user choose who the visit is for: self, child, or parent.

---

## 5. Global UX rules

1. **Emergency first.** If a red flag shows up in triage, interrupt the flow with a full-screen `EmergencyBanner`: "قد تكون حالتك طارئة. اتصل بالإسعاف 123 أو توجّه لأقرب طوارئ." It has two buttons: **Call 123** and **Nearest ER (maps)**. The user cannot continue booking a virtual visit from that screen.
2. **Trust signals everywhere:** a "Verified license" badge on doctors, "الجلسة غير مسجلة / Session not recorded" before and inside the call, and the refund policy shown **before** payment.
3. **Price is always visible** before the user commits.
4. **Every async action** has loading, success, and failure states, and every failure offers a way forward (retry, another method, contact support).
5. **Short forms.** Ask only what is needed at each step. Medical profile fields can be skipped and completed later.
6. **Physical and virtual paths** share steps up to Confirmation, then split (Section 6).

---

## 6. Patient journey: screen-by-screen spec

The numbering follows the revised user flow. ⭐ = new step, ✏️ = modified step, plain = existing step.

### Phase 1: Discover and join
| # | Screen | Key elements | States and notes |
|---|---|---|---|
| 1 ⭐ | **Splash / Deep-link landing** | If the app was opened from a clinic QR or invite link, show "دكتور [Name] بيدعوك على عيادتي" with the doctor card and a **Continue** button | Invalid or expired link → fall back to the normal welcome |
| 2 ✏️ | **Welcome** | Logo, a 3-slide value carousel (Book in seconds · Your doctor, from home · Your records in one place), **Continue with phone**, **Browse as guest**, language toggle | Guests can browse doctors. Booking asks them to sign in |
| 3 ✏️ | **Phone + OTP** | PhoneInput (+20) → OTPInput, 60s resend timer | Wrong OTP, expired OTP, too many attempts |
| 4 ⭐ | **Basic profile** | Name, gender, date of birth | Required |
| 5 ⭐ | **Medical profile** (skippable) | Chronic conditions (multi-select chips + "other"), allergies, current medications, blood type | "Skip for now" → a reminder card on Home |
| 6 ⭐ | **Family members** (skippable) | Add a child or parent with name, relation, and DOB | Reachable later from Account |
| 7 ⭐ | **Consent** | Plain-language summary of data use (Egypt PDPL 151/2020), tele-consultation terms, "Session not recorded" statement, links to full texts, **required checkbox** + **Agree** | Cannot proceed without consent. Store version and timestamp |

### Phase 2: Find and choose
| # | Screen | Key elements | States and notes |
|---|---|---|---|
| 8 ✏️ | **Home** | Profile switcher, search bar, **"How do you feel?"** (opens triage), **Upcoming visit** card (join or directions + countdown), **My doctors** (quick rebook), specialties grid, "Online now" doctors carousel, profile-completion nudge | Empty state for new users: "No visits yet. Find a doctor" |
| 9 ⭐ | **Smart triage** | 3–5 step questionnaire: main symptom (chips) → duration → severity → red-flag questions (chest pain, difficulty breathing, fainting, severe bleeding, stroke signs) → result: **suggested specialty** + "See doctors" | Any red flag → `EmergencyBanner` (Rule 5.1). Disclaimer: "This is guidance, not a diagnosis" |
| 10 | **Doctor search / filter** | Search field, filter chips (specialty, Online now, virtual/physical, price range, area, gender, language, rating), sort (soonest slot, price, rating), list of `DoctorCard` (photo, name, specialty, ⭐ rating + count, fee, next available slot, Online-now badge, Verified badge) | Empty results → suggest clearing filters |
| 11 ⭐ | **Doctor profile** | Header (photo, name, title, specialty, Verified license with syndicate number), fees (virtual / physical), rating and reviews, about, languages, clinic address + map (physical), next slots preview, **Book virtual** / **Book clinic visit** | Doctor offline → show next available slot |

### Phase 3: Book and pay
| # | Screen | Key elements | States and notes |
|---|---|---|---|
| 12 | **Attendance type** | Two large tiles: **Video consultation** / **Clinic visit** with price and duration | Pre-selected if chosen on the profile |
| 13 ✏️ | **Date and time** | `SlotPicker`: 14-day strip plus time grid grouped by morning/evening, note "Live from the clinic's schedule" (Eyadti-clinic doctors only) | Slot taken meanwhile → toast + refresh |
| 14 ⭐ | **Booking summary** | Patient (with profile switcher), doctor, type, date/time, fee breakdown, promo code field, **cancellation and refund policy** (expandable), for physical visits: "Pay at clinic" by default, or online prepayment if the doctor requires it or the patient has 2+ no-shows (Section 13.1), **Confirm** | Policy must be visible before payment |
| 15 ✏️ | **Payment** | `PaymentMethodTile` list: Card (Visa / Mastercard / **Meeza**), mobile wallet, **InstaPay**, **Fawry** (shows reference code + expiry), saved cards | Virtual: payment required. Physical: skipped unless prepayment is required |
| 15a ⭐ | **Payment failed** | Reason (when known), **Retry**, **Use another method**, support link. The booking is held for 10 minutes with a countdown | Hold expires → slot released + message |
| 15b | **Fawry pending** | Reference code, amount, expiry, "Copy code", "How to pay" | Status changes to Confirmed when paid (mock) |

### Phase 4: Prepare
| # | Screen | Key elements | States and notes |
|---|---|---|---|
| 16 ✏️ | **Confirmation** (both paths) | Success illustration, appointment summary, **Add to calendar**, "We'll remind you on WhatsApp and SMS", for physical visits: address + **Directions**, for virtual visits: "Prepare for your visit" CTA | Same screen for both paths, with type-specific blocks |
| 17 ⭐ | **Appointments tab** | Upcoming / Past tabs, `AppointmentCard` with actions: **Reschedule**, **Cancel** (shows the refund amount under the policy before confirming), **Join** (active 10 min before), **Directions** | Empty states for both tabs |
| 18 ⭐ | **Reminder notification** (mock push + in-app) | 24h and 1h reminder previews | In-app notification center |
| 19 ✏️ | **Pre-session prep** (virtual) | Checklist: upload previous labs, scans, or prescriptions (`FileUploadTile`, camera or files), short pre-visit questionnaire (reason for visit, symptoms), **Device test** (camera, mic, network speed with pass/fail) | Upload errors, permission denied |
| 20 ⭐ | **Clinic check-in** (physical) | "I've arrived" + **QR code** to show at reception, live queue position | Mock only |

### Phase 5: Consult (virtual)
| # | Screen | Key elements | States and notes |
|---|---|---|---|
| 21 ⭐ | **Virtual waiting room** | "The doctor will join shortly", queue position / estimated wait, "Session not recorded" badge, camera preview, test again | Doctor late more than 15 min → offer **wait / reschedule free / refund** |
| 22 ✏️ | **Video room** (mock UI) | Remote video large, self-view small, controls: mute, camera, switch camera, **chat**, **share file**, end call, call timer, connection quality indicator, persistent "Not recorded" | Mock the video with a placeholder image or video |
| 23 ⭐ | **Connection fallback** | Banner when the connection is poor: "Switch to audio" / "Continue in chat", auto-reconnect spinner | Reconnect fails → options: rejoin / switch to chat / report a problem |
| 24 ⭐ | **Doctor no-show** | Clear explanation + choices: **Full refund** or **Free rebook** (with the same or another doctor) | Triggered automatically after the grace period |

### Phase 6: After the visit
| # | Screen | Key elements | States and notes |
|---|---|---|---|
| 25 ⭐ | **Visit summary** | Diagnosis notes (from the doctor), **e-Prescription issued by the Eyadti ERP** (read-only: drug, dose, frequency, duration, Rx reference + QR, label "Issued via Eyadti clinic system"), lab and scan orders, sick-leave note if issued, download as PDF / share | Saved to the Records tab |
| 26 ⭐ | **Fulfilment** | "Order your medicines": partner pharmacy list (mock), delivery address, price estimate. "Book your labs": partner labs (mock) | Phase 2 feature. Build the UI with a "Coming soon" flag toggle |
| 27 ⭐ | **Follow-up** | Free follow-up chat window with a countdown ("Follow-up chat open for 7 days"), follow-up visit offer within 14 days if the doctor enabled it, **Book follow-up visit**, medication reminders (times per drug, toggle on/off) | Chat closed state |
| 28 ✏️ | **Review and rate** | Stars, quick tags (on time, clear explanation, …), comment, "Would you book again?". Low rating (≤ 2) → **"Need help?"** with Complaint / Request refund / **Find another doctor** (re-entry loop to search, pre-filtered by the same specialty) | Thank-you state |

### Records tab
Timeline of visits → visit summary · Prescriptions list · Uploaded files · Filter by family member.

### Account tab
Personal info · Medical profile · Family members · Saved payment methods · Notifications settings · Language (العربية / English) · Digits style · Help & support (FAQ + WhatsApp contact) · Privacy policy · Terms · Tele-consultation consent (view + version) · Delete account · Log out.

---

## 7. Website

### 7.1 Public marketing site (Next.js, SEO-first, Arabic default with `/en` routes)
| Page | Content |
|---|---|
| **Home** | Hero ("دكتورك… من البيت أو في العيادة", with search bar: specialty + area), how it works (3 steps), "Online now" doctors, specialties, trust section (verified doctors, not recorded, secure payment, refund policy), app download badges, FAQ, footer |
| **Doctor directory** `/doctors` | The same filters as the app, server-rendered list, pagination |
| **Doctor page** `/doctors/[slug]` | SEO-friendly profile with structured data (Physician schema), slots, booking CTA |
| **Specialty pages** `/specialties/[slug]` | Specialty description + doctor list |
| **For doctors** `/for-doctors` | Value proposition of the Eyadti ERP + telemedicine, features, "Talk to our team" lead form (name, specialty, clinic area, phone) |
| **How it works / Help / FAQ** | Patient FAQ, payment methods, refund policy |
| **Legal** | Privacy policy (PDPL 151/2020), Terms of use, Tele-consultation consent, Refund policy. **Use placeholder text clearly marked "LEGAL REVIEW REQUIRED"** |
| **Download app** | Store badges + QR |

### 7.2 Patient web app (`/app/*`, auth-protected)
Same journey as Section 6 with responsive layouts:
- **Desktop:** two-column booking (left: steps, right: sticky summary card).
- **Mobile web:** single column, same as the app.
- The video room works in the browser (mock).

---

## 8. Edge flows that must exist (do not skip these)
1. Red flag in triage → emergency screen.
2. OTP failure or lockout.
3. Slot taken during booking.
4. Payment failed → retry / other method / hold timer.
5. Fawry pending → confirmed.
6. Cancel with a refund preview, or reschedule.
7. Doctor late or no-show → refund or free rebook.
8. Poor connection → audio or chat fallback → reconnect.
9. Low rating → complaint, refund, or another doctor (re-entry loop).
10. Guest tries to book → sign-in sheet → return to the same step.

---

## 9. Mock data models (packages/types)

```ts
type Locale = 'ar' | 'en';
type VisitType = 'virtual' | 'physical';
type AppointmentStatus =
  | 'held' | 'pending_payment' | 'confirmed' | 'checked_in'
  | 'in_progress' | 'completed' | 'cancelled' | 'no_show_patient' | 'no_show_doctor';

interface Patient { id: string; name: string; phone: string; gender: 'male'|'female'; dob: string;
  chronicConditions: string[]; allergies: string[]; medications: string[]; bloodType?: string;
  familyMembers: FamilyMember[]; consent?: { version: string; acceptedAt: string }; }
interface FamilyMember { id: string; name: string; relation: 'child'|'parent'|'spouse'|'other'; dob: string; }

interface Doctor { id: string; slug: string; name: { ar: string; en: string }; title: string;
  specialty: string; syndicateNo: string; verified: boolean; photoUrl: string;
  fees: { virtual?: number; physical?: number }; rating: number; reviewsCount: number;
  languages: Locale[]; gender: 'male'|'female'; onlineNow: boolean;
  clinic?: { name: string; address: string; area: string; lat: number; lng: number };
  usesEyadtiErp: boolean; requiresPrepayment: boolean;
  followUp?: { freeChatDays: number; visitWithinDays: number; visitPrice: number }; }

interface Slot { doctorId: string; start: string; end: string; type: VisitType; available: boolean; }

interface Appointment { id: string; patientId: string; forMemberId?: string; doctorId: string;
  type: VisitType; start: string; status: AppointmentStatus; fee: number; payAtClinic: boolean;
  payment?: Payment; holdExpiresAt?: string; }

interface Payment { method: 'card'|'meeza'|'wallet'|'instapay'|'fawry'; status: 'pending'|'paid'|'failed'|'refunded';
  amount: number; fawryRef?: string; }

interface VisitSummary { appointmentId: string; notes: string;
  prescription: { source: 'erp'; rxRef: string; issuedAt: string; doctorId: string; items: RxItem[] };
  labOrders: string[]; sickLeaveDays?: number; followUpChatUntil?: string; }
interface RxItem { drug: string; dose: string; frequency: string; durationDays: number; }

interface Review { appointmentId: string; stars: 1|2|3|4|5; tags: string[]; comment?: string; wouldRebook: boolean; }
```

Seed data: **25 doctors** across 10 specialties (internal medicine, pediatrics, dermatology, gynecology, cardiology, orthopedics, ENT, psychiatry, neurology, dentistry), with Arabic and English names, areas in Greater Cairo (Sheikh Zayed, 6th of October, Nasr City, Maadi, Heliopolis, New Cairo) and Alexandria, fees from 200 to 900 EGP, a mix of online and offline, about 60% Eyadti-clinic (ERP) doctors and 40% non-ERP doctors. Add 1 patient with 2 family members and 4 appointments in different statuses.

---

## 10. Analytics event stubs
Add a `track(event, props)` no-op wrapper and call it at these points:
`app_open · deeplink_opened · signup_started · signup_complete · consent_accepted · triage_started · triage_red_flag · triage_completed · search_performed · hcp_profile_view · booking_started · slot_selected · booking_summary_viewed · payment_started · payment_success · payment_failed · booking_confirmed · reminder_opened · prep_completed · device_test_failed · session_joined · session_fallback_used · session_completed · doctor_no_show · rx_viewed · fulfilment_started · followup_booked · rating_submitted · complaint_opened · rebook_other_hcp`

---

## 11. Copy and compliance rules
- Arabic copy: clear Modern Standard Arabic with a friendly Egyptian tone. Keep medical and drug terms in English where that is common usage.
- Always show: "الجلسة غير مسجلة" in the pre-call, waiting room, and call screens.
- Triage disclaimer: "هذه إرشادات وليست تشخيصًا طبيًا."
- Never promise outcomes ("guaranteed cure", etc.). Do not promote any drug brand.
- Legal pages are placeholders marked **LEGAL REVIEW REQUIRED** (PDPL 151/2020, Egyptian telemedicine and e-prescription rules).
- Show prices including any fees. No hidden charges after the summary screen.

---

## 12. Build order (milestones)
1. **Setup:** monorepo, tokens, i18n with RTL, fonts, base components, Storybook / component gallery.
2. **Phase 1 screens:** onboarding, OTP, profile, family, consent.
3. **Phase 2:** Home, triage (+ emergency), search, doctor profile.
4. **Phase 3:** booking, summary, payment, plus all payment edge flows.
5. **Phase 4–5:** confirmation, appointments, prep, check-in, waiting room, video room, fallback, no-show.
6. **Phase 6:** visit summary, records, follow-up, review, re-entry loop. Fulfilment behind a feature flag.
7. **Website:** marketing pages, directory, doctor SEO pages, For doctors, legal.
8. **Patient web app:** reuse the logic and add responsive layouts.
9. **QA pass:** RTL/LTR check on every screen, accessibility audit, all states, and screenshots of every screen in both languages saved to `/docs/screens`.

After each milestone, run the app, take screenshots in Arabic and English, and list anything that is still mocked.

---

## 13. Product decisions (confirmed) and remaining open items

### 13.1 Confirmed decisions
1. **Brand:** same palette and fonts as the Eyadti ERP (Section 3). Logo: use a text logo "عيادتي / Eyadti" in Plus Jakarta Sans / Cairo 800 on a teal-gradient rounded tile until the official logo file is supplied.
2. **e-Prescription is issued by the Eyadti ERP**, not by the platform. The app only **displays and shares** it:
   - Visit summary (screen 25) shows the Rx with a label "صادرة من نظام عيادتي للعيادة / Issued via Eyadti clinic system", the issuing doctor, date, and an Rx reference number + QR.
   - The patient cannot edit an Rx. A "Report a problem with this prescription" link opens support.
   - Mock API: `GET /visits/:id/prescription` returns the ERP-issued Rx (`source: 'erp'`).
3. **The platform is open to all doctors**, not only ERP users:
   - Change `usesEyadtiErp: true` to `usesEyadtiErp: boolean` in the `Doctor` model; seed about 60% ERP doctors and 40% non-ERP.
   - ERP doctors get an **"Eyadti clinic" badge** and the note "Live from the clinic's schedule" on the slot picker. Add a filter chip **"Eyadti clinics"**.
   - Non-ERP doctors are still bookable; their schedule and prescriptions come through a doctor-side portal that is out of scope for this UI build. Their visit summary shows the Rx the same way.
4. **Policies (use the common market practice below as defaults; each must be a config value, not hard-coded):**

| Policy | Default |
|---|---|
| **Physical visit payment** | **Pay at the clinic** by default (no deposit). A doctor can switch on "Online prepayment required". A patient with **2 no-shows** must prepay for future physical bookings. |
| **Virtual visit payment** | Full payment online before the booking is confirmed. |
| **Patient cancels ≥ 24h before** | Full refund to the original payment method (or wallet credit, patient's choice). |
| **Patient cancels < 24h before** | No refund, but **one free reschedule** allowed if done at least 2h before the visit. |
| **Patient no-show** | No refund. |
| **Doctor cancels / no-show (>15 min late)** | 100% refund or free rebook, patient's choice. |
| **Technical failure on the platform side** | Full refund or free rebook. |
| **Refund timing shown to the user** | "Up to 7–14 working days depending on your bank / payment method"; wallet credit is instant. |
| **Booking hold during payment** | 10 minutes. |
| **Follow-up chat after a visit** | Free for **7 days** (text + photos of reports). |
| **Follow-up visit ("إعادة")** | Doctor-configurable: free or discounted within **14 days** of the original visit; shown on the doctor profile and in the visit summary. |
| **Reminders** | 24h and 1h before (push + SMS/WhatsApp). |

Show the applicable policy text in: doctor profile (short), booking summary (expandable, required), cancel confirmation (with the exact refund amount), and the Help/Refund policy page.

### 13.2 Still open (use the placeholder and flag it; do not block on these)
- Official logo files and illustrations.
- Exact partner pharmacies and labs for Fulfilment (screen 26) — keep behind the "Coming soon" flag.
- Final legal texts (privacy, terms, tele-consultation consent) — keep "LEGAL REVIEW REQUIRED".

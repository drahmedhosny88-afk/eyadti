/** Brief §10 — no-op analytics wrapper. Swap the sink for the real SDK later. */
export type AnalyticsEvent =
  | 'app_open' | 'deeplink_opened' | 'signup_started' | 'signup_complete' | 'consent_accepted'
  | 'triage_started' | 'triage_red_flag' | 'triage_completed' | 'search_performed' | 'hcp_profile_view'
  | 'booking_started' | 'slot_selected' | 'booking_summary_viewed' | 'payment_started' | 'payment_success'
  | 'payment_failed' | 'booking_confirmed' | 'reminder_opened' | 'prep_completed' | 'device_test_failed'
  | 'session_joined' | 'session_fallback_used' | 'session_completed' | 'doctor_no_show' | 'rx_viewed'
  | 'fulfilment_started' | 'followup_booked' | 'rating_submitted' | 'complaint_opened' | 'rebook_other_hcp';

type Sink = (event: AnalyticsEvent, props?: Record<string, unknown>) => void;
let sink: Sink = () => {};
export const setAnalyticsSink = (s: Sink) => { sink = s; };
export function track(event: AnalyticsEvent, props?: Record<string, unknown>) {
  try { sink(event, props); } catch { /* never break UI for analytics */ }
}

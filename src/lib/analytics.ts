/**
 * The enquiry journey's analytics events (docs/specs/EnquiryForms.md § 6), pushed to the Tag Manager
 * data layer.
 *
 * Every event carries names and IDs only: what a reader types stays in the form. The push happens on
 * every environment, so a staging review can read `window.dataLayer` in the console; Tag Manager
 * itself loads only on live (app/layout.tsx), after the page is ready (lib/tracking-start), and reads
 * whatever was queued before it arrived. Which of these become GA4 events or conversions is set in
 * the Tag Manager container, not here.
 */

/** What a form is for. It decides the conversion event and, from step 2, where a submission goes. */
export type FormType = 'sales' | 'careers' | 'privacy';

/**
 * Which engagement a sales enquiry is about (decisions/2026-12-02-intent-comes-from-the-button):
 * a free product review, design capacity, a fixed-price quote, or not sure yet. It is never asked
 * outside Contact; there, and wherever a button sets it, the form holds it in a control named
 * `intent`, and the events read it from there.
 */
export const INTENTS = ['review', 'capacity', 'quote', 'unsure'] as const;
export type Intent = (typeof INTENTS)[number];

export function isIntent(value: unknown): value is Intent {
  return typeof value === 'string' && (INTENTS as readonly string[]).includes(value);
}

/** The intent a form holds right now, if it holds one: a chip group or a hidden field named `intent`. */
export function intentOf(
  form: { elements: { namedItem(name: string): unknown } } | null | undefined,
): Intent | undefined {
  const control = form?.elements.namedItem('intent');
  const value =
    control && typeof control === 'object' && 'value' in control ? control.value : undefined;
  return isIntent(value) ? value : undefined;
}

/** The intent as an event parameter: present only when known, so an event never says `undefined`. */
export function withIntent(intent: Intent | undefined): { intent?: Intent } {
  return intent ? { intent } : {};
}

/** Whole days between a send and now, for the already-sent card. */
export function daysSince(sentAt: number, now = Date.now()): number {
  return Math.max(0, Math.floor((now - sentAt) / 86_400_000));
}

type EventParams = {
  cta_click: {
    cta_id: string;
    placement: string;
    page: string;
    /* `sheet`: the phone's enquiry sheet opened (F.5). */
    destination: 'inline' | 'contact' | 'sheet';
    band?: string;
  };
  /* `send_another`: the form came back after "Send another enquiry". */
  form_view: {
    form_type: FormType;
    page: string;
    trigger: 'cta' | 'scroll' | 'send_another';
    intent?: Intent;
  };
  form_start: { form_type: FormType; field_name: string; intent?: Intent };
  form_submit_attempt: { form_type: FormType; intent?: Intent };
  form_validation_error: { form_type: FormType; field_names: string[] };
  submission_accepted: AcceptedParams;
  generate_lead: AcceptedParams;
  application_submitted: AcceptedParams;
  /* The phone's enquiry sheet (F.5). `form`: this page's own form drawn in it, or the standard
     enquiry on a page without one. */
  sheet_open: { page: string; cta_id: string; form: 'page' | 'standard' };
  /* `how`: Done, or dismissed (Escape, the dimmed page, a swipe down). `sent`: a submission was
     accepted while it was open. */
  sheet_close: { page: string; how: 'done' | 'dismiss'; sent: boolean };
  /* A returning reader finds the already-sent card in place of the form (F.4, Journey 2), at least
     half in view, once per form type per page. */
  already_sent_view: {
    form_type: FormType;
    page: string;
    placement: string;
    days_since_sent: number;
  };
  /* "Send another enquiry", from the sent view or the already-sent card. */
  send_another: {
    form_type: FormType;
    page: string;
    placement: string;
    from: 'sent' | 'already_sent';
  };
};

type AcceptedParams = {
  form_type: FormType;
  page: string;
  placement: string;
  /** The button pressed to reach the form; absent when the reader scrolled to it. */
  cta_id?: string;
  /** The engagement the enquiry is about, when the form holds one. */
  intent?: Intent;
};

export type AnalyticsEvent = keyof EventParams;

type DataLayerWindow = Window & { dataLayer?: Record<string, unknown>[] };

/** Push one event. Never throws: analytics must not change what the page does. */
export function track<E extends AnalyticsEvent>(event: E, params: EventParams[E]) {
  if (typeof window === 'undefined') return;
  try {
    const w = window as DataLayerWindow;
    w.dataLayer = w.dataLayer ?? [];
    w.dataLayer.push({ event, ...params });
    if (process.env.NODE_ENV === 'development') console.debug('[analytics]', event, params);
  } catch {
    /* A frozen or replaced dataLayer: the page carries on without the event. */
  }
}

/* The last ask pressed, so a form that comes into view straight after one says it was reached by
   the button rather than by scrolling. */
const CTA_WINDOW_MS = 10_000;
let lastCta = { at: 0, id: '' };

/** Note that an ask leading to a form was pressed just now, and which. */
export function noteCtaPress(ctaId: string) {
  lastCta = { at: Date.now(), id: ctaId };
}

/** Whether an ask was pressed in the last few seconds. */
export function pressedCtaRecently(): boolean {
  return Date.now() - lastCta.at < CTA_WINDOW_MS;
}

/**
 * The ask pressed in the last few seconds, if any. A form that mounts after the press (the phone's
 * sheet draws its form once it opens) reads the button here, since it was not there to hear it.
 */
export function recentCtaId(): string | undefined {
  return pressedCtaRecently() && lastCta.id ? lastCta.id : undefined;
}

/** The conversion event a type fires beside `submission_accepted`, if it has one. */
export function conversionFor(formType: FormType): 'generate_lead' | 'application_submitted' | null {
  return formType === 'sales'
    ? 'generate_lead'
    : formType === 'careers'
      ? 'application_submitted'
      : null;
}

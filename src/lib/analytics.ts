/**
 * The enquiry journey's analytics events, and the footer newsletter's sign-up
 * (docs/specs/EnquiryForms.md § 6), pushed to the Tag Manager data layer.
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
 * Which engagement a sales enquiry is about (Jatin's enquiry spec, docs/research/enquiry-spec-2026-12-19.md
 * § 1): a free product review, design capacity, a fixed-price quote, or not sure yet. A button
 * passes it explicitly in its link (`/contact?intent=quote`; `#enquiry` is the review), never read
 * from its words. Only Contact asks for it. The form holds it in a control named `intent`.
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

/** The intent as an event parameter: present only when known. */
export function withIntent(intent: Intent | undefined): { intent?: Intent } {
  return intent ? { intent } : {};
}

/*
 * The forms' events, in the order a visit meets them (docs/specs/EnquiryForms.md § 6). Each answers a
 * question someone asks of the reports, and nothing else is sent: which buttons bring enquiries, how
 * many who see a form start it and send it, what stops them, and what each enquiry is about. The page
 * itself is not a parameter: GA4 records the page of every event on its own.
 */
type EventParams = {
  /* An enquiry button pressed. `destination`: this page's form (`inline`), /contact, the phone's
     enquiry sheet or the laptop's popup. `intent`: the engagement its link names. */
  cta_click: {
    cta_id: string;
    placement: string;
    destination: 'inline' | 'contact' | 'sheet' | 'popup';
    intent?: Intent;
  };
  /* A form at least half in view, once per surface opening or inline page view. `trigger`: a button
     brought the reader here, or they scrolled to it (inline discovery). `surface`: where it is drawn. */
  form_view: {
    form_type: FormType;
    trigger: 'cta' | 'scroll';
    surface?: Surface;
    intent?: Intent;
  };
  /* The first field typed in, once per draft. */
  form_start: { form_type: FormType; surface?: Surface; intent?: Intent };
  /* Send pressed with fields to fix. `field_names`: the fields, comma-separated ("email,name"). */
  form_validation_error: { form_type: FormType; field_names: string };
  /* Send pressed, every field right, and it still did not go. `verification`: the bot check
     failed; `server`: the site refused it; `network`: it never reached the site. */
  form_send_error: { form_type: FormType; reason: 'verification' | 'server' | 'network' };
  /* A sales enquiry the server confirmed as a new, unique enquiry: the lead, once per enquiry ID (a
     retried send that the CMS answers with the same enquiry is not counted again). Tag Manager's
     lead tags read it; its page is `origin_route`, the name those tags already use. */
  enquiry_accepted: AcceptedParams;
  /* An optional detail saved onto a sent enquiry: the type only, never the value. */
  optional_detail_saved: { detail_type: 'start_window' | 'brief_link'; intent: Intent };
  /* A careers application received. Not a lead. */
  application_submitted: AcceptedParams;
  /* The footer newsletter's sign-up, confirmed by the site. No parameters: GA4 records the page. It
     stands in for GA4's own form tracking, which also counted this form and goes off at F.17. */
  newsletter_signup: Record<string, never>;
};

/** Where a form is drawn: in the page, the phone's bottom sheet or the laptop's popup. */
export type Surface = 'inline' | 'sheet' | 'popup';

type AcceptedParams = {
  /** The page the form was sent from. */
  origin_route: string;
  placement: string;
  surface?: Surface;
  /** The latest button pressed for this draft; absent when the reader scrolled to the form. */
  cta_id?: string;
  /** `inline_discovery` when no button brought the reader to this form, `cta` when one did. */
  entry?: 'cta' | 'inline_discovery';
  /** The engagement the enquiry is about, when the form holds one. */
  intent?: Intent;
};

export type AnalyticsEvent = keyof EventParams;

/* Every parameter any event carries. The newsletter's is left out: it has none, and its index
   signature would widen the union to any string. */
type EventWithParams = Exclude<AnalyticsEvent, 'newsletter_signup'>;
type ParamName = { [E in EventWithParams]: keyof EventParams[E] }[EventWithParams];

/*
 * Tag Manager remembers a pushed value until the page reloads, and moving between pages here is not a
 * reload. Without this, an enquiry sent after scrolling to the form would report the button pressed
 * for an earlier one. So every push first clears the parameters its event does not carry: an explicit
 * `undefined` empties the remembered value. Typed as a full record, so a new parameter that is not
 * listed here fails the typecheck.
 */
const CLEARED: Record<ParamName, undefined> = {
  cta_id: undefined,
  destination: undefined,
  detail_type: undefined,
  entry: undefined,
  field_names: undefined,
  form_type: undefined,
  intent: undefined,
  origin_route: undefined,
  placement: undefined,
  reason: undefined,
  surface: undefined,
  trigger: undefined,
};

type DataLayerWindow = Window & { dataLayer?: Record<string, unknown>[] };

/** Push one event. Never throws: analytics must not change what the page does. */
export function track<E extends AnalyticsEvent>(event: E, params: EventParams[E]) {
  if (typeof window === 'undefined') return;
  try {
    const w = window as DataLayerWindow;
    w.dataLayer = w.dataLayer ?? [];
    w.dataLayer.push({ ...CLEARED, event, ...params });
    if (process.env.NODE_ENV === 'development') console.debug('[analytics]', event, params);
  } catch {
    /* A frozen or replaced dataLayer: the page carries on without the event. */
  }
}

/* The last ask pressed, so a form that comes into view straight after one says it was reached by
   the button rather than by scrolling. */
const CTA_WINDOW_MS = 10_000;
let lastCta: { at: number; id: string; intent?: Intent } = { at: 0, id: '' };

/** Note that an ask leading to a form was pressed just now, which, and for which intent. */
export function noteCtaPress(ctaId: string, intent?: Intent) {
  lastCta = { at: Date.now(), id: ctaId, intent };
}

/** Whether an ask was pressed in the last few seconds. */
export function pressedCtaRecently(): boolean {
  return Date.now() - lastCta.at < CTA_WINDOW_MS;
}

/**
 * The ask pressed in the last few seconds, if any. A form that mounts after the press (the phone's
 * sheet draws its form once it opens) reads the button here, since it was not there to hear it.
 */
export function recentCtaId(intent?: Intent): string | undefined {
  if (intent && lastCta.intent !== intent) return undefined;
  return pressedCtaRecently() && lastCta.id ? lastCta.id : undefined;
}

/** The event a received submission fires, if its type has one: a privacy request has none. */
export function conversionFor(
  formType: FormType,
): 'enquiry_accepted' | 'application_submitted' | null {
  return formType === 'sales'
    ? 'enquiry_accepted'
    : formType === 'careers'
      ? 'application_submitted'
      : null;
}

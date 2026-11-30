import { ENDPOINTS } from './routes';
import { appendHubSpotAttribution } from './hubspot-attribution';
import { leadTrackingReady } from './tracking-start';

type OpenAiPixel = (
  command: 'measure',
  event: 'lead_created',
  properties: { type: 'customer_action' },
) => void;

async function trackLead(body: FormData) {
  if (document.body.dataset.trackingEnabled !== 'true') return;
  /* Tracking loads after the page is ready (lib/tracking-start); a lead never reports before its
     tags are listening. Filling the form started them, so this is normally immediate. */
  await leadTrackingReady();

  try {
    const oaiq = (window as Window & { oaiq?: OpenAiPixel }).oaiq;
    if (typeof oaiq === 'function')
      oaiq('measure', 'lead_created', { type: 'customer_action' });
  } catch {
    // Pixel failures must not prevent GTM from receiving the success event.
  }

  const original = window.location.href;
  const attributed = new URL(original);
  for (const field of ['origin_route', 'placement']) {
    const value =
      field === 'origin_route'
        ? body.get(field) || body.get('destination_page')
        : body.get(field);
    if (!attributed.searchParams.has(field) && typeof value === 'string' && value) {
      attributed.searchParams.set(field, value);
    }
  }

  // The existing GTM listener reads the query string synchronously during the event.
  const state = window.history.state;
  try {
    if (attributed.href !== original) window.history.replaceState(state, '', attributed.href);
  } catch {
    // Send the event with the current URL if history is unavailable.
  }
  try {
    window.dispatchEvent(new CustomEvent('tcules:client-contact-success'));
  } finally {
    if (attributed.href !== original && window.location.href === attributed.href) {
      window.history.replaceState(state, '', original);
    }
  }
}

/** The server maps the form's original fields and verifies the one-time token. */
export async function submitProtectedForm(
  body: FormData,
  kind: 'contact' | 'enquiry',
  token: string,
  /* Whether this submission is a lead: the OpenAI pixel and Tag Manager's lead listener hear only
     sales submissions (docs/specs/EnquiryForms.md § 6). An application is not a lead. */
  { lead = true }: { lead?: boolean } = {},
) {
  body.set('formKind', kind);
  body.set('turnstileToken', token);
  try {
    appendHubSpotAttribution(body);
  } catch {
    // Browser storage or attribution failures must not block the enquiry.
  }
  const response = await fetch(ENDPOINTS.clientContact, { method: 'POST', body });
  if (response.ok) {
    // Tracking must not change or delay the result of a successful submission.
    if (lead) trackLead(body).catch(() => {});
    /* The enquiry and its one-time follow-up key, for the sent view's answers (F.4). */
    const sent = (await response.json().catch(() => null)) as {
      documentId?: string;
      followUpToken?: string;
    } | null;
    const followUp =
      sent?.documentId && sent.followUpToken
        ? { documentId: sent.documentId, token: sent.followUpToken }
        : undefined;
    return { ok: true, followUp };
  }

  const result = (await response.json().catch(() => null)) as {
    code?: string;
    error?: string;
  } | null;
  return {
    ok: false,
    verificationError: result?.code === 'turnstile' ? result.error : undefined,
  };
}

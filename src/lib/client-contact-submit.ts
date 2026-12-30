import { ENDPOINTS } from './routes';
import { appendHubSpotAttribution } from './hubspot-attribution';
import { leadTrackingReady } from './tracking-start';

type OpenAiPixel = (
  command: 'measure',
  event: 'lead_created',
  properties: { type: 'customer_action' },
) => void;

/*
 * The lead's report to the site's own pixel. Tag Manager hears the lead from the data layer instead
 * (`enquiry_accepted`, pushed by EnquiryForm with the page, placement, button and intent): the custom
 * window event and the page address rewritten for Tag Manager's old listener to read are gone, since
 * that listener and the data layer push together counted every lead twice.
 */
async function trackLead() {
  if (document.body.dataset.trackingEnabled !== 'true') return;
  /* Tracking loads after the page is ready (lib/tracking-start); a lead starts it and never reports
     before its tags are listening. Filling the form started them, so this is normally immediate. */
  await leadTrackingReady();

  try {
    const oaiq = (window as Window & { oaiq?: OpenAiPixel }).oaiq;
    if (typeof oaiq === 'function')
      oaiq('measure', 'lead_created', { type: 'customer_action' });
  } catch {
    // A pixel failure changes nothing about the enquiry.
  }
}

/** The server maps the form's original fields and verifies the one-time token. */
export async function submitProtectedForm(
  body: FormData,
  kind: 'contact' | 'enquiry',
  token: string,
  /* Whether this submission is a lead: the OpenAI pixel hears only sales submissions
     (docs/specs/EnquiryForms.md § 6). An application is not a lead. */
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
    /* The enquiry and the key that lets its receipt add an optional detail (spec § 3). `replayed`:
       the CMS answered a repeated request key with the enquiry it already had, so this is not a
       new lead. */
    const sent = (await response.json().catch(() => null)) as {
      documentId?: string;
      followUpToken?: string;
      replayed?: boolean;
    } | null;
    const replayed = sent?.replayed === true;
    // Tracking must not change or delay the result of a successful submission.
    if (lead && !replayed) trackLead().catch(() => {});
    const followUp =
      sent?.documentId && sent.followUpToken
        ? { documentId: sent.documentId, token: sent.followUpToken }
        : undefined;
    return { ok: true, followUp, replayed };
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

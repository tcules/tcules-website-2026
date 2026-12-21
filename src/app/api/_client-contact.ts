import { createClientContact, type ContactFormSubmission } from '@/content';
import { ROUTES } from '@/lib/routes';

import { verifyTurnstile } from './_turnstile';
import { sendHubSpotEnquiry } from './_hubspot';

type FormKind = 'contact' | 'enquiry' | 'newsletter';

function text(value: FormDataEntryValue | null): string {
  return typeof value === 'string' ? value.trim() : '';
}

function pagePath(value: string): string | undefined {
  return /^\/(?![\/\\])[^?#\\\s]*$/u.test(value) ? value : undefined;
}

function referringPage(request: Request): string | undefined {
  const referrer = request.headers.get('referer');
  if (!referrer) return;
  try {
    const url = new URL(referrer);
    if (url.origin === new URL(request.url).origin) return pagePath(url.pathname);
  } catch {
    return;
  }
}

/* An http(s) link with no name or password written into it (spec § 2: "Reject embedded credentials"). */
function validWebsite(value: string): boolean {
  try {
    const url = new URL(value);
    if (url.username || url.password) return false;
    return url.protocol === 'http:' || url.protocol === 'https:';
  } catch {
    return false;
  }
}

/** The non-empty attribution values, capped as the CMS caps them; nothing when there are none. */
function attribution(values: Record<string, string>): Record<string, string> | undefined {
  const kept = Object.entries(values).filter(([, value]) => value !== '');
  return kept.length
    ? Object.fromEntries(kept.map(([key, value]) => [key, value.slice(0, 2048)]))
    : undefined;
}

function error(message: string, status = 400) {
  return Response.json(
    { ok: false, error: message },
    { status, headers: { 'Cache-Control': 'no-store' } },
  );
}

export async function submitClientContact(request: Request, endpointKind?: FormKind) {
  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return error('The form could not be read.');
  }

  const get = (name: string) => text(form.get(name));
  /* What the submission is (docs/specs/EnquiryForms.md § 5). Only a sales submission reaches
     HubSpot (owner, 25 Nov 2026); every type is kept in the CMS, which emails the team. */
  const postedType = get('form_type');
  const formType =
    postedType === 'careers' || postedType === 'privacy' ? postedType : ('sales' as const);
  const postedKind = get('formKind');
  const kind =
    endpointKind ??
    (postedKind === 'contact' || postedKind === 'enquiry' ? postedKind : undefined);
  if (!kind) return error('Unknown form.');
  const contact = kind === 'contact';
  const clientEmail = get(contact ? 'clientEmail' : 'email');
  if (
    contact &&
    ![
      clientEmail,
      get('clientName'),
      get('clientCompany'),
      get('clientContact'),
      get('clientComments'),
    ].every(Boolean)
  ) {
    return error('All contact fields are required.');
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/u.test(clientEmail)) {
    return error('Enter a valid email address.');
  }

  let submission: ContactFormSubmission;
  if (kind === 'newsletter') {
    submission = {
      clientEmail,
      destinationPage: '#footer',
      clientComments: 'Newsletter subscription request',
    };
  } else {
    const destinationPage =
      pagePath(get('destination_page')) ??
      referringPage(request) ??
      pagePath(get('origin_route')) ??
      (contact ? ROUTES.contact : undefined);
    if (!destinationPage) return error('The enquiry destination could not be determined.');

    const clientName = get(contact ? 'clientName' : 'name');
    const clientCompany = get('clientCompany');
    const clientContact = get('clientContact');
    const clientWebsite = get('url');
    const message = get(contact ? 'clientComments' : 'what_are_you_working_on');
    const application = !contact && destinationPage === ROUTES.careers;
    /* "Need an NDA first?" (spec § 2): a sales enquiry may then leave the message empty. */
    const ndaRequested = formType === 'sales' && get('nda') === '1';
    if (
      (form.has('name') && !clientName) ||
      (!message && !(application && clientWebsite) && !ndaRequested)
    ) {
      return error('Complete the required enquiry fields.');
    }
    /* The send's request key (spec § 5): a UUID the form keeps for its retries. */
    const postedKey = get('request_key');
    const requestKey = /^[A-Za-z0-9_-]{8,64}$/u.test(postedKey) ? postedKey : undefined;
    if (clientWebsite && !validWebsite(clientWebsite))
      return error('Enter a valid website URL.');

    const needs = [...new Set(form.getAll('needs').map(text).filter(Boolean))];
    const serviceContext = /^\/(services|audits)\/.+/u.test(destinationPage)
      ? get('service_or_audit')
      : '';
    const stage = get('stage');
    const role = get('role');
    /* The engagement (decisions/2026-12-02-intent-comes-from-the-button): one of four values or none. */
    const postedIntent = get('intent');
    const intent =
      formType === 'sales' &&
      (postedIntent === 'review' ||
        postedIntent === 'capacity' ||
        postedIntent === 'quote' ||
        postedIntent === 'unsure')
        ? postedIntent
        : undefined;
    submission = {
      clientName: clientName || undefined,
      clientEmail,
      destinationPage,
      clientComments: [
        message || (ndaRequested ? '' : `Proof of work: ${clientWebsite}`),
        stage && `Stage: ${stage}`,
        role && `Role: ${role}`,
      ]
        .filter(Boolean)
        .join('\n\n'),
      clientCompany: clientCompany || undefined,
      clientContact: clientContact || undefined,
      clientWebsite: clientWebsite || undefined,
      services: needs.join(', ') || serviceContext || undefined,
      formType,
      intent,
      ...(requestKey ? { requestKey } : {}),
      ...(ndaRequested ? { ndaRequested } : {}),
      submissionContext: attribution({
        originRoute: get('origin_route'),
        placement: get('placement'),
        ctaId: get('cta_id'),
        entryRoute: get('entry_route'),
      }),
    };
  }

  const verification = await verifyTurnstile(get('turnstileToken'));
  if (verification !== 'verified') {
    const unavailable = verification === 'unavailable';
    return Response.json(
      {
        ok: false,
        code: 'turnstile',
        error: unavailable
          ? 'Verification is unavailable. Please try again later.'
          : 'Verification failed. Please try again.',
      },
      { status: unavailable ? 503 : 400, headers: { 'Cache-Control': 'no-store' } },
    );
  }

  try {
    const { documentId, followUpToken, replayed } = await createClientContact(submission);
    /* A repeated request key is the enquiry the CMS already had: HubSpot heard about it the first
       time, so it is not sent a second lead. */
    if (formType === 'sales' && !replayed)
      await sendHubSpotEnquiry(request, form, kind, submission, documentId);
    /* The receipt's key goes back to the one browser that sent this enquiry, so its receipt can add
       the optional detail to it (spec § 3). */
    return Response.json(
      {
        ok: true,
        documentId,
        ...(followUpToken ? { followUpToken } : {}),
        ...(replayed ? { replayed: true } : {}),
      },
      { status: 201, headers: { 'Cache-Control': 'no-store' } },
    );
  } catch {
    return error(
      kind === 'newsletter'
        ? 'The subscription could not be submitted.'
        : 'The contact request could not be submitted.',
      502,
    );
  }
}

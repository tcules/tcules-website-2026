import type { ContactFormSubmission, ContactSubmissionResult } from '../../types';
import { publicGraphqlUrl } from './public-graphql';

/*
 * The CMS accepts enquiries only from this server (21 Dec 2026): the Public role holds no permission to
 * submit, so a post straight to the CMS, past the website's Turnstile check, is refused. The server
 * proves itself with a Strapi API token scoped to submitting enquiries and nothing else. Server only:
 * never a NEXT_PUBLIC_ variable, never sent to a browser.
 */
let warnedNoKey = false;
function writeHeaders(): HeadersInit {
  const key = process.env.CMS_ENQUIRY_TOKEN?.trim();
  if (!key && !warnedNoKey) {
    warnedNoKey = true;
    console.warn('[enquiry] CMS_ENQUIRY_TOKEN is not set: enquiries are sent without a key and fail once the CMS requires one.');
  }
  return key
    ? { 'Content-Type': 'application/json', Authorization: `Bearer ${key}` }
    : { 'Content-Type': 'application/json' };
}

const CREATE_CLIENT_CONTACT = `
  mutation CreateClientContact($data: ClientContactSubmissionInput!) {
    createClientContact(data: $data) {
      documentId
      createdAt
      publishedAt
    }
  }
`;

export async function createClientContact(
  submission: ContactFormSubmission,
): Promise<ContactSubmissionResult> {
  const response = await fetch(publicGraphqlUrl(), {
    method: 'POST',
    headers: writeHeaders(),
    body: JSON.stringify({
      query: CREATE_CLIENT_CONTACT,
      operationName: 'CreateClientContact',
      variables: { data: submission },
    }),
    cache: 'no-store',
    signal: AbortSignal.timeout(12_000),
  });

  const result = (await response.json()) as {
    data?: { createClientContact?: ContactSubmissionResult | null };
    errors?: unknown[];
  };
  const contact = result.data?.createClientContact;
  if (!response.ok || result.errors?.length || !contact?.documentId) {
    throw new Error('The CMS did not confirm creation of the client contact.');
  }
  return contact;
}

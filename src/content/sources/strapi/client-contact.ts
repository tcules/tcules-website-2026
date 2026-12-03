import type {
  ContactFollowUp,
  ContactFormSubmission,
  ContactSubmissionResult,
} from '../../types';
import { publicGraphqlUrl } from './public-graphql';

const CREATE_CLIENT_CONTACT = `
  mutation CreateClientContact($data: ClientContactSubmissionInput!) {
    createClientContact(data: $data) {
      documentId
      createdAt
      publishedAt
      followUpToken
    }
  }
`;

const ANSWER_CLIENT_CONTACT = `
  mutation AnswerClientContact($documentId: ID!, $token: String!, $heardAbout: [String!]!) {
    answerClientContact(documentId: $documentId, token: $token, heardAbout: $heardAbout)
  }
`;

/**
 * The submission as the CMS's input type takes it today. `intent` is held back until the CMS has the
 * field (F.9 in docs/TRACKER.md, tcules-cms-2026): GraphQL refuses an input key it does not know, so
 * sending it now would fail every enquiry. When the field lands, delete this and send the submission
 * whole.
 */
function cmsFields(submission: ContactFormSubmission) {
  const data: Partial<ContactFormSubmission> = { ...submission };
  delete data.intent;
  return data;
}

export async function createClientContact(
  submission: ContactFormSubmission,
): Promise<ContactSubmissionResult> {
  const response = await fetch(publicGraphqlUrl(), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      query: CREATE_CLIENT_CONTACT,
      operationName: 'CreateClientContact',
      variables: { data: cmsFields(submission) },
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

/**
 * Saves the sent view's answers onto the enquiry (F.4). The CMS checks the one-time key against the
 * hash it kept, accepts known answers only and replaces what was saved before, so a reader who
 * unpicks a chip is heard too. Resolves false when the CMS refuses.
 */
export async function answerClientContact(followUp: ContactFollowUp): Promise<boolean> {
  const response = await fetch(publicGraphqlUrl(), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      query: ANSWER_CLIENT_CONTACT,
      operationName: 'AnswerClientContact',
      variables: followUp,
    }),
    cache: 'no-store',
    signal: AbortSignal.timeout(12_000),
  });
  const result = (await response.json().catch(() => null)) as {
    data?: { answerClientContact?: boolean | null };
    errors?: unknown[];
  } | null;
  return Boolean(response.ok && !result?.errors?.length && result?.data?.answerClientContact);
}

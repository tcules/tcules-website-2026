import type {
  ContactDetailUpdate,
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
      replayed
    }
  }
`;

export async function createClientContact(
  submission: ContactFormSubmission,
): Promise<ContactSubmissionResult> {
  const response = await fetch(publicGraphqlUrl(), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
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

const UPDATE_CLIENT_CONTACT_DETAIL = `
  mutation UpdateClientContactDetail(
    $documentId: ID!
    $token: String!
    $startWindow: String
    $briefLink: String
    $clearBriefLink: Boolean
  ) {
    updateClientContactDetail(
      documentId: $documentId
      token: $token
      startWindow: $startWindow
      briefLink: $briefLink
      clearBriefLink: $clearBriefLink
    )
  }
`;

/**
 * Saves a receipt's optional detail onto its enquiry (spec § 3): the capacity start window, or the
 * quote's brief link. The CMS checks the enquiry's key and allows only the detail its intent takes;
 * a repeat of the same value changes nothing. Resolves false when the CMS refuses.
 */
export async function updateClientContactDetail(update: ContactDetailUpdate): Promise<boolean> {
  const response = await fetch(publicGraphqlUrl(), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      query: UPDATE_CLIENT_CONTACT_DETAIL,
      operationName: 'UpdateClientContactDetail',
      variables: update,
    }),
    cache: 'no-store',
    signal: AbortSignal.timeout(12_000),
  });
  const result = (await response.json().catch(() => null)) as {
    data?: { updateClientContactDetail?: boolean | null };
    errors?: unknown[];
  } | null;
  return Boolean(
    response.ok && !result?.errors?.length && result?.data?.updateClientContactDetail,
  );
}

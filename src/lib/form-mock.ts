/**
 * A local review switch: with `NEXT_PUBLIC_FORMS_MOCK=on` (a worktree's .env.local, never a deployed
 * environment), every enquiry form skips Turnstile and the CMS and plays its states as if it had
 * sent: Sending for a moment, then the receipt, its optional details logged to the console
 * instead of posted. An email address that starts with `error@` plays the error state instead.
 */
export const FORMS_MOCKED = process.env.NEXT_PUBLIC_FORMS_MOCK === 'on';

const SENDING_MS = 1200;

export async function mockSubmit(body: FormData): Promise<{
  ok: boolean;
  followUp?: { documentId: string; token: string };
  replayed?: boolean;
  verificationError?: string;
}> {
  await new Promise((resolve) => setTimeout(resolve, SENDING_MS));
  const email = body.get('email') ?? body.get('clientEmail');
  if (typeof email === 'string' && email.startsWith('error@')) return { ok: false };
  /* Each send a new enquiry, as the CMS answers, so a conversion counts once per send. */
  return { ok: true, followUp: { documentId: `mock-${crypto.randomUUID()}`, token: 'mock' } };
}

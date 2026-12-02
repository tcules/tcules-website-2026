import { answerClientContact } from '@/content';
import { cleanHeardAbout } from '@/lib/heard-about';

function done(status: number) {
  return new Response(null, { status, headers: { 'Cache-Control': 'no-store' } });
}

/**
 * The sent view's follow-up answers (F.4): "How did you hear about us?", saved onto the enquiry it
 * follows. The enquiry's one-time key, handed back to the browser that sent it, is the only proof
 * asked for; the CMS checks it and keeps known answers only. Sent by `sendBeacon` as the reader
 * leaves, so nothing reads the reply: it is a status code and no body.
 */
export async function POST(request: Request) {
  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return done(400);
  }
  const documentId = form.get('documentId');
  const token = form.get('token');
  if (typeof documentId !== 'string' || typeof token !== 'string' || !documentId || !token)
    return done(400);
  if (documentId.length > 64 || token.length > 128) return done(400);
  const heardAbout = cleanHeardAbout(form.getAll('heard_about'));
  try {
    return done((await answerClientContact({ documentId, token, heardAbout })) ? 204 : 403);
  } catch {
    return done(502);
  }
}

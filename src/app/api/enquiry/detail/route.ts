import { updateClientContactDetail } from '@/content';

function done(status: number) {
  return new Response(null, { status, headers: { 'Cache-Control': 'no-store' } });
}

const WINDOWS = new Set(['asap', 'month', 'later', '']);

/**
 * A receipt's optional detail (Jatin's enquiry spec, § 3), saved onto the enquiry it follows: the
 * capacity start window, or the quote's link to a brief. The enquiry's key, handed back only to the
 * browser that sent it, is the proof; the CMS checks it, its expiry and that the enquiry's intent
 * takes this detail, and a repeat of the same value changes nothing. The link is never fetched.
 */
export async function POST(request: Request) {
  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return done(400);
  }
  const { documentId, token, startWindow, briefLink, clearBriefLink } = body;
  if (typeof documentId !== 'string' || typeof token !== 'string' || !documentId || !token)
    return done(400);
  if (documentId.length > 64 || token.length > 256) return done(400);

  const update: Parameters<typeof updateClientContactDetail>[0] = { documentId, token };
  if (typeof startWindow === 'string') {
    if (!WINDOWS.has(startWindow)) return done(400);
    update.startWindow = startWindow as 'asap' | 'month' | 'later' | '';
  } else if (clearBriefLink === true) {
    update.clearBriefLink = true;
  } else if (typeof briefLink === 'string') {
    try {
      const url = new URL(briefLink);
      if (url.protocol !== 'https:' || url.username || url.password || briefLink.length > 2048)
        return done(400);
    } catch {
      return done(400);
    }
    update.briefLink = briefLink;
  } else {
    return done(400);
  }

  try {
    return done((await updateClientContactDetail(update)) ? 204 : 403);
  } catch {
    return done(502);
  }
}

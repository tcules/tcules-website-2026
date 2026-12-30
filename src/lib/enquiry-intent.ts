import { type Intent, isIntent } from './analytics';
import { ANCHORS, anchorHref, ROUTES } from './routes';

/*
 * How a button names its engagement (docs/research/enquiry-spec-2026-12-19.md § 1, § 2): explicitly,
 * in its link, never from its words or from the last button pressed. The link is also the button's
 * fallback for a page whose script never ran, so it is a real Contact destination:
 *
 *   #enquiry                    this page's own form, which is always the free product review
 *   /contact?intent=capacity    Contact, with the engagement picked
 *
 * Only the four allowed values travel; anything else is no intent at all.
 */

export const INTENT_PARAM = 'intent';

/** The engagement a link names, if it names one. `#enquiry` is the page's review form. */
export function intentOfLink(url: URL, page: string): Intent | undefined {
  const named = url.searchParams.get(INTENT_PARAM);
  if (isIntent(named)) return named;
  if (url.pathname === page && url.hash === anchorHref(ANCHORS.enquiry)) return 'review';
  return undefined;
}

/** Contact, with an engagement picked: the fallback a button with an intent links to. */
export function contactHref(intent: Intent): string {
  return `${ROUTES.contact}?${INTENT_PARAM}=${intent}`;
}

/**
 * "How did you hear about us?" — asked on the sales form's sent view (F.4), after the enquiry has
 * gone, and saved onto the same enquiry by a follow-up (the CMS's `answerClientContact`). The keys
 * are what is stored; the CMS keeps the same list and drops anything else. The labels are the
 * enquiry pop-up's list (design/enquiry-popup, 18 Nov 2026), pick any.
 */
export const HEARD_ABOUT = [
  { value: 'search', label: 'Google or another search engine' },
  { value: 'ai_assistant', label: 'ChatGPT, Claude, Perplexity or another AI assistant' },
  { value: 'linkedin', label: 'LinkedIn' },
  { value: 'clutch', label: 'Clutch' },
  { value: 'colleague', label: 'A colleague or friend' },
  { value: 'other', label: 'Something else' },
] as const;

export type HeardAbout = (typeof HEARD_ABOUT)[number]['value'];

const KEYS = new Set<string>(HEARD_ABOUT.map((option) => option.value));

/** The known keys from a posted list, once each, in the order given. */
export function cleanHeardAbout(values: readonly unknown[]): HeardAbout[] {
  const kept: HeardAbout[] = [];
  for (const value of values) {
    if (typeof value === 'string' && KEYS.has(value) && !kept.includes(value as HeardAbout))
      kept.push(value as HeardAbout);
  }
  return kept;
}

/**
 * Whether a message mentions an NDA in so many words (Jatin's enquiry spec, § 4): "NDA",
 * "non-disclosure" or "confidentiality agreement". Such an enquiry gets the neutral receipt, on
 * screen and by email, and no optional step until a person has read it. A plain word match, as the
 * spec asks: these cues cannot establish meaning, and no classifier is added for them. The CMS runs
 * the same rule for the email.
 */
export function mentionsConfidentiality(message: string): boolean {
  return /\b(?:nda|non[\s-]?disclosure|confidentiality agreement)s?\b/i.test(message);
}

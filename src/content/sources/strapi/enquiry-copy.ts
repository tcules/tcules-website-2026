import { cache } from 'react';

import type { EnquiryCopy, EnquiryIntentCopy, EnquiryIntentKey } from '../../types';
import { ENQUIRY_COPY_DEFAULTS } from '../enquiry-copy-defaults';
import { publicGraphql } from './public-graphql';

const ENQUIRY_SETTING_QUERY = `
  query EnquirySetting {
    enquirySetting {
      intents {
        intent formHeading supportingLine compactLine messageLabel messageHint submitLabel
        receiptHeading receiptBody
      }
      ndaReceiptHeading ndaReceiptBody
      capacityChoiceAsap capacityChoiceMonth capacityChoiceLater capacityChoiceSkip
      proofProjects proofCountries proofRatingText proofRatingUrl
    }
  }
`;

type Text = string | null | undefined;
type Setting = {
  intents:
    | {
        intent: Text;
        formHeading: Text;
        supportingLine: Text;
        compactLine: Text;
        messageLabel: Text;
        messageHint: Text;
        submitLabel: Text;
        receiptHeading: Text;
        receiptBody: Text;
      }[]
    | null;
  ndaReceiptHeading: Text;
  ndaReceiptBody: Text;
  capacityChoiceAsap: Text;
  capacityChoiceMonth: Text;
  capacityChoiceLater: Text;
  capacityChoiceSkip: Text;
  proofProjects: Text;
  proofCountries: Text;
  proofRatingText: Text;
  proofRatingUrl: Text;
};

/* Said once per server, not once per page: a CMS without the single type is one fact. */
let warned = false;

/** The CMS's words where it has some, else the spec's. */
function or(value: Text, fallback: string): string {
  const trimmed = value?.trim();
  return trimmed ? trimmed : fallback;
}

/** A rating link only if it is an https address. */
function httpsOr(value: Text, fallback: string): string {
  const trimmed = value?.trim();
  if (!trimmed) return fallback;
  try {
    return new URL(trimmed).protocol === 'https:' ? trimmed : fallback;
  } catch {
    return fallback;
  }
}

/**
 * The commercial enquiry's words (Jatin's enquiry spec § 2, § 3), from the CMS's Enquiry Settings
 * single type, field by field over the spec's own copy: a field the CMS leaves empty, or a CMS that
 * cannot answer, keeps the spec's words, so a form is never without a heading, a label or a receipt.
 */
export const getPublishedEnquiryCopy = cache(async (): Promise<EnquiryCopy> => {
  const base = ENQUIRY_COPY_DEFAULTS;
  let setting: Setting | null = null;
  try {
    ({ enquirySetting: setting } = await publicGraphql<{ enquirySetting: Setting | null }>(
      ENQUIRY_SETTING_QUERY,
      'EnquirySetting',
    ));
  } catch (error) {
    /* A CMS without the single type yet (or down): the spec's words. */
    if (!warned) {
      warned = true;
      console.warn(`Enquiry copy: using the spec's words. ${(error as Error).message}`);
    }
    return base;
  }
  if (!setting) return base;

  const intents = { ...base.intents };
  for (const row of setting.intents ?? []) {
    const key = row.intent as EnquiryIntentKey;
    const fallback = base.intents[key];
    if (!fallback) continue;
    const words: EnquiryIntentCopy = {
      heading: or(row.formHeading, fallback.heading),
      lead: or(row.supportingLine, fallback.lead),
      messageLabel: or(row.messageLabel, fallback.messageLabel),
      hint: or(row.messageHint, fallback.hint),
      submit: or(row.submitLabel, fallback.submit),
      receiptHeading: or(row.receiptHeading, fallback.receiptHeading),
      receiptBody: or(row.receiptBody, fallback.receiptBody),
    };
    const compact = row.compactLine?.trim() || fallback.compact;
    intents[key] = compact ? { ...words, compact } : words;
  }

  const labels = {
    asap: setting.capacityChoiceAsap,
    month: setting.capacityChoiceMonth,
    later: setting.capacityChoiceLater,
  };
  return {
    ...base,
    intents,
    proof: {
      projects: or(setting.proofProjects, base.proof.projects),
      countries: or(setting.proofCountries, base.proof.countries),
      rating: or(setting.proofRatingText, base.proof.rating),
      ratingUrl: httpsOr(setting.proofRatingUrl, base.proof.ratingUrl),
    },
    nda: {
      ...base.nda,
      receiptHeading: or(setting.ndaReceiptHeading, base.nda.receiptHeading),
      receiptBody: or(setting.ndaReceiptBody, base.nda.receiptBody),
    },
    capacity: {
      ...base.capacity,
      choices: base.capacity.choices.map((choice) => ({
        ...choice,
        label: or(labels[choice.value], choice.label),
      })),
      skip: or(setting.capacityChoiceSkip, base.capacity.skip),
    },
  };
});

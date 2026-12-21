'use client';

import { createContext, type ReactNode, useContext } from 'react';

import type { Intent } from '@/lib/analytics';

/*
 * The words of the commercial enquiry (Jatin's enquiry spec, docs/research/enquiry-spec-2026-12-19.md
 * § 2, § 3), per intent. They are the CMS's (the `enquirySetting` single type, kept by the team), read
 * once by the root layout and handed to every sales form on the site through this provider, so the
 * page's form, the phone's sheet and the laptop's popup say the same thing. The form never invents
 * these words; it only chooses which to show.
 *
 * Every receipt line may carry `{{email}}`: the receipt puts the address the enquiry was sent from
 * there, as text.
 */

export type IntentCopy = {
  /** The overlay's heading (the page's form sits under its band's own heading instead). */
  heading: string;
  /** The line under the heading. */
  lead: string;
  /** The shorter line a phone's sheet shows, where the intent has one (review). */
  compact?: string;
  messageLabel: string;
  hint: string;
  submit: string;
  receiptHeading: string;
  receiptBody: string;
};

export type SalesCopy = {
  intents: Record<Intent, IntentCopy>;
  /** "We'll reply within one business day.", under the send. */
  reply: string;
  /** The proof line: three facts, the rating linked. */
  proof: { projects: string; countries: string; rating: string; ratingUrl: string };
  nda: {
    toggle: string;
    note: string;
    submit: string;
    receiptHeading: string;
    receiptBody: string;
  };
  /** The neutral receipt, for a message that mentions confidentiality. */
  neutral: { receiptHeading: string; receiptBody: string };
  capacity: {
    question: string;
    choices: readonly { value: 'asap' | 'month' | 'later'; label: string }[];
    skip: string;
    saved: string;
    change: string;
  };
  quote: {
    question: string;
    share: string;
    later: string;
    fieldLabel: string;
    hint: string;
    add: string;
    saved: string;
    replace: string;
    remove: string;
  };
  startAnother: string;
  errors: { send: string; update: string };
};

const SalesCopyContext = createContext<SalesCopy | undefined>(undefined);

/** Hand the CMS's enquiry words to every sales form below (the root layout, a specimen). */
export function SalesCopyProvider({ copy, children }: { copy: SalesCopy; children: ReactNode }) {
  return <SalesCopyContext.Provider value={copy}>{children}</SalesCopyContext.Provider>;
}

/** The enquiry words, where a provider gives them. */
export function useSalesCopy(): SalesCopy | undefined {
  return useContext(SalesCopyContext);
}

/** A receipt line with the address put in, as text. */
export function withEmail(line: string, email: string): string {
  return line.replace(/\{\{\s*email\s*\}\}/g, email);
}

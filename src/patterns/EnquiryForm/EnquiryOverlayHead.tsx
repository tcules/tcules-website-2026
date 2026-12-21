'use client';

import type { ReactNode } from 'react';

import { Layout } from '@/components';
import type { Intent } from '@/lib/analytics';

import styles from './EnquiryForm.module.css';
import type { SalesCopy } from './sales-copy';

/**
 * The head of the enquiry overlay (Jatin's enquiry spec § 2): the intent's heading, its line (the
 * shorter one on a phone's sheet, where the intent has one) and the proof line, then the form. The
 * heading carries `data-sheet-focus`, so the sheet moves focus to it on opening. The proof is the
 * same three facts for every intent, and only the rating is a link. Once the form below is a
 * receipt, the head steps aside: the receipt's own heading says what happened.
 */
export function EnquiryOverlayHead({
  headingId,
  intent,
  copy,
  compact = false,
  children,
}: {
  headingId: string;
  intent: Intent;
  copy: SalesCopy | undefined;
  compact?: boolean;
  children: ReactNode;
}) {
  const words = copy?.intents[intent];
  if (!words || !copy) return <>{children}</>;
  const line = compact && words.compact ? words.compact : words.lead;
  return (
    <Layout rowGap="block" className={styles.overlay}>
      <Layout rowGap="tight" className={styles.overlayHead}>
        <h2 className={styles.overlayHeading} id={headingId} tabIndex={-1} data-sheet-focus="">
          {words.heading}
        </h2>
        <p className={styles.overlayLead}>{line}</p>
        <p className={styles.dressLine}>
          {copy.proof.projects} · {copy.proof.countries} ·{' '}
          <a href={copy.proof.ratingUrl} target="_blank" rel="noopener noreferrer">
            {copy.proof.rating}
          </a>
        </p>
      </Layout>
      {children}
    </Layout>
  );
}

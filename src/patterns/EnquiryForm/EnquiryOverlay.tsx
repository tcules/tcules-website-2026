'use client';

import type { ReactNode, Ref } from 'react';

import { Icon, Layout, Stat } from '@/components';
import { cx } from '@/lib/cx';

import styles from './EnquiryForm.module.css';
import { ReplyStill } from './ReplyDrawing';
import type { IntentCopy, SalesCopy } from './sales-copy';

/**
 * The overlay's two parts (Devagya, 22 Dec 2026, Round 13 of the Form Emails canvas). From 1024 they are
 * two halves side by side, the first tinted: what the enquiry is for beside the form, then the drawing
 * beside the receipt. Below 1024 they stack: the words over the fields, the drawing over the receipt.
 * On a phone the two fill the sheet, and `grow` says which one takes the spare height.
 */
export function OverlaySplit({
  ref,
  aside,
  grow,
  minBlock,
  over,
  children,
}: {
  ref?: Ref<HTMLElement>;
  aside: ReactNode;
  grow: 'aside' | 'main';
  /** The height the form had, which the receipt keeps in the popup. */
  minBlock?: number;
  /** Drawn over both parts, out of the flow (the sent move). */
  over?: ReactNode;
  children: ReactNode;
}) {
  return (
    <Layout
      ref={ref}
      columns={{ lg: [2, 3] }}
      className={cx(styles.split, grow === 'main' && styles.splitGrowMain)}
      style={minBlock ? { minBlockSize: minBlock } : undefined}
    >
      {aside}
      <div className={styles.splitMain}>{children}</div>
      {over}
    </Layout>
  );
}

/** "90+ projects" as a figure and what it counts: "90+", "Projects". */
function figureOf(line: string): { value: string; label: string } {
  const [value = '', ...rest] = line.trim().split(/\s+/);
  const label = rest.join(' ');
  return { value, label: label.charAt(0).toUpperCase() + label.slice(1) };
}

/**
 * The first half while the form is open: the intent's heading and line and, from 1024, the waiting
 * drawing and the three facts. The heading carries `data-sheet-focus`, so the sheet moves focus to it on
 * opening. A phone's form stays lean: words and fields only.
 */
export function OverlayAside({ words, proof }: { words: IntentCopy; proof: SalesCopy['proof'] }) {
  const projects = figureOf(proof.projects);
  const countries = figureOf(proof.countries);
  const rating = figureOf(proof.rating);
  return (
    <div className={styles.splitAside}>
      <Layout rowGap="block" fillFirst>
        <Layout rowGap="block" className={styles.asideTop}>
          <Layout rowGap="tight" className={styles.asideWords}>
            <h2 className={styles.overlayHeading} tabIndex={-1} data-sheet-focus="">
              {words.heading}
            </h2>
            <p className={styles.overlayLead}>{words.compact ?? words.lead}</p>
          </Layout>
          <div className={cx(styles.asideWide, styles.restArt)}>
            <ReplyStill moment="rest" />
          </div>
        </Layout>
        <div className={styles.asideWide}>
          <Layout as="ul" columns={{ base: 3 }} colGap="text">
            <Stat as="li" size="sm" {...projects} />
            <Stat as="li" size="sm" {...countries} />
            <Stat
              as="li"
              size="sm"
              value={rating.value}
              mark={<Icon name="star" size="lg" />}
              source={
                <a
                  className={styles.proofLink}
                  href={proof.ratingUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={proof.rating}
                >
                  {rating.label}
                </a>
              }
            />
          </Layout>
        </div>
      </Layout>
    </div>
  );
}

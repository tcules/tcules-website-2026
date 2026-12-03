import type { ReactNode } from 'react';

import { cx } from '@/lib/cx';

import styles from './RatingBadge.module.css';

export type RatingBadgeProps = {
  /** The score as published — '4.8', a string: nothing formats it, and '5.0' stays '5.0'. */
  score: string;
  /** The platform, in words. It is the badge's accessible name with the score: "4.8 on Clutch". */
  platform: string;
  /** The profile the score is read from. A claim with a source has to be reachable. */
  href: string;
  /**
   * The leading glyph, composed by the caller — in practice `<Icon name="star" />`. Taken as a node
   * for the same reason as `mark`: a primitive does not import a sibling. Decorative.
   */
  icon?: ReactNode;
  /**
   * The platform's mark, composed by the caller — in practice `<BrandMark name="clutch" />`. Taken
   * as a node, not imported, so the badge does not weld itself to one mark set (CLAUDE.md §
   * Sideways has an idiom). Decorative: the platform name beside it is the accessible name.
   */
  mark?: ReactNode;
  /**
   * Whether the score is printed inside the pill. Default `true`. `false` when the score is already
   * set large beside the badge — the rating-led testimonial (cmp-testimonials, 6 Oct 2026) prints
   * "4.8" at stat scale directly above it, and "4.8 / ★ 4.8 on Clutch" says the number twice. The
   * pill then reads "Rated on Clutch". The score is never dropped from the claim: it follows the
   * platform in visually hidden text, so the link's name starts with what the eye reads (WCAG 2.5.3,
   * a voice user can say "Rated on Clutch") and still carries the number — "Rated on Clutch, 4.8
   * (opens in a new tab)".
   */
  showScore?: boolean;
  /**
   * The top of the platform's scale ("5"), said after the score in the hidden text when the pill
   * does not print the score — "Rated on Clutch, 4.8 out of 5" — because the large numeral beside it
   * shows "/ 5" to the eye (rating-led, fix round 2). Ignored while `showScore` is on.
   */
  scale?: string;
  /**
   * The pill's edge. `pill` (default) is the outline pill. `plain` drops the outline and the inline
   * padding, so the claim reads as a line of mono type in the label voice — the badge as a hero's
   * eyebrow (r7-hero, owner 7 Oct 2026, after doodle.com), where a 12px label sits over a 67px title
   * and a second outline above the solid ask would read as a control. The block padding stays, so
   * the link keeps a target taller than 24 (WCAG 2.5.8). Placement is still the parent's.
   *
   * `note` (owner, 19 Nov 2026, /contact: "it needs to be more like a note and not a badge at
   * all"): the claim as a line of the page's own words, not the label voice — the row of stars,
   * then "Rated 4.8 on Clutch" in body-sm, sentence case, in the badge's muted ink, no outline, no
   * mono, no platform mark (the name is in the sentence). The stars come from `icon` and `stars`
   * as ever. The sentence is the link's name, so a screen reader hears exactly what the eye reads.
   * `showScore`, `scale` and `mark` are ignored: the sentence always carries the score.
   */
  frame?: 'pill' | 'plain' | 'note';
  /**
   * `md` (default): 14px text, 16px marks, wherever the badge is a claim a band makes (owner, 29 Oct
   * 2026). `sm`: 12px text, 14px marks, where it is chrome, the site footer (owner, 30 Oct 2026;
   * decisions/2026-10-30-footer-takes-the-small-rating-badge).
   */
  size?: 'md' | 'sm';
  /**
   * What the claim says beyond the pill, for assistive technology and machines only — in practice
   * the copy's own words after the score: "from 13 reviews. Read the reviews" (owner, 29 Oct 2026:
   * a rating is always the badge, never text and a link; "from 13 reviews" is not shown wherever a
   * badge is, and "Read the reviews" is the badge's name, not visible text). It follows the visible
   * words in visually hidden text, so the link's accessible name STARTS with what the eye reads
   * (WCAG 2.5.3 label in name) and goes on: "4.8 on Clutch from 13 reviews. Read the reviews (opens
   * in a new tab)". An `aria-label` would replace the visible words rather than extend them.
   */
  detail?: string;
  /**
   * How many times the glyph is set. `one` (default): the single star that marks the claim as a
   * rating. `five` (owner, 19 Nov 2026, after Jatin's "9 · Contact" board, "★★★★★ Rated 4.8 on
   * Clutch"): the row of five a reader recognises as a review score at a glance, before the number,
   * where the badge stands alone as the evidence beside an ask (the contact hero). Five FULL stars,
   * as the board draws them: the row says "a five-star scale", and the published score beside it is
   * the exact claim — a 4.8 drawn as four and four-fifths would be a second, rounder number to read.
   * Decorative, like the single star: the accessible name stays "4.8 on Clutch" ("Rated 4.8 on
   * Clutch" in the `note` frame). Ignored without `icon`.
   */
  stars?: 'one' | 'five';
};

const STAR_ROW = [0, 1, 2, 3, 4] as const;

/**
 * RatingBadge — a third-party score and the profile it comes from, as one outline pill that links
 * to the source. Built 1 Oct 2026 out of the footer's private badge, when the service pages'
 * testimonial band needed the same claim: one badge, one score source, two placements.
 *
 * An OUTLINE, not a fill: it is a claim with a source, and a filled chip beside a solid button reads
 * as a second action. It always leaves the site, so it opens in a new tab and says so in words.
 * Every arrangement inside it is the pill's own (star, score, mark and name on one line), so it
 * arranges itself with inline-flex rather than a Cluster: a primitive does not import a sibling.
 *
 * It sets NO placement of its own. Where the badge sits — start, end — is the parent's decision; a
 * `justify-self` here once overrode the footer column's `justify-items: end` and moved the badge.
 */
export function RatingBadge({
  score,
  platform,
  href,
  icon,
  mark,
  showScore = true,
  scale,
  frame = 'pill',
  size = 'md',
  detail,
  stars = 'one',
}: RatingBadgeProps) {
  return (
    <a
      className={cx(
        styles.badge,
        frame === 'plain' && styles.plain,
        frame === 'note' && styles.note,
        size === 'sm' && styles.sm,
      )}
      href={href}
      target="_blank"
      rel="noreferrer noopener"
    >
      {/* Decorative: "4.8 on Clutch" is the whole claim. A glyph from the set, not a ★ character:
          the mono face has no ★, so every browser fell back to a different font and the star's
          centre landed somewhere different on each (1 Oct 2026). An SVG centres exactly. */}
      {icon ? (
        stars === 'five' ? (
          /* The five as one unit, set `inline` apart (tighter than the badge's own gap), so the
             row reads as one mark beside the score rather than five items. */
          <span className={styles.stars} aria-hidden="true">
            {STAR_ROW.map((i) => (
              <span key={i} className={styles.star}>
                {icon}
              </span>
            ))}
          </span>
        ) : (
          <span className={styles.star} aria-hidden="true">
            {icon}
          </span>
        )
      ) : null}
      {frame === 'note' ? (
        /* The note's one sentence, in the copy's case: "Rated 4.8 on Clutch". */
        <span className={styles.text}>{`Rated ${score} on ${platform}`}</span>
      ) : (
        <BadgeWords score={score} platform={platform} mark={mark} showScore={showScore} scale={scale} />
      )}
      {detail?.trim() ? <span className={styles.hint}> {detail.trim()}</span> : null}
      <span className={styles.hint}> (opens in a new tab)</span>
    </a>
  );
}

/** The pill's words: the score (or "Rated"), then the platform's lockup, and the hidden score. */
function BadgeWords({
  score,
  platform,
  mark,
  showScore,
  scale,
}: Pick<RatingBadgeProps, 'score' | 'platform' | 'mark' | 'scale'> & { showScore: boolean }) {
  return (
    <>
      {/* Each run of text is its own box, trimmed to the capitals (see .text), so the flex row
          centres the star and the mark on the middle of the caps rather than on a line box that
          carries the face's descender space below them. */}
      <span className={styles.text}>{showScore ? `${score} on` : 'Rated on'}</span>{' '}
      {/* A literal space, so the accessible name is "Rated on Clutch" whatever the browser makes
          of the flex items' boundary; whitespace in a flex row renders nothing. */}
      <span className={styles.lockup}>
        {mark ? (
          <span className={styles.mark} aria-hidden="true">
            {mark}
          </span>
        ) : null}
        <span className={styles.text}>{platform}</span>
      </span>
      {showScore ? null : (
        <span className={styles.hint}>
          , {score}
          {scale ? ` out of ${scale}` : null}
        </span>
      )}
    </>
  );
}

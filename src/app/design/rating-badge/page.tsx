import {
  BrandMark,
  Cluster,
  Icon,
  Layout,
  RatingBadge,
  Section,
  type SectionSurface,
} from '@/components';
import { EXTERNAL } from '@/lib/routes';

import { Specimen } from '../_specimen/Specimen';

const SURFACES: readonly SectionSurface[] = ['paper', 'tint', 'ink', 'blue'];

/* The specimen's own figure, not the live one: the live score lives behind the content seam
   (fixtures/ratings.ts) and a specimen route does not import content. */
const SCORE = '4.8';

export default function RatingBadgeSpecimen() {
  return (
    <>
      <Section>
        <Layout rowGap="block">
          <h1>RatingBadge</h1>
          <p>
            A third-party score and the profile it comes from, as one outline pill that links to
            the source and opens in a new tab. An outline, not a fill: it is a claim with a
            source, and a filled chip beside a solid button would read as a second action. The
            platform mark is composed by the caller and passed in.
          </p>
        </Layout>
      </Section>
      {SURFACES.map((surface, index) => (
        <Section key={surface} surface={surface}>
          <Layout rowGap="stack">
            {index === 0 ? <h2>1 · Four surfaces · identical markup</h2> : null}
            <Specimen
              title={surface}
              note="with the Clutch mark, without a mark, showScore={false} (the score set large beside it; the name still carries it), frame plain (no outline: the hero eyebrow, r7-hero), and with `detail` (the copy's words after the score, read but not shown). Text 14, marks 16 (owner, 29 Oct 2026); last, size sm, 12 and 14, the footer's (owner, 30 Oct 2026)"
            >
              <Cluster colGap="block" rowGap="block">
                <RatingBadge
                  score={SCORE}
                  platform="Clutch"
                  href={EXTERNAL.clutch}
                  icon={<Icon name="star" size="sm" />}
                  mark={<BrandMark name="clutch" />}
                />
                <RatingBadge score="5.0" platform="Clutch" href={EXTERNAL.clutch} />
                <RatingBadge
                  score={SCORE}
                  platform="Clutch"
                  href={EXTERNAL.clutch}
                  icon={<Icon name="star" size="sm" />}
                  mark={<BrandMark name="clutch" />}
                  showScore={false}
                />
                <RatingBadge
                  score={SCORE}
                  platform="Clutch"
                  href={EXTERNAL.clutch}
                  icon={<Icon name="star" size="sm" />}
                  mark={<BrandMark name="clutch" />}
                  frame="plain"
                />
                <RatingBadge
                  score={SCORE}
                  platform="Clutch"
                  href={EXTERNAL.clutch}
                  icon={<Icon name="star" size="sm" />}
                  mark={<BrandMark name="clutch" />}
                  detail="from 13 reviews. Read the reviews"
                />
                <RatingBadge
                  size="sm"
                  score={SCORE}
                  platform="Clutch"
                  href={EXTERNAL.clutch}
                  icon={<Icon name="star" size="sm" />}
                  mark={<BrandMark name="clutch" />}
                />
              </Cluster>
            </Specimen>
            <Specimen
              title={`${surface} · stars five`}
              note={
                'stars="five" (owner, 19 Nov 2026, after Jatin\'s "9 · Contact" board): the row of five full stars, an inline (4) apart, then the score and the mark. Five full, as the board draws them: the row names the five-star scale and the published 4.8 beside it is the exact claim. The pill, frame plain, and size sm. The accessible name is unchanged ("4.8 on Clutch"); the stars are decorative.'
              }
            >
              <Cluster colGap="block" rowGap="block">
                <RatingBadge
                  score={SCORE}
                  platform="Clutch"
                  href={EXTERNAL.clutch}
                  icon={<Icon name="star" size="sm" />}
                  mark={<BrandMark name="clutch" />}
                  stars="five"
                />
                <RatingBadge
                  score={SCORE}
                  platform="Clutch"
                  href={EXTERNAL.clutch}
                  icon={<Icon name="star" size="sm" />}
                  mark={<BrandMark name="clutch" />}
                  stars="five"
                  frame="plain"
                />
                <RatingBadge
                  size="sm"
                  score={SCORE}
                  platform="Clutch"
                  href={EXTERNAL.clutch}
                  icon={<Icon name="star" size="sm" />}
                  mark={<BrandMark name="clutch" />}
                  stars="five"
                />
              </Cluster>
            </Specimen>
            <Specimen
              title={`${surface} · frame note`}
              note={
                'frame="note" (owner, 19 Nov 2026, /contact: "more like a note and not a badge at all"): the five stars at 14 in the star ink, then "Rated 4.8 on Clutch" in body-sm, sentence case, in the muted --rbadge-note-fg, the badge\'s tight (8) between. No outline, no mono, no platform mark. Still the link to the profile; its name is the sentence the eye reads, "Rated 4.8 on Clutch (opens in a new tab)". Hover moves the words to the badge\'s hover fg. Used under the /contact hero\'s aside note. Second item: the one-star note.'
              }
            >
              <Cluster colGap="block" rowGap="block">
                <RatingBadge
                  score={SCORE}
                  platform="Clutch"
                  href={EXTERNAL.clutch}
                  icon={<Icon name="star" size="sm" />}
                  stars="five"
                  frame="note"
                />
                <RatingBadge
                  score={SCORE}
                  platform="Clutch"
                  href={EXTERNAL.clutch}
                  icon={<Icon name="star" size="sm" />}
                  frame="note"
                />
              </Cluster>
            </Specimen>
          </Layout>
        </Section>
      ))}
      <Section>
        <Layout rowGap="block">
          <h2>2 · What this page cannot force</h2>
          <p>
            Hover and keyboard focus move the ink and the rule together; the star holds. Tab to
            the badge to see the ring. Its accessible name is the score, the platform and
            &ldquo;(opens in a new tab)&rdquo;; with <code>showScore=&#123;false&#125;</code> it
            is &ldquo;Rated on Clutch, 4.8 (opens in a new tab)&rdquo; — the visible words
            first. With <code>detail</code> the copy&rsquo;s words follow the visible ones,
            unseen: &ldquo;4.8 on Clutch from 13 reviews. Read the reviews (opens in a new
            tab)&rdquo; (owner, 29 Oct 2026: a rating is always this badge, never text and a
            link).
          </p>
        </Layout>
      </Section>
    </>
  );
}

import type { ReactNode } from 'react';

import { Cluster, Icon, Layout, Prose, RatingBadge } from '@/components';
import { cx } from '@/lib/cx';
import { ENDPOINTS, ROUTES } from '@/lib/routes';
import {
  ContentSection,
  ContentSectionText,
  CtaRow,
  EnquiryForm,
  OfferSheet,
} from '@/patterns';

import type {
  ContactAsk,
  ContactChannel,
  ContactPageModel,
  ContactProof,
  ContactSection,
} from './published-contact-model';
import { PublishedHero, PublishedSection } from './PublishedHome';
import { labelWithoutArrow } from './text';
import styles from './PublishedContact.module.css';

type Surface = 'paper' | 'tint';
type Cta = Extract<ContactSection, { type: 'cta' }>;

/** A page to go to, or the map: the kit's link button (mono label, arrow), never an inline link. */
function linkButton(label: string, href: string) {
  return <CtaRow rule={false} actions={[{ label: labelWithoutArrow(label), href }]} />;
}

/**
 * Contact's form beside the hero's copy (the overhaul, owner 19 Nov 2026: "the form is just the form;
 * not in the island", then "form needs a bounding box, just not an island"): the enquiry card dress
 * in its own hairline box, headed by its own title and line; name, work email, what you're working
 * on and the optional link; the send with its promise under it and the NDA line on its own hairline.
 *
 * Sales only (F.8): the enquiry set, posted as a sales form, so the phone's bottom sheet draws this
 * same form (it registers itself as the page form, F.5) and job applicants are led to Careers in the
 * copy before it. The board's start chips stay out (decisions/2026-11-27-enquiries-carry-no-intent).
 */
function HeroForm({ section, ask }: { section: Cta; ask?: ContactAsk }) {
  const { form, id = 'enquiry', heading, lead, footnote } = section;
  if (!form) return null;
  return (
    <div id={id}>
      <EnquiryForm
        action={ENDPOINTS.enquiry}
        context={{
          originRoute: ROUTES.contact,
          placement: id,
          family: 'page',
          serviceOrAudit: ROUTES.contact.slice(1),
          referrer: '',
          campaign: '',
        }}
        label={heading}
        head={{ title: heading, body: lead }}
        submitLabel={form.submitLabel}
        caption={null}
        success={form.success}
        nextSteps={form.nextSteps}
        fieldScale="md"
        frame="outline"
        variant="enquiry"
        urlLabel={form.urlLabel}
        dress={{
          kind: 'card',
          /* The standard enquiry's order, as in the phone sheet (owner, 1 Dec 2026): name, work
             email, what you're working on, then the optional link. */
          name: true,
          emailLabel: 'Work email',
          /* Which engagement first, opening on "Not sure yet", and an optional phone after the
             address (owner, 2 Dec 2026; decisions/2026-12-02-contact-is-a-sales-form,
             2026-12-02-sales-and-careers-form-fields). The button follows the pick. */
          intent: ask
            ? {
                question: ask.question,
                initial: ask.initial,
                options: ask.engagements.map(({ value, label, submit }) => ({
                  value,
                  label,
                  submit,
                })),
              }
            : undefined,
          phone: true,
          reply: form.reply ?? form.caption,
          note: footnote,
        }}
      />
    </div>
  );
}

/**
 * The hero's proof, one unit on the aside's hairline: the call sentence, then its platform score as
 * a note (five stars, "Rated 4.8 on Clutch") a `tight` step under it, so the score reads as the
 * sentence's evidence rather than a second floating line (owner, 1 Dec 2026).
 */
function HeroProof({ proof }: { proof: ContactProof }) {
  return (
    <Layout rowGap="tight">
      <Prose html={`<p>${proof.note}</p>`} />
      <div>
        <RatingBadge
          score={proof.rating.score}
          platform={proof.rating.platform}
          href={proof.rating.href}
          icon={<Icon name="star" size="sm" />}
          stars="five"
          frame="note"
        />
      </div>
    </Layout>
  );
}

/**
 * F.8: job applicants are led to Careers before the form, in the CMS's own words for that route
 * ("Looking to work with us?" → Careers), so applications stop arriving as client enquiries. A quiet
 * line with no rule at the foot of the copy column, level with the form's bottom edge from 1024
 * (PageHero `copyFoot`); it centres with the copy once the form drops under it.
 */
function CareersRoute({
  careers,
  elsewhere,
}: {
  careers?: ContactChannel;
  elsewhere?: { words: string; email: ContactChannel };
}) {
  const address = elsewhere?.email.href.replace(/^mailto:/u, '');
  return (
    <Layout rowGap="text">
      {careers ? (
        <Cluster
          colGap="text"
          rowGap="tight"
          align="center"
          justify={{ base: 'center', lg: 'start' }}
        >
          <p className={styles.careersLabel}>{careers.title}</p>
          {linkButton(careers.action, careers.href)}
        </Cluster>
      ) : null}
      {/* Everything that is neither a project nor an application: a person's inbox, not a form
          (owner, 2 Dec 2026; decisions/2026-12-02-contact-is-a-sales-form). */}
      {elsewhere && address ? (
        <p className={cx(styles.careersLabel, styles.elsewhere)}>
          {elsewhere.words} <a href={elsewhere.email.href}>{address}</a>
        </p>
      ) : null}
    </Layout>
  );
}

/** One way to write in: its label in the sans body voice, the address or link under it. */
function ChannelWords({ label, children }: { label: string; children: ReactNode }) {
  return (
    <Layout rowGap="tight">
      <p className={styles.channelLabel}>{label}</p>
      {children}
    </Layout>
  );
}

/**
 * The other ways to reach the studio (the overhaul's board): the mailboxes and pages as one ruled
 * column, the studio's address beside them with its map link and the hours note under it. A split,
 * so `section` between.
 */
function Channels({
  section,
  surface,
}: {
  section: Extract<ContactSection, { type: 'channels' }>;
  surface: Surface;
}) {
  const { id, heading, headingId, channels, note } = section;
  if (channels.length === 0) return null;
  const ways = channels.filter((channel) => channel.kind !== 'studio');
  const studio = channels.find((channel) => channel.kind === 'studio');
  return (
    <ContentSection
      id={id}
      heading={heading}
      headingId={headingId}
      surface={surface}
      data-band="C-channels"
    >
      <Layout columns={{ base: 1, lg: [1, 1] }} colGap="section" rowGap="stack" align="start">
        <ul className={styles.channels}>
          {ways.map((channel) => (
            <li key={`${channel.kind}-${channel.title}`} className={styles.channel}>
              <ChannelWords label={channel.title}>
                {channel.href.startsWith('mailto:') ? (
                  <a href={channel.href} className={styles.channelValue}>
                    {channel.action}
                  </a>
                ) : (
                  linkButton(channel.action, channel.href)
                )}
              </ChannelWords>
            </li>
          ))}
        </ul>
        <Layout rowGap="gutter">
          {studio ? (
            <ChannelWords label={studio.title}>
              <Layout rowGap="block">
                {studio.body ? (
                  <address className={styles.channelAddress}>{studio.body}</address>
                ) : null}
                {linkButton(studio.action, studio.href)}
              </Layout>
            </ChannelWords>
          ) : null}
          {note ? (
            /* A note, not an address: Prose's small print in the muted ink. */
            <ContentSectionText>
              <Prose html={`<p><small>${note}</small></p>`} />
            </ContentSectionText>
          ) : null}
        </Layout>
      </Layout>
    </ContentSection>
  );
}

function Band({ section, surface }: { section: ContactSection; surface: Surface }) {
  switch (section.type) {
    case 'channels':
      return <Channels section={section} surface={surface} />;
    case 'steps':
      return (
        <OfferSheet
          id={section.id}
          heading={section.heading}
          headingId={section.headingId}
          surface={surface}
          arrangement="grid"
          across={4}
          items={section.steps}
        />
      );
    case 'links':
      /* The overhaul's Contact carries no social band: the footer lists the profiles. */
      return null;
    default:
      return <PublishedSection section={{ ...section, surface }} route={ROUTES.contact} />;
  }
}

/**
 * TIER 3 — /contact (F.8, the overhaul's "9 · Contact"): the hero's copy beside the form, the call
 * sentence and its Clutch score as the aside, the route to Careers at the copy column's foot; then the page's bands on
 * grounds that alternate from tint under the paper hero, so two tints never meet.
 */
export function PublishedContact({ page }: { page: ContactPageModel }) {
  const { hero, proof, ask, sections } = page;
  /* The first form CTA is the hero's form; any other CTA renders as its own band. */
  const enquiry = sections.find(
    (section): section is Cta => section.type === 'cta' && section.variant === 'form',
  );
  const careers = sections
    .flatMap((section) => (section.type === 'channels' ? section.channels : []))
    .find((channel) => channel.kind === 'careers');
  const email = sections
    .flatMap((section) => (section.type === 'channels' ? section.channels : []))
    .find((channel) => channel.kind === 'email' && channel.href.startsWith('mailto:'));
  const elsewhere = ask && email ? { words: ask.elsewhere, email } : undefined;
  const bands = sections.filter((section) => section !== enquiry && section.type !== 'links');
  return (
    <>
      <PublishedHero
        hero={{
          ...hero,
          /* Beside the form; its figures give way to the aside's proof, as on the board. */
          arrangement: enquiry ? 'beside' : (hero.arrangement ?? 'centred'),
          stats: enquiry ? [] : hero.stats,
        }}
        panel={enquiry ? <HeroForm section={enquiry} ask={ask} /> : undefined}
        aside={
          enquiry
            ? {
                /* The title a step down so the copy holds its half beside the form, centred once
                   the form drops under it (owner, 19 Nov 2026). */
                titleSize: 'h1',
                align: 'center-narrow',
                note: proof ? <HeroProof proof={proof} /> : undefined,
                copyFoot:
                  careers || elsewhere ? (
                    <CareersRoute careers={careers} elsewhere={elsewhere} />
                  ) : undefined,
                /* The pixel grid behind the form, fading before the band's edges (owner, 2 Dec
                   2026: canvas A2). */
                texture: 'panel',
              }
            : undefined
        }
      />
      {bands.map((section, index) => (
        <Band
          key={section.key}
          section={section}
          surface={index % 2 === 0 ? 'tint' : 'paper'}
        />
      ))}
    </>
  );
}

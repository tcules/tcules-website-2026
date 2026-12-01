import type { ReactNode } from 'react';

import { Cluster, Icon, Layout, Prose, RatingBadge } from '@/components';
import { ENDPOINTS, ROUTES } from '@/lib/routes';
import { ContentSection, ContentSectionText, CtaRow, EnquiryForm, OfferSheet } from '@/patterns';

import type {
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
function HeroForm({ section }: { section: Cta }) {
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
          reply: form.reply ?? form.caption,
          note: footnote,
        }}
      />
    </div>
  );
}

/**
 * Under the hero's call sentence: the platform score as a note (five stars, "Rated 4.8 on Clutch"),
 * then the route for job applicants on its own hairline, so it reads as another door, not as proof.
 */
function HeroAside({ proof, careers }: { proof?: ContactProof; careers?: ContactChannel }) {
  const rating = proof ? (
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
  ) : null;
  /* F.8: job applicants are led to Careers before the form, in the CMS's own words for that route
     ("Looking to work with us?" → Careers), so applications stop arriving as client enquiries. */
  const route = careers ? (
    /* On its own hairline, as the call sentence is; the words and the link centre with the copy once
       the form drops under it (the hero's `center-narrow`), and start beside the form from 1024. */
    <div className={styles.careers}>
      <Cluster colGap="text" rowGap="tight" align="center" justify={{ base: 'center', lg: 'start' }}>
        <p className={styles.careersLabel}>{careers.title}</p>
        {linkButton(careers.action, careers.href)}
      </Cluster>
    </div>
  ) : null;
  if (!rating) return route;
  if (!route) return rating;
  return (
    <Layout rowGap="stack">
      {rating}
      {route}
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
 * TIER 3 — /contact (F.8, the overhaul's "9 · Contact"): the hero's copy beside the form, its aside
 * carrying the call sentence, the Clutch score and the route to Careers; then the page's bands on
 * grounds that alternate from tint under the paper hero, so two tints never meet.
 */
export function PublishedContact({ page }: { page: ContactPageModel }) {
  const { hero, proof, sections } = page;
  /* The first form CTA is the hero's form; any other CTA renders as its own band. */
  const enquiry = sections.find(
    (section): section is Cta => section.type === 'cta' && section.variant === 'form',
  );
  const careers = sections
    .flatMap((section) => (section.type === 'channels' ? section.channels : []))
    .find((channel) => channel.kind === 'careers');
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
        panel={enquiry ? <HeroForm section={enquiry} /> : undefined}
        aside={
          enquiry
            ? {
                /* The title a step down so the copy holds its half beside the form, centred once
                   the form drops under it (owner, 19 Nov 2026). */
                titleSize: 'h1',
                align: 'center-narrow',
                note: proof ? <Prose html={`<p>${proof.note}</p>`} /> : undefined,
                children: <HeroAside proof={proof} careers={careers} />,
              }
            : undefined
        }
      />
      {bands.map((section, index) => (
        <Band key={section.key} section={section} surface={index % 2 === 0 ? 'tint' : 'paper'} />
      ))}
    </>
  );
}

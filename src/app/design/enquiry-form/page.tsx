import Link from 'next/link';
import { Fragment } from 'react';

import { Button, Cluster, Layout, Media, Section } from '@/components';
import { CtaSection, EnquiryForm, type EnquiryDress, type EnquiryUrlLabel } from '@/patterns';
import { ENQUIRY_SKETCH_TO_SHIPPED } from '@/lib/enquiry-illustrations';
import { ENDPOINTS, ROUTES } from '@/lib/routes';
import { PrivacyClose } from '@/templates';

import {
  CHOICE_DRESS,
  CLOSE_BODY,
  CLOSE_HEADING,
  DESK,
  MESSAGE_CHIPS_DRESS,
} from '../_specimen/enquiry-chips';
import { Rehearse } from '../_specimen/Rehearse';
import { specimenStyles as s } from '../_specimen/Specimen';

const CONTEXT = {
  originRoute: ROUTES.designEnquiryForm,
  placement: 'closing-cta',
  family: 'design-system',
  serviceOrAudit: 'component-specimen',
  referrer: '',
  campaign: '',
} as const;

const BODY = ['Tell us what you are trying to ship and who it is for.'] as const;

/* The application's selection steps, as /future-interfaces-lab/join authors them. */
const APPLICATION_STEPS = [
  {
    label: 'Send your application',
    detail:
      'Submit the form with your background, links to your proof-of-work and why you want to build in FIL.',
  },
  {
    label: 'We review',
    detail: 'We assess applications for merit, fit and relevance to Tcules.',
  },
  {
    label: 'Shortlisting',
    detail: 'Shortlisted applicants go on to the practical round, followed by a final review.',
  },
] as const;

/* The caller's next steps: the success view numbers what it is handed. */
const STEPS = [
  { label: 'A reply within a working day', detail: 'From the person who would lead the work.' },
  {
    label: 'A thirty-minute call',
    detail: 'What exists, and what a first fortnight would change.',
  },
] as const;

const SENT = {
  name: 'Maya Fernandes',
  email: 'maya@northwind.studio',
  what_are_you_working_on: 'A billing redesign for a B2B payments product.',
};

/* ── The island close ──────────────────────────────────────────────────────────────────────────
   The dresses as home carries them: the same copy and drawing as /design/cta-section § 1b
   (src/templates/CorpusPage/blocks.tsx, ENQUIRY_DRESS). The message's person is a placeholder from
   the studio photo catalogue until the owner names who answers enquiries. */
const DRESS = {
  card: {
    kind: 'card',
    reply: 'We reply in 1 business day',
  },
  message: {
    kind: 'message',
    from: {
      name: 'Rushali',
      role: 'Design lead · Tcules',
      portrait: '/kit/photos/studio-portrait-rushali.webp',
    },
    note: 'Tell us what you’re building. I’ll reply within a working day.',
    prompt: 'A link, a Figma file, or two lines about the problem.',
    writeTo: 'hello@tcules.com',
  },
} as const satisfies Record<'card' | 'message', EnquiryDress>;

const ISLAND_BODY = [
  'A sketch, a prototype or a product with years of history behind it. Start wherever you are.',
] as const;

type IslandCase = {
  island: 'blue' | 'ink';
  dress?: keyof typeof DRESS;
  title: string;
  note: string;
};

/* Each case is the real close, as home builds it: no scheduling link (the corpus authors none for
   the home close), the page's own words, the drawing, the frame texture. */
const ISLAND_CASES: readonly IslandCase[] = [
  {
    island: 'blue',
    title: 'Blue island · no dress, the plain set',
    note: 'EnquiryForm with no dress: email, what you are working on and the optional link, each label visually hidden with the placeholder as its cue, then the submit and the caption. It is what every other corpus close carries, on its own band. Inside the island it works, but it read as “a blank box with a few lines” (owner, 16 Oct 2026), which is why the island close takes a dress. Props: the enquiry set’s own (action, context, urlLabel, scheduleHref).',
  },
  {
    island: 'blue',
    dress: 'card',
    title: 'Blue island · dress “card” — what home carries',
    note: 'dress={{ kind: “card”, reply?, writeTo?, note? }}. A structured card with no heading of its own and no placeholders (Jatin, 26 Oct 2026): VISIBLE labels over empty filled fields with “Optional” at the end of the link’s label row, and a foot under a hairline: the send with the reply promise beside it, led by a bolt in a disc (speed, not a tick), and optionally one line under, “or write to {writeTo} · {note}”. A send’s status replaces the promise in the same live region. Use it where the form is the band’s primary object and a visitor should see what each field is for: the home close. `name: true` (owner, 18 Nov 2026) asks Name first, required, checked on send only; `emailLabel: “Work email”` takes the board’s words: the overhaul island, shown in /design/cta-section § 1e.',
  },
  {
    island: 'blue',
    dress: 'message',
    title: 'Blue island · dress “message” — the first message',
    note: 'dress={{ kind: “message”, from: { name, role, portrait }, note, prompt?, writeTo?, needs? }}. The reply to a note: a person’s portrait (a circle), name and role, their one-sentence note in a bubble, then a composer: the big field first (the bare look; the composer draws the focus), name, email and link as its keyed details (name and email required since 19 Oct 2026), and the send in its foot beside “or write to …”. Use it where a named person answers enquiries and the close should read as a conversation rather than a form. On no page yet; the person here is a placeholder.',
  },
  {
    island: 'ink',
    dress: 'card',
    title: 'Ink island · dress “card”',
    note: 'The card on the dark island: neutral-900, one step off the footer’s 950, so the close and the footer a band below do not read as one dark block. The panel is paper on either island, so the form is identical; only the copy around it takes the island’s white ink.',
  },
  {
    island: 'ink',
    dress: 'message',
    title: 'Ink island · dress “message”',
    note: 'The first message on the dark island. Blue or ink is the page’s choice (home passes island={{ surface, dress }} to its close); either dress sits on either island.',
  },
];

/* The chip form and the first message with chips (owner, 19 Oct 2026). Copy from the approved
   mock, via the specimen fixture: the chips and prompts are the caller's. */
const CHIP_CASES = [
  {
    id: 'chips-split-blue',
    island: 'blue',
    dress: 'choice',
    title: 'Chips · split panel — blue island (direction A)',
    note: 'dress={{ kind: “choice”, needs, stage?, prompt?, reply? }} in CtaSection island="blue" islandTexture="frame" islandArrangement="above" art={desk}. ONE paper panel across the island under a head row (the desk at 132 beside the heading and lede). In the panel, two halves split by a hairline: name and email side by side over “What are you working on?”, whose box stretches so the half ends level with the other; and “What do you need?” (pick any, posts needs), “Where is it today?” (optional, pick one, posts stage) and the optional website. A foot across both: the reply line, which says your picks back (“Product design and AI product UX, for a prototype. We reply within one business day.”) and is the live region a send’s status replaces, and the send at the end. Picking a service sets the message field’s example to that service’s follow-up question. Name, email and the message are required; errors only on send. On a phone: the chips, then the fields, then the send across the panel with the line under it.',
  },
  {
    id: 'chips-split-ink',
    island: 'ink',
    dress: 'choice',
    title: 'Chips · split panel — ink island',
    note: 'The same form on the dark island. The panel is paper on either island, so the form is identical; the head row takes the island’s white ink.',
  },
  {
    id: 'first-message-chips-blue',
    island: 'blue',
    dress: 'message',
    title: 'First message with chips — blue island (direction C)',
    note: 'dress={{ kind: “message”, from, note, prompt?, writeTo?, needs }} in the close as it stands (beside: the desk, heading and lede in 5, the panel in 7). Rushali’s note asks; the six services answer as chips under the bubble (set in to the bubble from 768, flush on a phone; pick any, posts needs; the bubble describes the group). Then the composer: the message, then Name · Email · Link (name and email required), and the send beside “or write to”. Picking a service sets the message’s example.',
  },
] as const;

function Enquiry({
  outcome = 'success',
  audit = false,
  contact = false,
  compact = false,
  lined = false,
  corpus = false,
  urlLabel,
}: {
  outcome?: 'success' | 'error' | 'pending';
  audit?: boolean;
  contact?: boolean;
  compact?: boolean;
  lined?: boolean;
  corpus?: boolean;
  urlLabel?: EnquiryUrlLabel;
}) {
  const action = `${ENDPOINTS.enquiryDesign}?outcome=${outcome}`;

  if (compact) return <EnquiryForm variant="compact" action={action} context={CONTEXT} />;

  /* The corpus enquiry (page-mapping G2): the corpus's own URL label, no scheduling link (none is
     authored and no destination exists), and the page's own success words. */
  if (corpus)
    return (
      <EnquiryForm
        action={action}
        context={CONTEXT}
        urlLabel="Product or company URL"
        success={{
          heading: 'Your enquiry has reached us.',
          body: "We'll reply within one business day.",
        }}
      />
    );

  if (contact)
    return <EnquiryForm variant="contact" action={action} scheduleHref={ROUTES.contact} />;

  return audit ? (
    <EnquiryForm
      variant="audit"
      action={action}
      context={CONTEXT}
      scheduleHref={ROUTES.contact}
    />
  ) : (
    <EnquiryForm
      action={action}
      context={CONTEXT}
      urlLabel={urlLabel}
      scheduleHref={ROUTES.contact}
      fields={lined ? 'line' : undefined}
    />
  );
}

/**
 * Asks lead to the page's form (docs/specs/EnquiryForms.md § 2): pressing one scrolls to the form and
 * puts focus on it without opening a phone keyboard. The button pressed travels with the submission
 * as `cta_id`; there is no intent to choose (decisions/2026-11-27-enquiries-carry-no-intent).
 */
function AskSpecimen() {
  return (
    <>
      <Section id="enquiry-asks">
        <Layout rowGap="block">
          <h2>Asks lead to the form</h2>
          <p>
            Press an ask: the page scrolls to the form below and puts focus on it. The button
            pressed is sent with the enquiry as <code>cta_id</code>. The privacy close after it
            is the legal pages&rsquo; form.
          </p>
          <Cluster colGap="block" rowGap="text" align="center">
            <Button as="a" href="#enquiry">
              Start with a pilot
            </Button>
            <Button as="a" href="#enquiry" emphasis="ghost" tone="neutral">
              Discuss a UX audit
            </Button>
          </Cluster>
        </Layout>
      </Section>
      <CtaSection
        id="enquiry"
        heading="Tell us what you’re building"
        body={['Where the asks above lead.']}
        island="blue"
        islandArrangement="beside"
        islandTexture="frame"
        form={
          <EnquiryForm
            variant="enquiry"
            action={ENDPOINTS.enquiry}
            fieldScale="md"
            submit="inline"
            dress={{ kind: 'card', reply: 'We reply in 1 business day' }}
            context={{
              originRoute: ROUTES.designEnquiryForm,
              placement: 'ask-specimen',
              family: 'design',
              serviceOrAudit: '',
              referrer: '',
              campaign: '',
            }}
          />
        }
      />
      <PrivacyClose
        route={ROUTES.designEnquiryForm}
        close={{
          heading: 'Questions about your data?',
          lead: 'Ask what personal data Tcules holds about you, or ask us to correct or delete it. We reply by email.',
          island: 'ink',
          submitLabel: 'Send',
          success: {
            heading: 'Request received',
            body: 'We’ll reply to the email you gave us.',
          },
        }}
      />
    </>
  );
}

export default function EnquiryFormSpecimenPage() {
  return (
    <>
      <Section>
        <Layout rowGap="block">
          <h1>EnquiryForm</h1>
          <p>
            Shared field sets for enquiries, audits, contact, and the compact three-field ask.
            The plain sets have no visible labels: each placeholder is its field&rsquo;s cue and
            the label stays, visually hidden. The enquiry set also takes a <code>dress</code>{' '}
            (owner, 16 Oct 2026, the home close): <code>card</code>, with its own title and
            visible labels, and <code>message</code>, the &ldquo;first message&rdquo;: a
            person&rsquo;s note, then a composer. A dress changes the presentation only; the
            fields, names, statuses and success view are the same form&rsquo;s. Errors land only
            on send: the submit sweep flags every failing field, says how many need a look and
            moves focus to the first. Leaving a field never judges it, and editing a flagged
            field only clears its error. The renderings here sit inside CtaSection; the
            kit&rsquo;s form family shows the form beside a photograph, under a centred and a
            beside head, and in the offer.
          </p>
          <Cluster colGap="block" rowGap="tight">
            <Link href={ROUTES.designKitForm}>The form family in the UI kit</Link>
            <Link href={ROUTES.designCtaSection}>CtaSection, the island close (§ 1b)</Link>
            <Link href={ROUTES.designIsland}>Island, the primitive the close floats on</Link>
          </Cluster>
        </Layout>
      </Section>

      <AskSpecimen />

      {/* The island close (owner, 16 Oct 2026): the form's variations inside the real close. */}
      <Section>
        <Layout rowGap="block">
          <h2>The island close</h2>
          <p>
            Home&rsquo;s enquiry close is CtaSection on a blue or ink island:{' '}
            <code>island=&quot;blue&quot; | &quot;ink&quot;</code>,{' '}
            <code>islandTexture=&quot;frame&quot;</code> (TextureFrame around the form) and{' '}
            <code>art</code>, the designer&rsquo;s desk drawing above the heading. The band is
            paper; the drawing, heading and lede are one group centred against the form, and the
            form sits on a paper panel inside the island. Home carries the card on blue. Send
            any of them empty to see send-only validation.
          </p>
          <p>
            Two more on 19 Oct 2026, from the approved chip mock: the <strong>chip form</strong>{' '}
            (<code>dress kind=&quot;choice&quot;</code>, “split panel”) in the close&rsquo;s{' '}
            <code>islandArrangement=&quot;above&quot;</code>, and the{' '}
            <strong>first message with chips</strong> (the message dress with <code>needs</code>
            ) in the close as it stands. Neither is on a page yet; home keeps the card.
          </p>
        </Layout>
      </Section>

      {/* ── The chip form (owner, 19 Oct 2026) ── */}
      {CHIP_CASES.map((item) => (
        <Fragment key={item.id}>
          <Section id={item.id}>
            <Layout rowGap="tight" className={s.spec}>
              <p className={s.specTitle}>{item.title}</p>
              <p className={s.specNote}>{item.note}</p>
            </Layout>
          </Section>
          {item.dress === 'choice' ? (
            <CtaSection
              island={item.island}
              islandTexture="frame"
              islandArrangement="above"
              art={<Media image={DESK} sizes="132px" />}
              heading={CLOSE_HEADING}
              body={CLOSE_BODY}
              form={
                <EnquiryForm
                  action={`${ENDPOINTS.enquiryDesign}?outcome=success`}
                  context={CONTEXT}
                  dress={CHOICE_DRESS}
                />
              }
            />
          ) : (
            <CtaSection
              island={item.island}
              islandTexture="frame"
              art={<Media image={DESK} sizes="240px" />}
              heading={CLOSE_HEADING}
              body={CLOSE_BODY}
              form={
                <EnquiryForm
                  action={`${ENDPOINTS.enquiryDesign}?outcome=success`}
                  context={CONTEXT}
                  dress={MESSAGE_CHIPS_DRESS}
                />
              }
            />
          )}
        </Fragment>
      ))}
      <Section id="chips-split-invalid">
        <Layout rowGap="tight" className={s.spec}>
          <p className={s.specTitle}>Chips · split panel · sent empty</p>
          <p className={s.specNote}>
            The same form, sent with nothing filled (rehearsed on load): name, email and the
            message each get their message under the field, the reply line becomes the count of
            answers that need a look, in the error ink, and focus moves to Name. The chips are
            optional and never block a send. Editing a flagged field only clears its message.
          </p>
        </Layout>
      </Section>
      <CtaSection
        island="blue"
        islandTexture="frame"
        islandArrangement="above"
        art={<Media image={DESK} sizes="132px" />}
        heading={CLOSE_HEADING}
        body={CLOSE_BODY}
        form={
          <Rehearse submit>
            <EnquiryForm
              action={`${ENDPOINTS.enquiryDesign}?outcome=success`}
              context={CONTEXT}
              dress={CHOICE_DRESS}
            />
          </Rehearse>
        }
      />
      {ISLAND_CASES.map((item) => (
        <Fragment key={`${item.island}-${item.dress ?? 'plain'}`}>
          <Section>
            <Layout rowGap="tight" className={s.spec}>
              <p className={s.specTitle}>{item.title}</p>
              <p className={s.specNote}>{item.note}</p>
            </Layout>
          </Section>
          <CtaSection
            island={item.island}
            islandTexture="frame"
            art={<Media image={DESK} sizes="240px" />}
            heading="Tell us what you're building"
            body={ISLAND_BODY}
            form={
              <EnquiryForm
                action={`${ENDPOINTS.enquiryDesign}?outcome=success`}
                context={CONTEXT}
                dress={item.dress ? DRESS[item.dress] : undefined}
              />
            }
          />
        </Fragment>
      ))}

      {/* The application wording (4 Nov 2026, /future-interfaces-lab/join, owner to confirm). */}
      <Section>
        <Layout rowGap="tight" className={s.spec}>
          <p className={s.specTitle}>Blue island · dress “card” · application wording</p>
          <p className={s.specNote}>
            The same card, worded for an application: urlLabel “Links to your proof-of-work”,
            workLabel “Your background and why you want to build in FIL” (both the copy’s words,
            typed unions), the band’s own ask as the submit, “or write to” the programme’s
            address and no reply promise (none is authored). In the halves close with no
            drawing, the selection steps as the island’s numbered points; the success view
            repeats them as next steps. Send it to see.
          </p>
        </Layout>
      </Section>
      <CtaSection
        island="blue"
        islandArrangement="halves"
        islandTexture="flow"
        heading="Apply to the Future Interfaces Lab (FIL): how selection works"
        body={['Applications for the next cohort are now open.']}
        points={APPLICATION_STEPS}
        footnote="FIL is a selective fellowship, run separately from Tcules job openings."
        footnoteIcon="info-circle"
        form={
          <EnquiryForm
            action={`${ENDPOINTS.enquiryDesign}?outcome=success`}
            context={{ ...CONTEXT, placement: 'application', family: 'future-interfaces-lab' }}
            urlLabel="Links to your proof-of-work"
            workLabel="Your background and why you want to build in FIL"
            submitLabel="Apply to the Lab"
            nextSteps={APPLICATION_STEPS}
            dress={{ kind: 'card', writeTo: 'fil@tcules.com' }}
            fieldScale="md"
          />
        }
      />

      {/* The role application (4 Nov 2026, /careers, owner to confirm). */}
      <Section>
        <Layout rowGap="tight" className={s.spec}>
          <p className={s.specTitle}>Blue island · dress “card” · role application</p>
          <p className={s.specNote}>
            The card asking only what the copy asks for (“the role you want and a link to work
            that shows your reasoning”): a pick-one chip group first (dress `role`, posts
            `role`: the open roles, then “No matching role”), Email, and urlLabel “Link to the
            work”, required (`urlRequired`: the copy asks for the link, so it carries no
            “Optional” and a send checks it); workLabel `null` drops the free-text question. No
            “or write to” (the band’s own sentence gives the address, live), no reply promise
            (none is authored). The submit “Send application” is interface wording. With no
            steps the island keeps its drawing over the words; the linkless “No matching role?”
            line is the footnote under the island (close-footnote-under-island). A link on the
            page carrying `data-enquiry-role` picks its chip when followed (/design/offer-sheet
            8c writes them).
          </p>
        </Layout>
      </Section>
      <CtaSection
        island="blue"
        islandArrangement="halves"
        islandTexture="flow"
        art={<Media image={ENQUIRY_SKETCH_TO_SHIPPED} sizes="300px" />}
        heading="Apply for a role"
        body={[
          <>
            Email <a href="mailto:hello@tcules.com">hello@tcules.com</a> with the role you want
            and a link to work that shows your reasoning.
          </>,
        ]}
        footnote="No matching role? If your work feels unusually relevant, write anyway. We will keep your work in mind and know where to find you when the right role opens."
        footnoteIcon="info-circle"
        form={
          <EnquiryForm
            action={`${ENDPOINTS.enquiryDesign}?outcome=success`}
            context={{ ...CONTEXT, placement: 'application', family: 'careers' }}
            urlLabel="Link to the work"
            urlRequired
            workLabel={null}
            submitLabel="Send application"
            dress={{
              kind: 'card',
              role: {
                question: 'The role you want',
                options: [
                  { value: 'ux-ui-designer-generalist', label: 'UX/UI Designer (Generalist)' },
                  { value: 'lead-designer-ai-products', label: 'Lead Designer (AI Products)' },
                  { value: 'ai-systems-architect', label: 'AI Systems Architect' },
                  { value: 'visual-designer', label: 'Visual Designer' },
                  { value: 'no-matching-role', label: 'No matching role' },
                ],
              },
            }}
            fieldScale="md"
          />
        }
      />

      {/* The contact form on the page's ground (owner, 19 Nov 2026, /contact: "the form is just the
          form; not in the island"). */}
      <Section>
        <Layout rowGap="block">
          <Layout rowGap="tight" className={s.spec}>
            <p className={s.specTitle}>Paper ground · dress “card” · no island</p>
            <p className={s.specNote}>
              /contact’s hero form (Jatin’s “9 · Contact” board, without its start chips:
              enquiries carry no intent, 27 Nov 2026): the question before the address (`order:
              &apos;work-first&apos;`), the optional link, and the foot: the send with its
              promise, the NDA note under it. No panel and no heading of its own; it sits on the
              band’s ground.
            </p>
          </Layout>
          <EnquiryForm
            action={`${ENDPOINTS.enquiryDesign}?outcome=success`}
            context={{ ...CONTEXT, placement: 'contact-hero' }}
            label="Tell us about your project"
            workLabel="What are you working on?"
            submitLabel="Book a free product review"
            caption={null}
            dress={{
              kind: 'card',
              order: 'work-first',
              emailLabel: 'Work email',
              reply: 'We reply within one business day to set a time.',
              note: "Need an NDA first? Say so and we'll set one up.",
            }}
            fieldScale="md"
          />
        </Layout>
      </Section>

      <CtaSection
        eyebrow="Variant · enquiry"
        heading="Send an enquiry"
        body={['Six hidden context fields and the standard enquiry labels.']}
        form={<Enquiry />}
      />
      <CtaSection
        eyebrow="Variant · audit"
        heading="Request a free audit"
        body={['Seven hidden context fields and the fixed audit URL wording.']}
        form={<Enquiry audit />}
        surface="tint"
      />
      <CtaSection
        eyebrow="Variant · contact"
        heading="Start a conversation"
        body={['Five visible contact fields mapped directly to the client-contact mutation.']}
        form={<Enquiry contact />}
      />
      <CtaSection
        eyebrow="Variant · compact"
        heading="Three lines are enough"
        body={[
          'Name and email as a pair where the track holds two, the one question, and the submit with "We reply within a business day." beside it.',
        ]}
        form={<Enquiry compact />}
      />
      <CtaSection
        eyebrow="Variant · enquiry, from the corpus"
        heading="Send an enquiry without a scheduling link"
        body={[
          'The corpus pages’ form: the URL field’s own label, no “See available times” (none is authored and no scheduling destination exists), and the page’s own success words. Submit it for the success view.',
        ]}
        form={<Enquiry corpus />}
        surface="tint"
      />
      <CtaSection
        eyebrow={`Fields · line`}
        heading="The line field, kept as an option"
        body={[
          'fields="line" sets Input\'s unboxed underline field, 44 tall with the value on its rule, instead of the default box. Every variant takes it; no placement on the site uses it today.',
        ]}
        form={<Enquiry lined />}
      />
      <Section>
        <Layout rowGap="tight">
          <h2>Submitted context contract</h2>
          <p>
            Enquiry posts <code>origin_route</code>, <code>placement</code>, <code>family</code>
            , <code>service_or_audit</code>, <code>referrer</code>, and <code>campaign</code>.
            Every form adds <code>form_type</code>, and <code>cta_id</code> when an ask led to
            it; compact posts the enquiry context with <code>name</code> in place of{' '}
            <code>url</code>. Empty referrer and campaign values remain present rather than
            being dropped.
          </p>
        </Layout>
      </Section>

      <CtaSection
        heading="Reach each state through the real controls"
        body={[
          'Send with a field empty or malformed for Invalid (leaving a field never shows an error). Submit the three forms below for pending Success, Error, and delayed Submitting. Point at a field, hold the submit, and Tab through the form for the native hover, pressed, and focus states.',
        ]}
        form={<Enquiry outcome="pending" />}
      />
      <CtaSection
        eyebrow="State · invalid on send"
        heading="Send with an answer missing"
        body={[
          'Nothing posts. Each empty or malformed field gets its message, the line beside the submit says how many need a look, and focus moves to the first.',
        ]}
        form={
          <Rehearse submit fill={{ email: 'maya@' }}>
            <EnquiryForm
              variant="compact"
              action={`${ENDPOINTS.enquiryDesign}?outcome=success`}
              context={CONTEXT}
            />
          </Rehearse>
        }
      />
      <CtaSection
        eyebrow="State · error"
        heading="Typed answers survive a failed request"
        body={['This endpoint returns 500; the controls re-enable and keep their values.']}
        form={<Enquiry outcome="error" urlLabel="Link to the work" />}
        surface="tint"
      />
      {/* Jatin's enquiry spec (docs/research/enquiry-spec-2026-12-19.md): the receipt per intent. */}
      {(
        [
          ['review', undefined, 'Review: the no-calendar line', 'tint'],
          ['capacity', undefined, 'Capacity: when should someone start', 'paper'],
          ['capacity', 'saved', 'Capacity: answered, a pen to change it', 'tint'],
          ['quote', undefined, 'Quote: a link to the brief', 'paper'],
          ['quote', 'saved', 'Quote: the link saved, a pen and a bin', 'tint'],
          ['unsure', undefined, 'Not sure yet: no step', 'paper'],
          ['capacity', 'nda', 'NDA requested: no step, nothing asked', 'tint'],
          ['quote', 'neutral', 'The message mentions an NDA: the neutral receipt', 'paper'],
        ] as const
      ).map(([intent, kind, heading, surface]) => (
        <CtaSection
          key={`${intent}-${kind ?? 'plain'}`}
          eyebrow={`Receipt · ${intent}${kind ? ` · ${kind}` : ''}`}
          heading={heading}
          body={[
            'The receipt takes the form’s place after a send. Its one optional step saves on its own and never holds the enquiry up. Here nothing is posted.',
          ]}
          form={
            <EnquiryForm
              action={ENDPOINTS.enquiryDesign}
              context={CONTEXT}
              intent={intent}
              dress={{ kind: 'card', name: true, emailLabel: 'Work email' }}
              fieldScale="md"
              submit="inline"
              showSent={kind ?? true}
            />
          }
          surface={surface}
        />
      ))}
      {/* The form per intent, as the overlay draws it: the intent's message label and hint, the
          website optional, the NDA checkbox, and the send in the intent's words. */}
      {(['review', 'capacity', 'quote'] as const).map((intent, i) => (
        <CtaSection
          key={`form-${intent}`}
          eyebrow={`Form · ${intent}`}
          heading={`The ${intent} enquiry`}
          body={['Pick “Need an NDA first?”: the message may stay empty and the send asks for the NDA.']}
          form={
            <EnquiryForm
              action={`${ENDPOINTS.enquiryDesign}?outcome=success`}
              context={CONTEXT}
              intent={intent}
              dress={{ kind: 'card', name: true, emailLabel: 'Work email' }}
              fieldScale="md"
              submit="inline"
            />
          }
          surface={i === 1 ? 'tint' : 'paper'}
        />
      ))}
      {/* The overlay: each button's link names its intent, so EnquiryLinks opens the popup (from
          768) or the sheet (below) with that intent's words. */}
      <Section surface="tint">
        <Layout rowGap="block">
          <h2>The overlay, per intent</h2>
          <Cluster colGap="block" rowGap="text">
            <Button as={Link} href={`${ROUTES.contact}?intent=review`} emphasis="solid" tone="primary">
              Book a free product review
            </Button>
            <Button as={Link} href={`${ROUTES.contact}?intent=capacity`} emphasis="outline" tone="primary">
              Add design capacity
            </Button>
            <Button as={Link} href={`${ROUTES.contact}?intent=quote`} emphasis="outline" tone="primary">
              Ask for a quote
            </Button>
          </Cluster>
        </Layout>
      </Section>
      <CtaSection
        eyebrow="State · success"
        heading="The completed form becomes a next step"
        body={['This endpoint succeeds; focus moves to the replacement status region.']}
        form={<Enquiry outcome="success" urlLabel="Where can we see it?" />}
      />

      {/* Home round 3: the form as the band's primary object — lg fields, the submit across the
          panel, and the caller's own resting line ("After sending: …" in the corpus). */}
      <CtaSection
        eyebrow="Primary · lg fields · caller's caption"
        heading="Tell us what you're building"
        body={['A sketch, a prototype or a product with years of history behind it.']}
        form={
          <EnquiryForm
            variant="enquiry"
            urlLabel="Product or company URL"
            fieldScale="lg"
            submit="full"
            caption="We'll reply within one business day."
            action={`${ENDPOINTS.enquiryDesign}?outcome=success`}
            context={CONTEXT}
          />
        }
      />
      {(['paper', 'tint', 'ink', 'blue'] as const).map((surface) => (
        <CtaSection
          key={surface}
          eyebrow={`Surface · ${surface}`}
          heading="Start with the work as it is"
          body={BODY}
          form={<Enquiry />}
          surface={surface}
        />
      ))}
      {/* The compact set on every surface too, lined and with the full-width submit, so the line
          field's inks and the caption under a full submit are seen on every ground. */}
      {(['paper', 'tint', 'ink', 'blue'] as const).map((surface) => (
        <CtaSection
          key={`compact-${surface}`}
          eyebrow={`Compact · ${surface}`}
          heading="Three lines, on this ground"
          body={BODY}
          form={
            <EnquiryForm
              variant="compact"
              fields="line"
              submit="full"
              action={`${ENDPOINTS.enquiryDesign}?outcome=success`}
              context={CONTEXT}
            />
          }
          surface={surface}
        />
      ))}
      {/* The success view on every surface: the check, the thanks, and the caller's numbered
          steps (.stepMarker in the accent, .stepDetail in the hint ink). */}
      {(['paper', 'tint', 'ink', 'blue'] as const).map((surface) => (
        <CtaSection
          key={`sent-${surface}`}
          eyebrow={`Sent · ${surface}`}
          heading="The thanks, on this ground"
          body={BODY}
          form={
            <Rehearse submit fill={SENT}>
              <EnquiryForm
                variant="compact"
                action={`${ENDPOINTS.enquiryDesign}?outcome=success`}
                context={CONTEXT}
                nextSteps={STEPS}
              />
            </Rehearse>
          }
          surface={surface}
        />
      ))}

      {/* The outline frame (owner, 19 Nov 2026, /contact: "form needs a bounding box, just not an
          island"). Four surfaces, the contact hero's card dress. */}
      <Section>
        <Layout rowGap="block">
          <h2>The outline frame</h2>
          <p>
            <code>frame=&quot;outline&quot;</code>: the form&rsquo;s own hairline box on its
            band&rsquo;s ground, with no fill, no shadow and no surface of its own, at the 16
            corner, a <code>block</code> (24) inside it on every side, 16 at the sides on a
            phone (the island form&rsquo;s phone sides). With <code>head</code>, the form opens
            on its own title (an h2 at h4 scale, which names the form) and a body line under it,
            a <code>block</code> over the fields. In the box the reply promise sits beside the
            send wherever the row leaves it 12rem, wrapping to two lines; narrower, the send
            spans the box (below 768) or the promise takes the line under it, and the NDA note
            is always the last line. Not an Island: an island is a step in ground with no edge,
            this is an edge with no step in ground. The /contact hero carries it beside the copy
            (Jatin&rsquo;s &ldquo;9 · Contact&rdquo; board frames that form the same way). Send
            it empty: the errors and the success view stay inside the box.
          </p>
        </Layout>
      </Section>
      {(['paper', 'tint', 'ink', 'blue'] as const).map((surface) => (
        <Section key={`outline-${surface}`} surface={surface}>
          <Layout columns={{ lg: [5, 7] }} colGap="section" rowGap="stack">
            <Layout rowGap="tight" className={s.spec}>
              <p className={s.specTitle}>{`${surface} · frame “outline” · dress “card”`}</p>
              <p className={s.specNote}>
                The contact hero&rsquo;s form: its head, then which engagement to explore (
                <code>intent</code>, four chips opening on &ldquo;Not sure yet&rdquo;; the send
                takes the picked one&rsquo;s words), the name, the address, the question and the optional link, then the send with the
                reply promise beside it and the NDA note on its own hairline.
                {surface === 'paper' ? (
                  <>
                    {' '}
                    This one sets <code>asksPhone</code>: no live form asks for a phone (Jatin, 3 Dec
                    2026), and the field waits here, country code, formatting and all, for the day
                    one does.
                  </>
                ) : null}
              </p>
            </Layout>
            <EnquiryForm
              action={`${ENDPOINTS.enquiryDesign}?outcome=success`}
              context={CONTEXT}
              asksPhone={surface === 'paper'}
              frame="outline"
              head={{
                title: 'Tell us about your project',
                body: 'Anything from an idea to a product with years behind it.',
              }}
              caption={null}
              submitLabel="Book a free product review"
              workLabel="What are you working on?"
              dress={{
                kind: 'card',
                name: true,
                emailLabel: 'Work email',
                intent: {
                  question: 'What would you like to explore?',
                  initial: 'unsure',
                  options: [
                    {
                      value: 'review',
                      label: 'A free product review',
                      submit: 'Book a free product review',
                    },
                    {
                      value: 'capacity',
                      label: 'Design capacity',
                      submit: 'Add design capacity',
                    },
                    { value: 'quote', label: 'A fixed-price quote', submit: 'Ask for a quote' },
                    { value: 'unsure', label: 'Not sure yet', submit: 'Send' },
                  ],
                },
                reply: 'We reply within one business day to set a time.',
                note: 'Need an NDA first? Say so and we’ll set one up.',
              }}
            />
          </Layout>
        </Section>
      ))}

      <Section surface="ink">
        <Layout rowGap="block">
          <h2>Nested surface boundary</h2>
          <p>The blue form below must resolve its own tokens, not inherit this ink band.</p>
        </Layout>
      </Section>
      <CtaSection
        heading="A blue close between ink bands"
        body={BODY}
        form={<Enquiry />}
        surface="blue"
      />
      <Section surface="ink">
        <p>Ink resumes after the blue form.</p>
      </Section>

      <Section>
        <Layout rowGap="stack">
          <h2>Edge cases</h2>
          <p>
            The next audit uses the longest fixed label. Scheduling sits in the form&rsquo;s own
            action row, beside the submit. The final rendering is deliberately constrained by an
            illegal 256px parent to expose the documented floor.
          </p>
        </Layout>
      </Section>
      <CtaSection
        eyebrow="Edge · longest label"
        heading="The audit wording at the narrow end"
        body={BODY}
        form={
          <EnquiryForm
            variant="audit"
            action={`${ENDPOINTS.enquiryDesign}?outcome=success`}
            context={CONTEXT}
            scheduleHref={ROUTES.contact}
          />
        }
      />
      <div
        className={s.trackSm}
        data-fold-exempt="stress specimen: an illegal 256px parent squeezes the band to expose the form's floor"
      >
        <CtaSection
          eyebrow="Edge · illegal parent"
          heading="A 256px parent that does not size the band"
          body={BODY}
          form={<Enquiry />}
          surface="tint"
        />
      </div>
      <Cluster colGap="tight" rowGap="tight">
        <CtaSection
          eyebrow="Edge · wrapping parent"
          heading="A Cluster does not promise a form track"
          body={BODY}
          form={<Enquiry />}
          surface="blue"
        />
      </Cluster>

      <Section>
        <p>
          The adjacent pair is deliberately erroneous: a production route must render one
          enquiry form. It proves that separate <code>useId</code> namespaces do not collide
          even when the route rule is broken.
        </p>
      </Section>
      <CtaSection heading="The first adjacent form" body={BODY} form={<Enquiry />} />
      <CtaSection
        heading="The second adjacent form"
        body={BODY}
        form={<Enquiry urlLabel="Link to the work" />}
        surface="tint"
      />

      <Section>
        <Button as={Link} href={ROUTES.design} emphasis="link" tone="neutral">
          Back to the proving ground
        </Button>
      </Section>
    </>
  );
}

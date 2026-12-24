'use client';

import type { FocusEvent, FormEvent, ReactNode } from 'react';
import { useEffect, useId, useRef, useState, useSyncExternalStore } from 'react';
import { flushSync } from 'react-dom';

import {
  Button,
  Checkbox,
  Chip,
  Cluster,
  Icon,
  Input,
  Layout,
  TurnstileWidget,
  type TurnstileWidgetHandle,
} from '@/components';
import {
  conversionFor,
  type FormType,
  type Intent,
  intentOf,
  isIntent,
  pressedCtaRecently,
  recentCtaId,
  type Surface,
  track,
  withIntent,
} from '@/lib/analytics';
import { submitProtectedForm } from '@/lib/client-contact-submit';
import { mentionsConfidentiality } from '@/lib/confidential';
import { INTENT_PARAM } from '@/lib/enquiry-intent';
import { cx } from '@/lib/cx';
import { suggestEmail } from '@/lib/email-suggest';
import { FORMS_MOCKED, mockSubmit } from '@/lib/form-mock';
import { loadPhoneKit, type PhoneKit } from '@/lib/phone';
import { guessRegion } from '@/lib/phone-region';
import {
  clearDraft,
  type Draft,
  firstOnPage,
  markSent,
  readDraft,
  requestKeyFor,
  retireRequestKey,
  setReceipt,
  subscribeDraft,
  useReceipt,
  writeDraft,
} from '@/lib/form-store';
import { PRESS_EVENT, type PressEventDetail, readEntry } from '@/lib/enquiry-entry';
import { ENQUIRY_ROLE_ATTRIBUTE } from '@/lib/enquiry-pick';
import { ENDPOINTS, ROUTES } from '@/lib/routes';

import styles from './EnquiryForm.module.css';
import { OverlayAside, OverlaySplit } from './EnquiryOverlay';
import { registerPageForm } from './page-form';
import { captureFlight, type Flight } from './ReplyDrawing';
import { type SalesCopy, useSalesCopy } from './sales-copy';
import { SalesReceipt } from './SalesReceipt';

/* The plain noun first; the two longer labels stay for the placements whose page asks a different
   question of the link. See § Field labels on FieldGroup. */
export type EnquiryUrlLabel =
  | 'Website'
  | 'Link to the work'
  | 'Where can we see it?'
  | 'Product or company URL'
  /* The overhaul enquiry island (Jatin's boards, 18 Nov 2026). */
  | 'Product website'
  /* The application wording (4 Nov 2026, /future-interfaces-lab/join): the copy's own words for
     what an applicant links. */
  | 'Links to your proof-of-work';

/**
 * The free-text question's label. The enquiry asks what someone is working on; the application
 * wording (4 Nov 2026, /future-interfaces-lab/join, owner to confirm) asks for the two things the
 * copy says an application carries, "your background … and why you want to build in FIL". A typed
 * union, as the link's label is, so a page cannot pass free words.
 */
export type EnquiryWorkLabel =
  | 'What are you working on?'
  | 'Your background and why you want to build in FIL'
  /* The privacy request form on the legal pages (docs/specs/EnquiryForms.md § 3). */
  | 'What do you need help with?';

export type AuditUrlLabel = 'Site to audit';

export type EnquiryContextBase = {
  originRoute: string;
  placement: string;
  family: string;
  serviceOrAudit: string;
  referrer: string;
  campaign: string;
};

/** How long a phone's keyboard takes to rise after a field takes focus, before the field is brought
    fully into view in the room left above it. */
const KEYBOARD_SETTLE = 300;

type SharedProps = {
  action: string;
  /**
   * What the form is for (docs/specs/EnquiryForms.md § 3): `sales` by default, `careers` for an
   * application, `privacy` for a privacy request. It names the analytics events' `form_type` and
   * decides the conversion: only a sales submission is a lead.
   */
  formType?: FormType;
  /**
   * The engagement a sales form is for (Jatin's enquiry spec, 19 Dec 2026, § 1): `review` (default),
   * `capacity`, `quote` or `unsure`. The page's own form is always the review, whatever button was
   * pressed; the phone's sheet and the laptop's popup draw the intent the button's link names.
   * It picks the form's words from the CMS's enquiry copy (SalesCopyProvider), keeps its own draft
   * and its own receipt, and travels with the send. Contact asks instead (the card's `intent` group).
   */
  intent?: Intent;
  /** Where the form is drawn, for its analytics: the page (default), the sheet or the popup. */
  surface?: Surface;
  /**
   * Asks for a phone number: optional on a sales form, required on an application, never on the
   * privacy request. Off by default: Jatin ruled no phone on the forms (3 Dec 2026;
   * decisions/2026-12-03-forms-ask-no-phone). The field and its country-aware entry
   * (decisions/2026-12-02-phone-field-reads-like-the-country) stay built behind this switch, shown on
   * /design/enquiry-form, so turning it back on is one prop. The contact set carries its own.
   */
  asksPhone?: boolean;
  /**
   * Opens on the sent view, as if this form had just been sent: the specimen's state. A sales form
   * shows its intent's receipt, or with `'nda'` / `'neutral'` the NDA or the neutral receipt
   * (enquiry spec § 3), or with `'saved'` its optional step already answered. Nothing is posted from
   * it; a receipt's optional step plays without saving.
   */
  showSent?: boolean | 'nda' | 'neutral' | 'saved';
  /**
   * Drawn inside the overlay (BottomSheet: a phone's sheet, a popup from 768). It then brings its
   * intent's heading, and from 1024 stands beside it in two halves (EnquiryOverlay); its send stays at
   * the overlay's foot while the fields scroll. An overlay's form never registers as the page's form.
   */
  inSheet?: boolean;
  /** "Done" on the sent view and the already-sent card: closes what holds the form (the sheet). */
  onDone?: () => void;
  /** Told when a send starts and when it ends, so a sheet can hold itself open while it goes. */
  onSendingChange?: (sending: boolean) => void;
  onSubmitted?: () => void;
  /**
   * How wide the form sets (cmp-form fix round, 6 Oct 2026). ONE policy for every variant: the form
   * fills the track it is placed in, down to its own floor, so four variants side by side share a
   * right edge, and a form stacked under a full-width photograph meets the photograph's edge.
   *
   * `measure` caps it at --enq-form-measure (667) for the one placement that has no track of its
   * own to fill: a standalone form under a CENTRED head, where ContentSection gives every body row
   * the whole 1240 column and the cap is what centres.
   */
  width?: 'track' | 'measure';
  /**
   * The field treatment. `box` (default, every variant; owner, 7 Oct 2026) is Input's filled
   * control, which separates each field more clearly than a rule. `line` is the unboxed
   * underline field — references.md's Meridian and Executra move.
   */
  fields?: 'line' | 'box';
  /**
   * How the submit sets. `inline` (default) is the button at its own width, the caption (compact)
   * or the scheduling link (full) beside it. `full` sets the button across the form's whole track
   * with the line under it — the reference move (Executra) for a form that ends a column, and the
   * variation that stops every compact form on a page being the same rectangle.
   */
  submit?: 'inline' | 'full';
  /**
   * The submit's words as the page's copy authors them ("Request a call", 3 Nov 2026). Absent, the
   * variant's own label. The caller's copy wins: the form never rewrites an authored ask.
   */
  submitLabel?: string;
  /**
   * The form's accessible name, where the caller's form is not what its variant is called (an
   * application on the enquiry card: "Apply to the Lab"). Absent, the variant's own name ("Send an
   * enquiry", "Request a free audit", "Contact Tcules"), so a screen reader never hears an enquiry
   * where the page asks for an application.
   */
  label?: string;
  /**
   * The form's own head, set INSIDE its bounds above the first field (owner, 19 Nov 2026, /contact,
   * after Jatin's "9 · Contact" board: "Tell us about your project" over "Anything from an idea to a
   * product with years behind it."), for a form that stands beside the page's copy rather than under
   * a band heading that already asks. The title is an h2 at h4 scale (a form's card, not a band:
   * h4–h6 are the sans, 19 Oct 2026) and it NAMES the form (`aria-labelledby`), replacing `label`;
   * the line under it is body in the caption ink, a `tight` under the title, and the head sits a
   * `block` over the fields, the head-to-body step. The CALLER's copy. Absent, no head, as before.
   * The success view drops it: the thanks takes the box.
   */
  head?: { title: string; body?: string };
  /**
   * What happens after a send, shown in the success view as numbered steps. The CALLER's copy,
   * never the pattern's: on a close it is the same list the band's points promise (pass
   * CtaSection's `points` straight through), so the success view keeps the band's promise and
   * cannot drift from it. Absent, the success view is the thanks and one line. Structurally
   * CtaSection's CtaPoint — a pattern does not import a pattern, so the shape is restated, not the
   * type.
   */
  nextSteps?: readonly EnquiryNextStep[];
  /**
   * The success view's own words, where the page authors them (the corpus's `on_success`, page-mapping
   * G2): a heading and the line under it. The CALLER's copy, as `nextSteps` is. Absent, the view
   * says "Thanks. We have your enquiry." and its one line, as it always has.
   */
  success?: { heading: string; body: string };
  /**
   * The resting line beside or under the submit — what happens after a send — in the page's own
   * words (home round 3, 11 Oct 2026): the corpus authors "We'll reply within one business day." on
   * every enquiry, and the form printed its own "We reply within a business day." beside it. The
   * CALLER's copy, as `success` is. Absent, the form's own line. The status of a send replaces it in
   * the same live region.
   */
  caption?: string | null;
  /**
   * The fields' size step, passed to every Input (`scale`). `md` (default); `lg` (48, the value at
   * the lead role) where the form is the band's primary object — the enquiry close (home round 3).
   */
  fieldScale?: 'md' | 'lg';
  /**
   * The form's own bounding box (owner, 19 Nov 2026, /contact: "form needs a bounding box, just not
   * an island"). `none` (default): the form sits on its band's ground with no edge, as everywhere
   * else. `outline`: a hairline box on the SAME ground — no fill, no shadow, no `data-surface` of its
   * own — at the floating family's 16 corner, a `block` inside it, 16 at a phone's sides (Jatin's "9 ·
   * Contact" board frames the hero form this way). It is not an Island: an island is a step in
   * ground with no edge; this is an edge with no step in ground. The success view keeps the box, so
   * the thanks lands where the form was.
   * With the `card` dress the foot stacks inside the box: the send, the promise under it, then the
   * closing line under a hairline of its own (owner, 19 Nov 2026).
   */
  frame?: 'none' | 'outline';
};

/** One step in the success view's "what happens next". */
export type EnquiryNextStep = { label: string; detail?: string };

/**
 * One answer in a chip group (19 Oct 2026, the chip form). The CALLER's copy, as every dress's is.
 *
 *   value   what posts: `needs=product-design`, `stage=prototype`.
 *   label   the chip's words, sentence case as authored: "Product design".
 *   prompt  a need's follow-up question. Picking the chip makes it the message field's example
 *           ("Where do people get stuck today?"); the most recent pick that has one wins.
 *   echo    the words the reply line says the pick back with, where they differ from the label:
 *           a stage "A prototype" echoes as "a prototype" mid-sentence. Absent, the label.
 */
export type EnquiryChoice = {
  value: string;
  label: string;
  prompt?: string;
  echo?: string;
  /**
   * The send button's words while this answer is picked (the engagement choice on Contact, owner
   * 2 Dec 2026: the form's button follows the offer chosen). Absent, the form's own label.
   */
  submit?: string;
};

/**
 * A chip group: the question it answers, a quiet aside after it ("Pick any", "Optional"), and its
 * answers. Rendered as a `<fieldset>` whose `<legend>` is the question and the aside.
 */
export type EnquiryChoiceGroup = {
  question: string;
  aside?: string;
  options: readonly EnquiryChoice[];
  /**
   * A line under the chips that qualifies the answer (owner, 19 Nov 2026, /contact: "A pilot always
   * begins with the free product review. Nothing here is fixed until we talk."). The caption role in
   * the caption ink; it describes the group.
   */
  hint?: string;
};

/**
 * How the enquiry set is DRESSED (owner, 16 Oct 2026, the home close: "it just looks like a blank
 * box with a few lines instead of feeling like a well rounded form"). The behaviour is the same
 * form's — the same fields, names, send-only validation, statuses and success view — and only its
 * presentation changes. Absent, the plain set: hidden labels, the noun as the cue.
 *
 * The card's fields carry NO placeholder (Jatin, 26 Oct 2026: "so much cleaner"): the visible
 * label already names each one, and grey text inside the box is a second thing to read past.
 *
 *   card     a structured card with no heading of its own (Jatin, 26 Oct 2026: the band's heading
 *            already asks): visible labels over filled fields, and a foot under a hairline:
 *            the send with the reply promise beside it, led by a bolt in a disc, and optionally a line
 *            under ("or write to …", a note). The status of a send replaces the promise, in the
 *            same live region.
 *   message  the reply to a note: a person's portrait, name and role with their one-line note in a
 *            bubble, then a composer — the big field first, name, email and link as its details,
 *            and the send in its foot beside "or write to …". With `needs` (19 Oct 2026), the
 *            note is answered first by a row of chips under the bubble, then the composer.
 *   choice   the chip form, "split panel" (owner, 19 Oct 2026): two halves under a hairline split —
 *            name and email side by side over the message (which stretches so the half ends level
 *            with the other), and the chip groups with the optional link — then a foot across both:
 *            the reply line saying the picks back as a sentence, and the send at the end.
 *
 * All copy is the CALLER's, as `caption` and `success` are. The chip groups post `needs` (one
 * value per checked chip) and `stage` (the one checked radio); both are optional answers.
 */
export type EnquiryDress =
  | {
      kind: 'card';
      /** The address offered in the foot as "or write to …", linked as mailto. */
      writeTo?: string;
      /** A closing clause after it: "We never share your details." */
      note?: string;
      /** The promise beside the send, led by a bolt in a disc (speed, not a tick): "We reply in 1 business day". */
      reply?: string;
      /**
       * Ask for the name first, required (owner, 18 Nov 2026: the overhaul enquiry island, "Name"
       * before "Work email"). Checked on send only, as every field is.
       */
      name?: boolean;
      /** The email's label in the board's words (18 Nov 2026). Default "Email". */
      emailLabel?: 'Work email';
      /**
       * A pick-one chip group set first in the card, posting `role` (4 Nov 2026, /careers' application:
       * "The role you want", the open roles and "No matching role"). Optional to answer, as every
       * chip group is. The CALLER's copy.
       */
      role?: EnquiryChoiceGroup;
      /**
       * Which engagement the reader wants to explore, as the card's FIRST question: a required
       * pick-one chip group posting `intent` (owner, 2 Dec 2026;
       * decisions/2026-12-02-contact-is-a-sales-form). It opens on `initial`, so a reader who skips
       * it sends that answer, and the send button takes the picked answer's `submit` words. Contact
       * only: everywhere else the button pressed sets the intent
       * (decisions/2026-12-02-intent-comes-from-the-button).
       */
      intent?: EnquiryChoiceGroup & { initial: string };
      /**
       * The board's order for the contact form (19 Nov 2026): the question before the address
       * ("What are you working on?", then "Work email"). Absent, the address first.
       */
      order?: 'work-first';
    }
  | {
      kind: 'message';
      /** The person written to. Their name, role and a square portrait (rendered as a circle). */
      from: { name: string; role: string; portrait: string };
      /** Their note, the first message in the thread: one sentence. */
      note: string;
      prompt?: string;
      writeTo?: string;
      /**
       * The note answered as chips under the bubble (pick any; posts `needs`). The question is the
       * group's accessible name; the bubble describes it, so the question is never shown twice.
       */
      needs?: EnquiryChoiceGroup;
    }
  | {
      kind: 'choice';
      /** "What do you need?" · "Pick any": a pick-any group, posts `needs`. */
      needs: EnquiryChoiceGroup;
      /** "Where is it today?" · "Optional": a pick-one group, posts `stage`. */
      stage?: EnquiryChoiceGroup;
      /** The message field's example before a need with a prompt is picked. */
      prompt?: string;
      /** The reply line's promise, after the picks: "We reply within one business day." */
      reply?: string;
    };

/* "See available times" lives in the form's own action row, beside the submit, so the two asks
   read as one group rather than as a form with a stray link under it. Amended 29 Sep 2026
   (tracker 2.17): it used to be CtaSection's, rendered a --gap-stack below the form.

   REQUIRED on audit. Every audit instance must offer it, and that constraint used to be CtaSection's
   `scheduleHref`; it moved here with the link, so the type still refuses an audit form without one.
   Optional on contact: the contact page's own form is the scheduling conversation, and a link to it
   from itself would be a loop. OPTIONAL on enquiry since 10 Oct 2026 (page-mapping G2): the corpus
   authors a scheduling link on case pages only, and no scheduling destination exists in
   `src/lib/routes.ts`, so a corpus enquiry that names none must be able to say so rather than
   invent a href. Where the page passes one, the link renders exactly as before. */
type EnquiryVariantProps = SharedProps & {
  variant?: 'enquiry';
  urlLabel?: EnquiryUrlLabel;
  /**
   * The free-text question's label. Default "What are you working on?". See `EnquiryWorkLabel`.
   * `null` drops the question: an application whose copy asks only for the role, an address and a
   * link to the work (4 Nov 2026, /careers) has no free text to ask for.
   */
  workLabel?: EnquiryWorkLabel | null;
  /**
   * The link field is asked for, not optional: its label loses "Optional" and a send checks it like
   * the email (4 Nov 2026, /careers' application, whose copy asks for "a link to work that shows your
   * reasoning"). Errors on send only, as everywhere. The card dress and the plain set honour it.
   */
  urlRequired?: boolean;
  /**
   * The card dress asks for no link at all (`false`): the privacy request form, where a link has no
   * job. Every other form keeps its optional link field.
   */
  asksUrl?: boolean;
  context: EnquiryContextBase;
  scheduleHref?: string;
  /** The enquiry set's dress. See `EnquiryDress`. Enquiry only: the other sets keep their shape. */
  dress?: EnquiryDress;
};

type AuditVariantProps = SharedProps & {
  variant: 'audit';
  urlLabel?: AuditUrlLabel;
  context: EnquiryContextBase;
  scheduleHref: string;
  dress?: never;
};

type ContactVariantProps = SharedProps & {
  variant: 'contact';
  urlLabel?: never;
  context?: never;
  scheduleHref?: string;
  dress?: never;
};

/* The compact form (kit cmp-form, 6 Oct 2026): name, email, the one free-text question and the
   submit, at most 400 tall, for the placements where the form is not the band's whole argument: a
   quiet photograph beside a short form (L-photo), the mid-page offer, a standalone ask inside a
   ContentSection. Context travels as on enquiry, so a compact submission is attributable. It is 369
   tall in a 667 track and in any track that holds the name and email pair and the caption beside
   the submit; in a phone column the pair stacks and the caption drops under the submit (544 at
   326, measured 6 Oct 2026).

   NO scheduling link, and the type refuses one. Compact is the short ask by definition; the link is
   the second way to take the step, and a second way is what pushed the full form past 400. The
   placements that want both use `enquiry`. */
type CompactVariantProps = SharedProps & {
  variant: 'compact';
  urlLabel?: never;
  context: EnquiryContextBase;
  scheduleHref?: never;
  dress?: never;
};

export type EnquiryFormProps =
  EnquiryVariantProps | AuditVariantProps | ContactVariantProps | CompactVariantProps;

/* `invalid`: a send was attempted with a required answer missing or malformed, and the form held
   it back (r7-form). Nothing was posted. */
type Lifecycle = 'idle' | 'invalid' | 'submitting' | 'error' | 'success';
type FieldMessages = {
  email: string;
  url: string;
  work: string;
  name: string;
  company: string;
  contact: string;
  comments: string;
};

const EMPTY_MESSAGES: FieldMessages = {
  email: '',
  url: '',
  work: '',
  name: '',
  company: '',
  contact: '',
  comments: '',
};

/**
 * A URL as people type it — "acme.com", "www.acme.com/app" — made into the full address the form
 * sends. The field used to REJECT anything not starting with https://, which made a person learn a
 * rule the form could apply itself, and is the only reason the optional URL field carried an error
 * row (1 Oct 2026). Normalise, don't reject: a scheme-less value gets https:// in front; anything
 * that already has a scheme is left as typed. Blank stays blank.
 */
function normaliseUrl(value: string): string {
  const trimmed = value.trim();
  if (trimmed === '' || /^[a-z][a-z0-9+.-]*:\/\//i.test(trimmed)) return trimmed;
  return `https://${trimmed}`;
}

/**
 * The link field shows `https://` before the value (F.3), so the value is the rest of the address: a
 * pasted or typed `https://` or `http://` is taken off, and the send puts `https://` back
 * (normaliseUrl). An `http://` address is sent as `https://`.
 */
function stripScheme(value: string): string {
  return value.replace(/^\s*https?:\/\//i, '').trim();
}

/** Whether the rest of an address after `https://` makes a link: a host with a dot in it, and no
    name or password written into it (spec § 2: "Reject embedded credentials"). */
function validLink(value: string): boolean {
  try {
    const url = new URL(normaliseUrl(value));
    if (url.username || url.password) return false;
    return url.hostname.includes('.') && !url.hostname.endsWith('.');
  } catch {
    return false;
  }
}

/**
 * One field's frame: a hidden label, an optional hint, the control and its message (r7-form, owner
 * 7 Oct 2026).
 *
 * NO VISIBLE LABEL. The placeholder is the field's visible cue — "Name", "Email", "What are you
 * working on?" — and the <label> stays, visually hidden, so the field keeps its accessible name and
 * the name does not vanish for a screen reader once something is typed. A field that needs more
 * than its noun says it in a visible hint above the control. The compact form is the point: a row
 * of labels over a row of boxes doubled the form's height for words the boxes already said.
 *
 *   label     the NOUN for the value — Email, Name, Company, Phone, Website — or the question
 *             where the field asks for free text. Never "Your …", never Title Case. The same words
 *             are the placeholder, so what is announced is what is seen.
 *   optional  said inside the cue, in the cue's own voice: "Website (optional)".
 *   hint      a visible row above the control, only when the field has something to explain.
 *   validates the field can fail. Its message row is ALWAYS mounted and is a polite live region,
 *             so an error from a send is announced as it appears; it is empty and takes no height until
 *             there is a message, which keeps the form compact. The control points at it with
 *             aria-describedby, so a return visit to the field reads the error with its name.
 *
 * Errors say what to do, in a few words, no period, no blame: "Enter your email", "Enter a valid
 * email". Prefer normalising over rejecting (see normaliseUrl).
 */
type FieldGroupProps = {
  id: string;
  label: string;
  /**
   * The card dress: the label is VISIBLE over the control, with "Optional" set at the row's end for
   * an optional field (still read as part of the label by a screen reader).
   */
  visibleLabel?: boolean;
  optional?: boolean;
  hint?: { id: string; text: string };
  /** Present when the field validates: the id of its message row, and the message. */
  validation?: { id: string; message: string };
  /** Help under the control that is not an error (the email field's typo suggestion, F.3). Shown in
      the message row's live region; pass it only while there is something to say. */
  suggestion?: ReactNode;
  /**
   * The control takes whatever height its group is stretched to (the chip form's message field,
   * which runs down to where the chip half beside it ends). Visible label only: the label row stays
   * its own height, the control and its message take the rest, and the control fills it.
   */
  fill?: boolean;
  children: ReactNode;
};

function FieldGroup({
  id,
  label,
  visibleLabel = false,
  optional = false,
  hint,
  validation,
  suggestion,
  fill = false,
  children,
}: FieldGroupProps) {
  const message = validation?.message ?? '';
  const messageRow = validation ? (
    <div className={styles.message} id={validation.id} aria-live="polite">
      {message ? (
        <Cluster colGap="tight" align="center" nowrap>
          <Icon name="close-circle" />
          <span>{message}</span>
        </Cluster>
      ) : null}
      {/* In the same live region, so it is announced as it appears; the message comes first. */}
      {suggestion}
    </div>
  ) : null;
  const labelRow = (
    <Cluster justify="between" align="baseline" colGap="text">
      <label className={styles.labelVisible} htmlFor={id}>
        {label}
        {optional ? <span className={styles.hidden}> (optional)</span> : null}
      </label>
      {optional ? (
        <span className={styles.labelAside} aria-hidden="true">
          Optional
        </span>
      ) : null}
    </Cluster>
  );
  if (fill && visibleLabel && !hint) {
    /* Two nested stretches: the label row and the rest (`fillLast`), then the control and its
       message, the control's row taking the height (`fillFirst`). The control is a grid item at the
       default stretch, so it fills its row. */
    return (
      <Layout rowGap="tight" fillLast className={styles.field}>
        {labelRow}
        <Layout rowGap={message || suggestion ? 'tight' : undefined} fillFirst>
          {children}
          {messageRow}
        </Layout>
      </Layout>
    );
  }
  return (
    /* The control and its message group at `tight`, but ONLY while there is a message (or a hint,
       which holds the message's line): an empty message row is mounted (it is the live region) and
       must cost nothing, so with neither the group states no row gap and the empty row is zero tall.
       A visible label always opens a `tight` above its control. */
    <Layout
      rowGap={message || visibleLabel || suggestion || hint ? 'tight' : undefined}
      className={styles.field}
    >
      {visibleLabel ? (
        labelRow
      ) : (
        <label className={styles.hidden} htmlFor={id}>
          {label}
          {optional ? ' (optional)' : null}
        </label>
      )}
      {children}
      {hint ? (
        /* The hint and the message share one line under the control (owner, 21 Dec 2026): the
           hint at rest, the message in its place once the field fails, so nothing below moves.
           The hint stays in the document while hidden, so the control's description still
           resolves; it sits outside the live region, so its return is not announced. */
        <div>
          <p className={styles.hint} id={hint.id} hidden={Boolean(message || suggestion)}>
            {hint.text}
          </p>
          {messageRow}
        </div>
      ) : (
        messageRow
      )}
    </Layout>
  );
}

/** A field's message for its current value: empty, malformed, or none. Submit sets it; editing only clears it. */
function messageFor(spec: FieldSpec, control: HTMLInputElement | HTMLTextAreaElement): string {
  if (control.value.trim() === '') return spec.optional ? '' : spec.empty;
  if (spec.type === 'url')
    return validLink(control.value) ? '' : (spec.invalid ?? 'Enter a valid link');
  if (control instanceof HTMLInputElement && control.validity.typeMismatch)
    return spec.invalid ?? 'Enter a valid email';
  return '';
}

/** Picks said back as a list: "A", "A and B", "A, B and C". */
function listOf(items: readonly string[]): string {
  if (items.length < 2) return items.join('');
  return `${items.slice(0, -1).join(', ')} and ${items[items.length - 1]}`;
}

/** The typed inputs a send trims (F.3). */
const TRIMMED = new Set(['text', 'email', 'tel', 'url', 'search']);

/** The reassurance line beside (or under) the submit. One sentence, said once, and kept at the
    submit by ruling (owner, 7 Oct 2026): the promise belongs where the decision to send is made. */
const CAPTION = 'We reply within a business day.';

/** The validating text fields, keyed by the message slot each one fills. */
type FieldKey = keyof FieldMessages;

/**
 * One validating field, declared once. Name, email and the free-text question used to be written
 * out per variant — the compact branch was a near-verbatim copy of contact's Name and Email blocks
 * and their validators — so a change to one could drift from the other. Each variant is now a
 * LIST of these, and one renderer turns every entry into the same FieldGroup + Input.
 *
 * `name` is the posted field name, which differs by variant (contact posts `clientEmail`, the
 * enquiry sets post `email`); everything a person sees is the spec's.
 */
type FieldSpec = {
  key: FieldKey;
  label: string;
  name: string;
  type?: 'text' | 'email' | 'tel' | 'url';
  as?: 'textarea';
  autoComplete?: string;
  /** The keyboard and the phone's typing help for the field (F.3). */
  keys?: {
    inputMode?: 'text' | 'email' | 'url' | 'tel' | 'numeric';
    autoCapitalize?: 'off' | 'words' | 'sentences';
    spellCheck?: boolean;
    enterKeyHint?: 'next' | 'send' | 'done';
  };
  /** The message when a send finds the field empty. */
  empty: string;
  /** The message when it holds something malformed, where the field's own words differ. */
  invalid?: string;
  /** A visible line under the label (the sales message's hint). */
  hint?: string;
  /** Not required: a send checks it only when it holds something, and its label says "Optional". */
  optional?: boolean;
};

/* What each kind of field asks of a phone's keyboard (F.3): names and companies capitalise words,
   addresses never capitalise or correct, free text writes sentences with spelling help. */
const KEYS = {
  name: { autoCapitalize: 'words', spellCheck: false, enterKeyHint: 'next' },
  address: {
    inputMode: 'email',
    autoCapitalize: 'off',
    spellCheck: false,
    enterKeyHint: 'next',
  },
  link: { inputMode: 'url', autoCapitalize: 'off', spellCheck: false, enterKeyHint: 'next' },
  prose: { autoCapitalize: 'sentences', spellCheck: true },
} as const satisfies Record<string, FieldSpec['keys']>;

const FIELD = {
  name: (name: string): FieldSpec => ({
    key: 'name',
    label: 'Name',
    name,
    autoComplete: 'name',
    keys: KEYS.name,
    empty: 'Enter your name',
  }),
  email: (name: string): FieldSpec => ({
    key: 'email',
    label: 'Email',
    name,
    type: 'email',
    autoComplete: 'email',
    keys: KEYS.address,
    empty: 'Enter your email',
  }),
  /** The link, where it is asked for (`urlRequired`). Its label is the set's `urlLabel`. */
  url: (label: string): FieldSpec => ({
    key: 'url',
    label,
    name: 'url',
    type: 'url',
    autoComplete: 'url',
    keys: KEYS.link,
    empty: 'Add a link',
  }),
  company: {
    key: 'company',
    label: 'Company',
    name: 'clientCompany',
    autoComplete: 'organization',
    keys: KEYS.name,
    empty: 'Enter your company',
  } satisfies FieldSpec,
  phone: {
    key: 'contact',
    label: 'Phone',
    name: 'clientContact',
    type: 'tel',
    autoComplete: 'tel-national',
    keys: { inputMode: 'tel', enterKeyHint: 'next' },
    empty: 'Enter your phone number',
  } satisfies FieldSpec,
  work: {
    key: 'work',
    label: 'What are you working on?',
    name: 'what_are_you_working_on',
    as: 'textarea',
    keys: KEYS.prose,
    empty: 'Add a line about it',
  } satisfies FieldSpec,
  message: {
    key: 'comments',
    label: 'What would you like to talk about?',
    name: 'clientComments',
    as: 'textarea',
    keys: KEYS.prose,
    empty: 'Add a message',
  } satisfies FieldSpec,
};

/**
 * EnquiryForm — the site's shared enquiry behavior for the three-field enquiry/audit set, the
 * five-field contact set and the three-field compact set. Validation runs on SUBMIT only (owner,
 * 16 Oct 2026: "errors must not show until a person clicks submit. we don't show errors on focus
 * change"). After a send has flagged a field, editing it only ever CLEARS its message, once the
 * value is valid; nothing new appears while someone types or moves between fields. Submission keeps
 * uncontrolled values mounted on failure and replaces the form on success.
 *
 * A pattern in its own right, not CtaSection's part: it fills whatever track it is placed in, down
 * to its own floor (`--enq-form-min-inline`), so it reads the same in CtaSection's form column, in
 * ContentSection's `media` copy column beside a photograph, and — with `width="measure"` — as a
 * centred block under a centred head.
 *
 * Blue is its recurring foreground accent (visual-direction § 4, owner 6 Oct 2026): the trailing
 * arrow on the submit, the mark leading the caption, the label of the field being written in, the
 * rule under that field, the success mark and the numerals of the next steps. No ground is blue.
 */
/** A browser value read once after hydration: nothing to subscribe to. */
const subscribeNever = () => () => {};

export function EnquiryForm(props: EnquiryFormProps) {
  const instanceId = useId();
  const successRef = useRef<HTMLDivElement>(null);
  const submittedCallbackFired = useRef(false);
  const submissionInFlight = useRef(false);
  /* Numbers each send, so an accepted submission is counted once (F.1). */
  const submissionCount = useRef(0);
  const turnstile = useRef<TurnstileWidgetHandle>(null);
  const [verificationError, setVerificationError] = useState('');
  const formRef = useRef<HTMLFormElement>(null);
  /* In the sheet, the foot's height, so a field scrolled into view keeps clear of it (the
     stylesheet's .inSheet .field). */
  const sheetFootRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const form = formRef.current;
    const foot = sheetFootRef.current;
    if (!props.inSheet || !form || !foot || typeof ResizeObserver === 'undefined') return;
    const measure = () =>
      form.style.setProperty('--enq-sheet-foot-block', `${Math.ceil(foot.offsetHeight)}px`);
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(foot);
    return () => observer.disconnect();
  });
  const [lifecycle, setLifecycle] = useState<Lifecycle>(props.showSent ? 'success' : 'idle');
  const [messages, setMessages] = useState<FieldMessages>(EMPTY_MESSAGES);
  /* The email field's suggestion for a mistyped domain (F.3), offered when the reader leaves the
     field: help, not an error, so it is the one thing a form says before a send
     (decisions/2026-11-27-smarter-form-fields). */
  const [emailSuggestion, setEmailSuggestion] = useState('');
  /* The chip groups' answers, for what the form SAYS about them (the message field's example, the
     reply line). The inputs stay uncontrolled: the form posts what the DOM holds. `picked` is in the
     order the needs were checked, so the latest pick's prompt wins. */
  const [picked, setPicked] = useState<readonly string[]>([]);
  const [stageValue, setStageValue] = useState('');
  /* The sent view keeps the form's height (F.4: no state changes the card's height), so the form is
     measured the moment before it is replaced. */
  const [sentBlock, setSentBlock] = useState(0);
  /* The form's picture as its send succeeded, for the drawing to start from (ReplyDrawing). */
  const [flight, setFlight] = useState<Flight>();
  const overlayRef = useRef<HTMLElement>(null);
  /* The commercial enquiry's words, from the CMS (the root layout's SalesCopyProvider). */
  const salesCopy = useSalesCopy();
  /* "Need an NDA first?" (spec § 2): an explicit flag, reversible, that changes the send's words.
     The message stays required, so our reply always has something to quote (Jatin, 24 Dec 2026). */
  const [nda, setNda] = useState(false);

  const variant = props.variant ?? 'enquiry';
  const onSubmitted = props.onSubmitted;
  const urlLabel = props.urlLabel ?? (variant === 'audit' ? 'Site to audit' : 'Website');
  const appearance = props.fields === 'line' ? 'line' : 'box';
  const submitting = lifecycle === 'submitting';
  const onSendingChange = props.onSendingChange;
  useEffect(() => {
    onSendingChange?.(submitting);
  }, [submitting, onSendingChange]);
  const invalidCount = Object.values(messages).filter(Boolean).length;
  const bounds = cx(
    props.width === 'measure' ? styles.measure : styles.track,
    props.frame === 'outline' && styles.outline,
  );

  const idFor = (key: string) => `${instanceId}-${key}`;

  /* The journey's analytics (spec § 6): names and IDs only, never what is typed. */
  const formType: FormType = props.formType ?? 'sales';
  const sales = formType === 'sales';
  const surface: Surface = props.surface ?? 'inline';
  /* Contact's form asks which engagement (the card's `intent` group); every other sales form is for
     one intent, the review unless a button's link named another (spec § 1). */
  const contactAsks =
    (props.variant === undefined || props.variant === 'enquiry') &&
    props.dress?.kind === 'card' &&
    props.dress.intent !== undefined;
  const fixedIntent: Intent = props.intent ?? 'review';
  /* The draft (lib/form-store): one per sales intent, so a quote typed in the popup never turns up
     in the page's review form; the page's form and the phone's review sheet share `sales:review`.
     Contact's form keeps its own. Careers and privacy keep theirs. */
  /* One draft and one receipt per intent across the page's form and the overlay (spec § 1). A
     specimen's form (it posts to the design endpoint) keeps its own, so the proving ground's many
     forms, and its rehearsed sends, never stand in for each other. */
  const specimen = 'action' in props && props.action.startsWith(ENDPOINTS.enquiryDesign);
  const draftKey = sales
    ? `sales:${contactAsks ? 'contact' : fixedIntent}${specimen ? `:${instanceId}` : ''}`
    : formType;
  /* The page's sales form registers itself for the phone's bottom sheet to draw the same form (F.5).
     Once per mount: a page's form does not change its props while the page is open. */
  useEffect(() => {
    if (formType !== 'sales' || props.inSheet || props.showSent) return;
    /* Only the card dress has the overlay's layout (head, insets, pinned foot). Any other form stays on
       its page, and the overlay draws the standard enquiry. */
    if (props.dress?.kind !== 'card') return;
    return registerPageForm(props);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const placement = props.variant === 'contact' ? 'contact' : props.context.placement;
  const startedTracked = useRef(false);

  /* Where the reader came from (F.2): the button pressed to reach this form, or for /contact the page
     an ask sent them from. Read in the browser only, after hydration. There is no intent to choose:
     the page and the button already say what the enquiry is about. */
  const entryFrom = useSyncExternalStore(
    subscribeNever,
    () => (window.location.pathname === ROUTES.contact ? (readEntry()?.from ?? '') : ''),
    () => '',
  );
  const entryCta = useSyncExternalStore(
    subscribeNever,
    () => (window.location.pathname === ROUTES.contact ? (readEntry()?.ctaId ?? '') : ''),
    () => '',
  );
  /* The sheet's form mounts after the press that opened it, so it takes the button from the press
     just made (F.11: a send in the sheet was arriving with no `cta_id`). */
  /* Only a press for this form's own intent attributes it (spec § 5): a quote pressed, closed, and
     the page's review form then reached by scrolling is inline discovery, not the quote's click. */
  const [pressedCta, setPressedCta] = useState<string | undefined>(() =>
    props.inSheet ? recentCtaId(contactAsks ? undefined : fixedIntent) : undefined,
  );
  const ctaId = pressedCta ?? entryCta;
  const entryRoute = entryFrom;
  useEffect(() => {
    if (formType !== 'sales') return;
    function onPress(event: Event) {
      const detail = (event as CustomEvent<PressEventDetail>).detail;
      if (!contactAsks && detail.intent !== fixedIntent) return;
      setPressedCta(detail.ctaId);
    }
    window.addEventListener(PRESS_EVENT, onPress);
    return () => window.removeEventListener(PRESS_EVENT, onPress);
  }, [formType, contactAsks, fixedIntent]);
  /* A field moved into on the page (a keyboard's Next, a tap) comes fully into view once the
     keyboard is up: its label and air above, kept by its scroll margin (the stylesheet's .field).
     Already in view, it does not move. The sheet does the same for what it holds. */
  function revealField(event: FocusEvent<HTMLFormElement>) {
    const control = event.target;
    if (props.inSheet) return;
    if (
      !(
        control instanceof HTMLInputElement ||
        control instanceof HTMLTextAreaElement ||
        control instanceof HTMLSelectElement
      ) ||
      control.type === 'hidden'
    )
      return;
    window.setTimeout(() => {
      if (document.activeElement === control) control.scrollIntoView({ block: 'nearest' });
    }, KEYBOARD_SETTLE);
  }
  function trackStart(event: FocusEvent<HTMLFormElement>) {
    if (startedTracked.current) return;
    const control = event.target;
    /* A start is the reader going to write: focus in a text field. The careers role dropdown is not
       counted here, since picking a role is not writing. */
    if (
      !(control instanceof HTMLInputElement || control instanceof HTMLTextAreaElement) ||
      control.type === 'hidden'
    )
      return;
    startedTracked.current = true;
    if (!firstOnPage(`form_start:${formType}`)) return;
    track('form_start', {
      form_type: formType,
      ...withIntent(intentOf(event.currentTarget)),
    });
  }
  /* The phone field's country codes and check (F.3), fetched only for a form that asks for a phone,
     once it comes near the screen or the field is touched; never with the page. The country opens
     on the visitor's region. */
  /* A phone only where the caller asks for one (`asksPhone`; Jatin, 3 Dec 2026,
     decisions/2026-12-03-forms-ask-no-phone), never on the privacy request. The contact set has its
     own, required, in its rows, so it loads the codes too. */
  const asksPhone =
    props.variant === 'contact' ||
    (props.asksPhone === true && (props.formType ?? 'sales') !== 'privacy');
  const [phoneKit, setPhoneKit] = useState<PhoneKit | undefined>(undefined);
  const [phoneRegion, setPhoneRegion] = useState<string | undefined>(undefined);
  function wantPhoneKit() {
    loadPhoneKit()
      .then((kit) => {
        setPhoneKit(kit);
        setPhoneRegion((current) => {
          if (current) return current;
          const guess = guessRegion(
            navigator.languages ?? [navigator.language],
            Intl.DateTimeFormat().resolvedOptions().timeZone,
          );
          return kit.countries.some((country) => country.value === guess) ? guess : undefined;
        });
      })
      .catch(() => {
        /* Offline or blocked: the field still takes digits, checked by count on send. */
      });
  }
  useEffect(() => {
    const form = formRef.current;
    if (!asksPhone || !form || typeof IntersectionObserver === 'undefined') return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (!entries.some((entry) => entry.isIntersecting)) return;
        observer.disconnect();
        wantPhoneKit();
      },
      { rootMargin: '600px 0px' },
    );
    observer.observe(form);
    return () => observer.disconnect();
  }, [asksPhone]);
  /** The phone field's message: empty, not a number in the chosen country, or none. */
  function phoneMessage(
    spec: FieldSpec,
    control: HTMLInputElement | HTMLTextAreaElement,
  ): string {
    const digits = control.value.replace(/\D/g, '');
    if (digits === '') return spec.optional ? '' : spec.empty;
    if (phoneKit && !phoneRegion) return 'Choose your country code';
    if (phoneKit && phoneRegion)
      return phoneKit.check(digits, phoneRegion).valid ? '' : 'Enter a valid phone number';
    return digits.length >= 6 && digits.length <= 15 ? '' : 'Enter a valid phone number';
  }
  /** A field's message on send: the phone has its own check, every other field the shared one. */
  function check(spec: FieldSpec, control: HTMLInputElement | HTMLTextAreaElement): string {
    return spec.type === 'tel' ? phoneMessage(spec, control) : messageFor(spec, control);
  }
  const statusId = idFor('status');
  const headId = idFor('head');
  const headTitle = props.head?.title.trim();
  const headBody = props.head?.body?.trim();
  /* The form's own head (see `head`): the title an h2 at h4 scale, its line a `tight` under it, and a
     hairline under both, the foot's rule, a `block` above and below it (owner, 19 Nov 2026: "divider
     after the form's header to keep it clean"). */
  const formHead = headTitle ? (
    <Layout rowGap="tight" className={styles.head}>
      <h2 className={styles.headTitle} id={headId}>
        {headTitle}
      </h2>
      {headBody ? <p className={styles.headBody}>{headBody}</p> : null}
    </Layout>
  ) : null;
  const urlId = idFor('url');

  /* The draft (docs/TRACKER.md F.1, replacing the 31 Oct 2026 session-storage draft): what the reader
     has typed or picked lives in memory on this page only (lib/form-store), never in storage. Every
     placement of a form of this type on the page shares it, so the page's form and the phone's sheet
     are one form, typing included. Hidden context is never part of it, it is the placement's. */
  /* A sales enquiry this tab sent from this draft: its receipt stands in the form's place until
     "Start another enquiry" (spec § 1, § 3). In memory only. */
  const storedReceipt = useReceipt(draftKey);
  const receipt = sales ? storedReceipt : undefined;
  const hasReceipt = Boolean(receipt);
  /* Observed again whenever the form itself comes back: a receipt stands in its place until "Start
     another enquiry", and the form's return then counts as a view. */
  useEffect(() => {
    const form = formRef.current;
    if (!form || typeof IntersectionObserver === 'undefined') return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (!entries.some((entry) => entry.isIntersecting)) return;
        observer.disconnect();
        /* Once per opening of a sheet or popup (each opening mounts a new form), once per page
           inline, whichever placement of the draft the reader saw first. */
        if (
          !firstOnPage(`form_view:${draftKey}:${surface === 'inline' ? 'inline' : instanceId}`)
        )
          return;
        track('form_view', {
          form_type: formType,
          trigger:
            pressedCtaRecently() && (contactAsks || recentCtaId(fixedIntent))
              ? 'cta'
              : 'scroll',
          surface,
          ...withIntent(intentOf(formRef.current)),
        });
      },
      { threshold: 0.5 },
    );
    observer.observe(form);
    return () => observer.disconnect();
    // The form's return (its receipt gone) is what re-observes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [formType, hasReceipt]);

  /** Put a draft's values into this placement's controls, leaving the one being typed in alone. */
  function applyDraft(form: HTMLFormElement, draft: Draft | undefined) {
    const restoredNeeds: string[] = [];
    let restoredStage = '';
    for (const control of Array.from(form.elements)) {
      if (!(control instanceof HTMLInputElement || control instanceof HTMLTextAreaElement))
        continue;
      if (control.type === 'hidden' || !control.name) continue;
      const values = draft?.[control.name] ?? [];
      if (
        control instanceof HTMLInputElement &&
        (control.type === 'checkbox' || control.type === 'radio')
      ) {
        control.checked = values.includes(control.value);
        if (control.checked && control.name === 'intent') setIntentValue(control.value);
        if (control.name === 'nda') setNda(control.checked);
        if (control.checked && control.name === 'needs') restoredNeeds.push(control.value);
        if (control.checked && control.name === 'stage') restoredStage = control.value;
      } else if (control !== document.activeElement && control.value !== (values[0] ?? '')) {
        control.value = values[0] ?? '';
      }
    }
    setPicked(restoredNeeds);
    setStageValue(restoredStage);
    /* The phone's code travels with its number (the page form and the phone's sheet share both). */
    const region = draft?.phone_country?.[0];
    if (region) setPhoneRegion(region);
  }

  useEffect(() => {
    const form = formRef.current;
    if (!form) return;
    const draft = readDraft(draftKey);
    if (draft) applyDraft(form, draft);
    return subscribeDraft(draftKey, instanceId, (next) => {
      if (formRef.current) applyDraft(formRef.current, next);
    });
    // The form mounts again when the already-sent card gives way to it.
  }, [draftKey, instanceId, hasReceipt]);

  /* A link elsewhere on the page that names a role (`ENQUIRY_ROLE_ATTRIBUTE`, /careers' open roles):
     following it picks that chip here, so a reader who found their role does not pick it twice. The
     link is an ordinary anchor, so it scrolls to the form with or without this; the pick is the
     enhancement. Only a card with a role group listens. */
  const hasRoleGroup =
    (props.variant === undefined || props.variant === 'enquiry') &&
    props.dress?.kind === 'card' &&
    props.dress.role !== undefined;
  /* The role, as a dropdown (owner, 25 Nov 2026: "replace the careers chips with the dropdown"): the open roles, General application last, opening on the first role until a
     role's own link on the page picks it. */
  const roleGroup =
    (props.variant === undefined || props.variant === 'enquiry') && props.dress?.kind === 'card'
      ? props.dress.role
      : undefined;
  const roleOptions = roleGroup?.options ?? [];
  const [roleValue, setRoleValue] = useState<string | undefined>(roleOptions[0]?.value);
  /* The engagement picked on Contact's form (the card's `intent`): it words the send button. */
  const intentGroup =
    (props.variant === undefined || props.variant === 'enquiry') && props.dress?.kind === 'card'
      ? props.dress.intent
      : undefined;
  const [intentValue, setIntentValue] = useState<string | undefined>(intentGroup?.initial);
  /* A link to Contact may name the engagement (`/contact?intent=quote`, spec § 1): it is picked once
     the page is here, unless the reader's own draft already picked one. Only the four values count. */
  useEffect(() => {
    if (!intentGroup) return;
    const named = new URLSearchParams(window.location.search).get(INTENT_PARAM);
    if (isIntent(named) && intentGroup.options.some((option) => option.value === named))
      setIntentValue(named);
    // Once per mount: the link that brought the reader here.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => {
    if (!hasRoleGroup) return;
    function pick(event: MouseEvent) {
      const target = event.target instanceof Element ? event.target : null;
      const link = target?.closest(`a[${ENQUIRY_ROLE_ATTRIBUTE}]`);
      const value = link?.getAttribute(ENQUIRY_ROLE_ATTRIBUTE);
      const form = formRef.current;
      if (!value || !form) return;
      if (!roleOptions.some((option) => option.value === value)) return;
      setRoleValue(value);
    }
    document.addEventListener('click', pick);
    return () => document.removeEventListener('click', pick);
    // roleOptions is fixed for a placement.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hasRoleGroup]);

  function saveDraft(form: HTMLFormElement, region = phoneRegion) {
    const draft: Draft = {};
    /* The phone's code is a hidden field, which the loop skips: it is kept on its own, so the other
       placement shows the number under the code it was typed for. */
    if (region && form.querySelector<HTMLInputElement>('input[type="tel"]')?.value)
      draft.phone_country = [region];
    for (const control of Array.from(form.elements)) {
      if (!(control instanceof HTMLInputElement || control instanceof HTMLTextAreaElement))
        continue;
      if (control.type === 'hidden' || !control.name) continue;
      if (
        control instanceof HTMLInputElement &&
        (control.type === 'checkbox' || control.type === 'radio')
      ) {
        if (control.checked) (draft[control.name] ??= []).push(control.value);
      } else if (control.value.trim() !== '') {
        draft[control.name] = [control.value];
      }
    }
    writeDraft(draftKey, draft, instanceId);
  }

  useEffect(() => {
    /* Opened sent (showSent), nothing was just sent: no focus move and no callback. */
    if (lifecycle !== 'success' || submissionCount.current === 0) return;
    /* No scroll: the sent view takes the form's place, so the reader is already looking at it. */
    successRef.current?.focus({ preventScroll: true });
    if (!submittedCallbackFired.current) {
      submittedCallbackFired.current = true;
      onSubmitted?.();
    }
  }, [lifecycle, onSubmitted]);

  /* "Start another enquiry" (spec § 1, § 3): the quiet reset. The receipt goes, the form comes back
     empty with a fresh request key, and focus lands on its first field. */
  const [startedAgain, setStartedAgain] = useState(0);
  function startAnother() {
    setReceipt(draftKey, undefined);
    retireRequestKey(draftKey);
    clearDraft(draftKey);
    setNda(false);
    setFlight(undefined);
    setLifecycle('idle');
    setStartedAgain((count) => count + 1);
  }
  useEffect(() => {
    if (!startedAgain) return;
    formRef.current
      ?.querySelector<HTMLElement>('input:not([type=hidden]), textarea')
      ?.focus({ preventScroll: true });
  }, [startedAgain]);

  function setMessage(field: keyof FieldMessages, message: string) {
    setMessages((current) => ({ ...current, [field]: message }));
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submissionInFlight.current) return;
    /* The engagement as the send leaves, for the lead (F.11). */
    const intent = intentOf(event.currentTarget);

    const submitter = (event.nativeEvent as SubmitEvent).submitter;
    const fallbackSubmitter =
      event.currentTarget.querySelector<HTMLButtonElement>('button[type="submit"]');
    /* Validate before sending (r7-form): every required field gets its message at once, the
       line beside the submit says how many need a look, and focus moves to the first of them so a
       keyboard or screen-reader user lands on the problem with its name and its message. */
    const form = event.currentTarget;
    /* Spaces trimmed from every typed field (F.3), and from inside an email address. */
    for (const control of Array.from(form.elements)) {
      if (control instanceof HTMLTextAreaElement) control.value = control.value.trim();
      else if (control instanceof HTMLInputElement && TRIMMED.has(control.type))
        control.value =
          control.type === 'email' ? control.value.replace(/\s+/g, '') : control.value.trim();
    }
    const next: FieldMessages = { ...EMPTY_MESSAGES };
    let firstInvalid: HTMLElement | null = null;
    for (const spec of validated) {
      const control = form.elements.namedItem(spec.name);
      if (!(control instanceof HTMLInputElement || control instanceof HTMLTextAreaElement))
        continue;
      if (spec.type === 'url') control.value = stripScheme(control.value);
      next[spec.key] = check(spec, control);
      if (next[spec.key] && !firstInvalid) firstInvalid = control;
    }
    if (firstInvalid) {
      track('form_validation_error', {
        form_type: formType,
        field_names: validated
          .filter((spec) => next[spec.key])
          .map((spec) => spec.name)
          .join(','),
      });
      setMessages(next);
      setLifecycle('invalid');
      firstInvalid.focus();
      return;
    }
    /* The form's height at rest, before Sending, for the sent view to keep (F.4). */
    const restingBlock = form.offsetHeight;

    (submitter instanceof HTMLElement ? submitter : fallbackSubmitter)?.focus();

    const body = new FormData(form);
    body.set('destination_page', window.location.pathname);
    /* The link as a full address: the field shows `https://` and holds the rest (F.3). */
    const link = body.get('url');
    if (typeof link === 'string' && link !== '')
      body.set('url', normaliseUrl(stripScheme(link)));
    /* The phone as one international number, the country folded in ("+44 7911 123456"). */
    const phone = body.get('clientContact');
    if (typeof phone === 'string' && phone !== '') {
      const digits = phone.replace(/\D/g, '');
      const checked = phoneKit && phoneRegion ? phoneKit.check(digits, phoneRegion) : undefined;
      const code = phoneKit?.countries.find((country) => country.value === phoneRegion)?.short;
      body.set(
        'clientContact',
        checked?.valid ? checked.international : code ? `${code} ${digits}` : digits,
      );
    }
    body.delete('phone_country');
    if (sales) {
      /* The request key (spec § 5): the same for every try of this draft until one is confirmed, so
         a retry after a lost answer gets the enquiry that was saved, never a second one. */
      body.set('request_key', requestKeyFor(draftKey));
      if (nda) body.set('nda', '1');
      else body.delete('nda');
    }
    submissionCount.current += 1;
    const submissionId = `${instanceId}:${submissionCount.current}`;
    submissionInFlight.current = true;
    setVerificationError('');
    setLifecycle('submitting');

    try {
      /* The local review switch (lib/form-mock): no Turnstile, no CMS, the states played. */
      const token = FORMS_MOCKED
        ? 'mock'
        : await turnstile.current?.requestToken().catch((error: Error) => {
            setVerificationError(error.message);
            return undefined;
          });
      if (!token) {
        track('form_send_error', { form_type: formType, reason: 'verification' });
        setLifecycle('error');
        return;
      }
      const response: Awaited<ReturnType<typeof mockSubmit>> = FORMS_MOCKED
        ? await mockSubmit(body)
        : await submitProtectedForm(
            body,
            variant === 'contact' ? 'contact' : 'enquiry',
            token,
            {
              lead: formType === 'sales',
            },
          );
      if (response.ok) {
        /* The form's picture, while it still holds what was typed, and in place before the receipt is:
           the store's change renders at once, ahead of a state set beside it, and the receipt would
           show the finished drawing for a frame. */
        if (sales) {
          const seenForm = captureFlight(overlayRef.current ?? form, form);
          flushSync(() => setFlight(seenForm));
        }
        /* Sent: the draft goes for every placement. */
        clearDraft(draftKey);
        /* The receipt keeps the height the form was seen at, in the page and in the popup (F.4); a
           phone's sheet is the screen's height already. */
        const phone = window.matchMedia('(max-width: 767px)').matches;
        const seen = form.closest('[data-sheet-scroll]')?.clientHeight;
        setSentBlock(
          !props.inSheet ? restingBlock : phone ? 0 : Math.min(seen ?? 0, overlayRef.current?.offsetHeight ?? 0),
        );
        if (sales) {
          retireRequestKey(draftKey);
          const sentIntent = isIntent(intent) ? intent : fixedIntent;
          const email = body.get('email');
          const message = body.get('what_are_you_working_on');
          setReceipt(draftKey, {
            intent: sentIntent,
            email: typeof email === 'string' ? email : '',
            nda,
            neutral: !nda && typeof message === 'string' && mentionsConfidentiality(message),
            documentId: response.followUp?.documentId,
            token: response.followUp?.token,
          });
        } else if (formType === 'careers' && !specimen) {
          /* A specimen's form (it posts to the design endpoint) is never remembered as a send. */
          markSent(formType);
        }
      }
      /* Counted once per enquiry: a retried send the CMS answers with the enquiry it already had
         (`replayed`) is not a second lead, however many placements of the form are on the page. */
      const received = conversionFor(formType);
      if (
        response.ok &&
        !response.replayed &&
        received &&
        firstOnPage(`${received}:${response.followUp?.documentId ?? submissionId}`)
      ) {
        track(received, {
          origin_route: window.location.pathname,
          placement,
          surface,
          ...(ctaId
            ? { cta_id: ctaId, entry: 'cta' as const }
            : { entry: 'inline_discovery' as const }),
          ...withIntent(intent),
        });
      }
      if (!response.ok)
        track('form_send_error', {
          form_type: formType,
          reason: response.verificationError ? 'verification' : 'server',
        });
      if (response.verificationError) setVerificationError(response.verificationError);
      setLifecycle(response.ok ? 'success' : 'error');
    } catch {
      track('form_send_error', { form_type: formType, reason: 'network' });
      setLifecycle('error');
    } finally {
      submissionInFlight.current = false;
    }
  }

  /* "Need an NDA first?" (spec § 2): a Checkbox (owner, 21 Dec 2026: a single yes or no, not a chip),
     posting `nda`, so it travels with the draft like any answer. Its line is always there, so ticking
     it moves nothing; the send's "Request an NDA" says it took. */
  function ndaControl(copy: SalesCopy) {
    return (
      <Checkbox
        name="nda"
        value="1"
        checked={nda}
        disabled={submitting}
        description={copy.nda.note}
        onChange={(event) => setNda(event.currentTarget.checked)}
      >
        {copy.nda.toggle}
      </Checkbox>
    );
  }

  /* The rows, in order. A row is one field or a PAIR side by side: compact pairs name and email,
     contact pairs name with company and email with phone (cmp-form final round — stacked one per
     row, the five-field set was 1021 tall and ran past the fold). A pair sits side by side wherever
     the form's own width holds two 192px tracks (`fit`, `xs`) and stacks where it does not, so the
     form decides from its track, not from the viewport. The optional link field is a row of its
     own at the end of the enquiry and audit sets. */
  /* The engagement whose words the form shows: Contact's pick, else the form's own (spec § 2). */
  const shownIntent: Intent = contactAsks && isIntent(intentValue) ? intentValue : fixedIntent;
  const intentCopy = sales ? salesCopy?.intents[shownIntent] : undefined;
  /* The free-text question: on a sales form the intent's label and hint from the CMS (spec § 2);
     elsewhere the page's wording where the set names one. */
  const work: FieldSpec = intentCopy
    ? {
        ...FIELD.work,
        label: intentCopy.messageLabel,
        hint: nda && salesCopy ? salesCopy.nda.hint : intentCopy.hint,
        empty: 'Tell us a little about what you need.',
      }
    : (props.variant === undefined || props.variant === 'enquiry') && props.workLabel
      ? { ...FIELD.work, label: props.workLabel }
      : FIELD.work;
  /* An application set with no free-text question (`workLabel: null`). */
  const asksWork = !(
    (props.variant === undefined || props.variant === 'enquiry') &&
    props.workLabel === null
  );
  /* The link asked for rather than offered (`urlRequired`): a validating field like the email. */
  const urlRequired =
    (props.variant === undefined || props.variant === 'enquiry') && props.urlRequired === true;
  /* A sales form's link is the product's website: optional, checked only when it holds something,
     and never with a name or password in it (spec § 2). */
  const urlField: FieldSpec =
    sales && salesCopy
      ? {
          ...FIELD.url('Product or company website'),
          optional: true,
          invalid: 'Enter a website such as example.com, or leave this blank.',
        }
      : FIELD.url(urlLabel);
  /* The phone where it is asked for (`asksPhone`), on every set but the contact set (whose rows
     carry their own): optional on a sales form, required on an application
     (decisions/2026-12-03-forms-ask-no-phone, for when it is on). */
  const phone: FieldSpec | undefined =
    variant === 'contact' || !asksPhone
      ? undefined
      : { ...FIELD.phone, optional: (props.formType ?? 'sales') !== 'careers' };
  type Row = readonly FieldSpec[] | 'url';
  const phoneRow: Row[] = phone ? [[phone]] : [];
  const rows: Row[] =
    variant === 'contact'
      ? [
          [FIELD.name('clientName'), FIELD.company],
          [FIELD.email('clientEmail'), FIELD.phone],
          [FIELD.message],
        ]
      : variant === 'compact'
        ? [[FIELD.name('name'), FIELD.email('email')], ...phoneRow, [work]]
        : asksWork
          ? [[FIELD.email('email')], ...phoneRow, [work], 'url']
          : [[FIELD.email('email')], ...phoneRow, 'url'];

  /* The dress, when the enquiry set wears one (see EnquiryDress). */
  const dress =
    props.variant === undefined || props.variant === 'enquiry' ? props.dress : undefined;
  /* A sales card in the spec's shape (spec § 2): name, work email, the optional website and the
     message, every label visible, the spec's own error words. */
  const salesCard = Boolean(sales && salesCopy && dress?.kind === 'card');
  const nameSpec: FieldSpec = salesCard
    ? { ...FIELD.name('name'), empty: 'Enter your name.' }
    : FIELD.name('name');
  const emailSpec: FieldSpec = salesCard
    ? {
        ...FIELD.email('email'),
        label: 'Work email',
        empty: 'Enter an email address we can reply to.',
        invalid: 'Enter an email address we can reply to.',
      }
    : FIELD.email('email');

  /* The required fields a send checks, in the order they render, so focus lands on the FIRST
     failing field on the page. The plain sets read their rows; the dresses that add a name state
     their own order: the chip form's name and email come before its message, the composer's
     message comes before its details. */
  const validated: readonly FieldSpec[] =
    dress?.kind === 'choice'
      ? [FIELD.name('name'), FIELD.email('email'), ...(phone ? [phone] : []), work]
      : salesCard
        ? [nameSpec, emailSpec, urlField, work]
        : dress?.kind === 'card' && (dress.name || dress.order === 'work-first')
          ? [
              ...(salesCard || dress.name ? [nameSpec] : []),
              ...(dress.order === 'work-first' && asksWork ? [work] : []),
              emailSpec,
              ...(phone ? [phone] : []),
              ...(dress.order !== 'work-first' && asksWork ? [work] : []),
              ...(urlRequired || salesCard ? [urlField] : []),
            ]
          : dress?.kind === 'message'
            ? [work, FIELD.name('name'), FIELD.email('email'), ...(phone ? [phone] : [])]
            : rows.flatMap((row) => (row === 'url' ? (urlRequired ? [urlField] : []) : row));

  /** The link field's control, wherever it is drawn: `https://` shown before the value, a pasted or
      typed scheme taken off, the right keyboard (F.3). */
  const linkInput = {
    type: 'text' as const,
    affix: 'https://',
    autoComplete: 'url',
    ...KEYS.link,
    autoCorrect: 'off',
    onInput: (event: FormEvent<HTMLInputElement>) => {
      const control = event.currentTarget;
      if (/^\s*https?:\/\//i.test(control.value)) control.value = stripScheme(control.value);
    },
    onBlur: (event: FocusEvent<HTMLInputElement>) => {
      event.currentTarget.value = stripScheme(event.currentTarget.value);
    },
  };

  /** One validating field, from its spec. The only place a FieldGroup + Input pair is written. */
  /**
   * The phone's value as the chosen country writes it (owner, 2 Dec 2026): digits only, capped at
   * the country's longest number AFTER spaces and dashes go (so a pasted "07911 123 456" keeps every
   * digit; 15, E.164's most, before the codes load), then formatted as typed. The caret keeps its
   * place among the digits, so a space the format adds never moves it.
   */
  function showPhone(control: HTMLInputElement, region = phoneRegion, caretAt?: number) {
    /* An international number, typed, pasted or filled in by the browser ("+44 7826 136879", or
       "0044 …" with the international prefix): the moment the digits after it make a whole calling
       code, the code moves into the code segment and the box keeps the rest (owner, 2 Dec 2026). A
       code several countries share keeps the chosen one if it is among them, else takes the main
       one; the number corrects it once it is whole (below). Until the code is whole, "+4" stays. */
    const raw = control.value.trim();
    const all = raw.replace(/\D/g, '');
    const plus = raw.startsWith('+');
    if (phoneKit && (plus || all.startsWith('00'))) {
      const rest = plus ? all : all.slice(2);
      const match = phoneKit.matchCode(rest);
      if (match) {
        const next = region && match.regions.includes(region) ? region : match.regions[0];
        if (next) {
          setPhoneRegion(next);
          control.value = rest.slice(match.code.length);
          showPhone(control, next, control.value.length);
          if (control.form) saveDraft(control.form, next);
          return;
        }
      }
      if (plus) {
        const kept = `+${rest}`;
        if (kept !== control.value) control.value = kept;
        return;
      }
    }
    const caret = caretAt ?? control.selectionStart ?? control.value.length;
    const before = control.value.slice(0, caret).replace(/\D/g, '').length;
    const typed = control.value.replace(/\D/g, '');
    const max = (phoneKit && region ? phoneKit.maxDigits(region, typed) : undefined) ?? 15;
    const digits = typed.slice(0, max);
    const shown = phoneKit && region ? phoneKit.format(digits, region) : digits;
    /* A whole number shows which of the countries sharing its code it belongs to: +1 613 … is
       Canada. The code segment follows. */
    const actual = phoneKit && region ? phoneKit.countryOf(region, digits) : undefined;
    if (actual && actual !== region) {
      setPhoneRegion(actual);
      if (control.form) saveDraft(control.form, actual);
    }
    if (shown === control.value && caretAt === undefined) return;
    control.value = shown;
    if (document.activeElement !== control) return;
    let at = 0;
    for (let seen = 0; at < shown.length && seen < before; at += 1) {
      if (/\d/.test(shown[at] ?? '')) seen += 1;
    }
    control.setSelectionRange(at, at);
  }

  function renderField(
    spec: FieldSpec,
    dressed: {
      visibleLabel?: boolean;
      placeholder?: string | null;
      look?: 'box' | 'line' | 'bare' | 'fill';
      /** The control fills its stretched group (the chip form's message). */
      fill?: boolean;
    } = {},
  ) {
    const id = idFor(spec.key);
    const messageId = idFor(`${spec.key}-msg`);
    const shared = {
      id,
      name: spec.name,
      autoComplete: spec.autoComplete,
      /* The visible cue (r7-form): the label's own words, since the label is hidden. A dress
         passes its own example instead, or `null` for none (the card). */
      placeholder:
        dressed.placeholder === null ? undefined : (dressed.placeholder ?? spec.label),
      required: !spec.optional,
      disabled: submitting,
      appearance: dressed.look ?? appearance,
      scale: props.fieldScale ?? 'md',
      invalid: Boolean(messages[spec.key]),
      'aria-describedby': spec.hint ? `${idFor(`${spec.key}-hint`)} ${messageId}` : messageId,
      ...spec.keys,
      ...(spec.keys?.autoCapitalize === 'off' ? { autoCorrect: 'off' } : {}),
    } as const;
    /* Never ADDS a message: only a send does. Once a send has flagged this field, its message
       clears the moment the value becomes valid. */
    const clearIfFixed = (control: HTMLInputElement | HTMLTextAreaElement) => {
      if (messages[spec.key] && !check(spec, control)) setMessage(spec.key, '');
    };

    /* The email's typo suggestion, accepted with one press (F.3). */
    const suggestion =
      spec.key === 'email' && emailSuggestion ? (
        <span className={styles.suggestion}>
          <button
            type="button"
            className={styles.suggestionButton}
            onClick={() => {
              const control = document.getElementById(id);
              if (!(control instanceof HTMLInputElement)) return;
              control.value = emailSuggestion;
              setEmailSuggestion('');
              clearIfFixed(control);
              if (control.form) saveDraft(control.form);
              control.focus();
            }}
          >
            Did you mean {emailSuggestion}?
          </button>
        </span>
      ) : undefined;

    return (
      <FieldGroup
        key={spec.key}
        id={id}
        label={spec.label}
        optional={spec.optional}
        visibleLabel={dressed.visibleLabel}
        hint={spec.hint ? { id: idFor(`${spec.key}-hint`), text: spec.hint } : undefined}
        fill={dressed.fill}
        validation={{ id: messageId, message: messages[spec.key] }}
        suggestion={suggestion}
      >
        {spec.as === 'textarea' ? (
          <Input
            {...shared}
            as="textarea"
            rows={dressed.look === 'bare' ? 4 : undefined}
            onInput={(event) => clearIfFixed(event.currentTarget)}
          />
        ) : spec.type === 'tel' ? (
          /* The country code beside the number (F.3): a searchable list of codes, opening on the
             visitor's region, then digits only. The two are one value, so they sit a `tight` apart, side by
             side at every width. */
          /* The country code inside the number's box, as its start segment (owner, 2 Dec 2026:
             "better design for the phone input"), as the link field's `https://` is: one value,
             one box. The code opens on the visitor's region, then digits only. */
          <Input
            {...shared}
            type="tel"
            lead={
              <Input
                as="select"
                appearance="segment"
                openOnFocus
                name="phone_country"
                aria-label="Country code"
                options={phoneKit?.countries ?? []}
                value={phoneRegion}
                onValueChange={(region) => {
                  setPhoneRegion(region);
                  const control = document.getElementById(id);
                  if (control instanceof HTMLInputElement) {
                    /* The number re-set in the new country's format. */
                    showPhone(control, region, control.value.length);
                    clearIfFixed(control);
                    if (control.form) saveDraft(control.form, region);
                  }
                }}
                /* A code picked, changed or not, the number is next: focus moves into it (owner,
                   2 Dec 2026). */
                onChoose={() => document.getElementById(id)?.focus()}
                placeholder="Code"
                search={{
                  label: 'Find your country',
                  placeholder: 'Country or code',
                  empty: 'No country matches',
                }}
                scale={shared.scale === 'lg' ? 'lg' : 'md'}
                disabled={submitting}
                indicator={<Icon name="alt-arrow-down" />}
                check={<Icon name="chrome-check" />}
              />
            }
            onFocus={wantPhoneKit}

            onPaste={(event) => {
              /* A pasted international number sets the country and keeps the rest. */
              const pasted = event.clipboardData.getData('text');
              const split = phoneKit?.split(pasted);
              if (!split) return;
              event.preventDefault();
              setPhoneRegion(split.region);
              event.currentTarget.value = split.national;
              showPhone(event.currentTarget, split.region, split.national.length);
              clearIfFixed(event.currentTarget);
              if (event.currentTarget.form) saveDraft(event.currentTarget.form);
            }}
            onKeyDown={(event) => {
              /* Backspace just after a space or bracket the format drew, or Delete just before
                 one, takes the digit beyond it: the separator is the format's, not the reader's. */
              const control = event.currentTarget;
              const { selectionStart: start, selectionEnd: end, value } = control;
              if (start === null || start !== end) return;
              const back = event.key === 'Backspace';
              if (!back && event.key !== 'Delete') return;
              const next = back ? start - 1 : start;
              if (next < 0 || next >= value.length || /\d/.test(value[next] ?? '')) return;
              let digit = next;
              while (digit >= 0 && digit < value.length && !/\d/.test(value[digit] ?? '')) {
                digit += back ? -1 : 1;
              }
              if (digit < 0 || digit >= value.length) return;
              event.preventDefault();
              control.value = value.slice(0, digit) + value.slice(digit + 1);
              showPhone(control, phoneRegion, back ? digit : start);
              clearIfFixed(control);
              if (control.form) saveDraft(control.form);
            }}
            onInput={(event) => {
              const control = event.currentTarget;
              showPhone(control);
              clearIfFixed(control);
            }}
          />
        ) : spec.type === 'url' ? (
          <Input
            {...shared}
            {...linkInput}
            onInput={(event) => {
              linkInput.onInput(event);
              clearIfFixed(event.currentTarget);
            }}
          />
        ) : (
          <Input
            {...shared}
            type={spec.type ?? 'text'}
            {...(spec.key === 'email'
              ? {
                  onBlur: (event: FocusEvent<HTMLInputElement>) =>
                    setEmailSuggestion(suggestEmail(event.currentTarget.value) ?? ''),
                }
              : {})}
            onInput={(event) => {
              if (emailSuggestion && spec.key === 'email') setEmailSuggestion('');
              clearIfFixed(event.currentTarget);
            }}
          />
        )}
      </FieldGroup>
    );
  }

  /** The optional link field in a dress: the same control and normalising as the plain set's. */
  function renderDressedUrl(
    look: 'fill' | 'bare',
    visibleLabel: boolean,
    placeholder?: string,
  ) {
    return (
      <FieldGroup key="url" id={urlId} label={urlLabel} optional visibleLabel={visibleLabel}>
        <Input
          id={urlId}
          name="url"
          {...linkInput}
          placeholder={placeholder}
          appearance={look}
          scale={props.fieldScale ?? 'md'}
          disabled={submitting}
        />
      </FieldGroup>
    );
  }

  /**
   * A chip group (the chip form, and the message's answers): a `<fieldset>` named by its `<legend>`,
   * the question and its aside. The legend is visually hidden and the same words are shown above
   * the chips, aria-hidden, as FieldGroup shows a visible label's "Optional": a rendered legend sits
   * in the fieldset's border and cannot take a Layout's row gap. `shown: false` drops the visible
   * question (the message, where the bubble asks it, and `describedBy` points at the bubble).
   */
  function renderChoiceGroup(
    group: EnquiryChoiceGroup,
    kind: 'needs' | 'stage' | 'role' | 'start' | 'intent',
    { shown = true, describedBy }: { shown?: boolean; describedBy?: string } = {},
  ) {
    const type = kind === 'needs' ? 'checkbox' : 'radio';
    const chips = (
      <Cluster colGap="tight" rowGap="tight">
        {group.options.map((option) => (
          <Chip
            key={option.value}
            type={type}
            name={kind}
            value={option.value}
            disabled={submitting}
            {...(kind === 'intent' ? { checked: intentValue === option.value } : {})}
            onChange={(event) => {
              const { checked, value } = event.currentTarget;
              if (kind === 'intent') {
                if (checked) setIntentValue(value);
                return;
              }
              if (kind === 'role' || kind === 'start') return;
              if (kind === 'stage') {
                if (checked) setStageValue(value);
                return;
              }
              setPicked((current) => {
                const rest = current.filter((item) => item !== value);
                return checked ? [...rest, value] : rest;
              });
            }}
          >
            {option.label}
          </Chip>
        ))}
      </Cluster>
    );
    const hintId = group.hint ? idFor(`${kind}-hint`) : undefined;
    const described = [describedBy, hintId].filter(Boolean).join(' ') || undefined;
    const hint = group.hint ? (
      <p id={hintId} className={styles.dressLine}>
        {group.hint}
      </p>
    ) : null;
    return (
      <fieldset className={styles.group} aria-describedby={described}>
        <legend className={styles.hidden}>
          {group.question}
          {group.aside ? ` (${group.aside})` : null}
        </legend>
        {shown ? (
          <Layout rowGap="text">
            <Cluster colGap="tight" rowGap="inline" align="baseline">
              <span className={styles.labelVisible} aria-hidden="true">
                {group.question}
              </span>
              {group.aside ? (
                <span className={styles.labelAside} aria-hidden="true">
                  {group.aside}
                </span>
              ) : null}
            </Cluster>
            {chips}
            {hint}
          </Layout>
        ) : hint ? (
          <Layout rowGap="text">
            {chips}
            {hint}
          </Layout>
        ) : (
          chips
        )}
      </fieldset>
    );
  }

  function renderRow(row: Row) {
    if (row === 'url' && urlRequired) return renderField(urlField);
    if (row === 'url') {
      return (
        <FieldGroup key="url" id={urlId} label={urlLabel} optional>
          <Input
            id={urlId}
            name="url"
            {...linkInput}
            placeholder={`${urlLabel} (optional)`}
            appearance={appearance}
            scale={props.fieldScale ?? 'md'}
            disabled={submitting}
          />
        </FieldGroup>
      );
    }
    const [first, second] = row;
    if (!first) return null;
    if (!second) return renderField(first);
    /* `text` both ways: the pair's seam is the form's own field step, so name beside email and
       name over email (stacked in a narrow track) are the same distance apart as every other row. */
    return (
      <Layout key={first.key} columns="fit" minTrack="xs" colGap="text" rowGap="text">
        {row.map((spec) => renderField(spec))}
      </Layout>
    );
  }

  /* The receipt (spec § 3): a sent sales enquiry, in the form's place, until "Start another
     enquiry". It stands for its draft wherever that draft is drawn, so reopening the same intent
     shows it. `showSent` draws one for the specimen. */
  const shownReceipt =
    receipt ??
    (sales && props.showSent
      ? {
          intent: fixedIntent,
          email: 'maya@example.com',
          nda: props.showSent === 'nda',
          neutral: props.showSent === 'neutral',
          ...(props.showSent === 'saved'
            ? { startWindow: 'month', briefLink: 'https://docs.example.com/brief' }
            : {}),
        }
      : undefined);
  if (sales && salesCopy && shownReceipt) {
    return (
      <SalesReceipt
        className={bounds}
        draftKey={draftKey}
        receipt={shownReceipt}
        copy={salesCopy}
        flight={flight}
        onLanded={() => setFlight(undefined)}
        /* Focus moves to its heading only when it has just replaced the form. */
        justSent={lifecycle === 'success' && submissionCount.current > 0}
        minBlock={sentBlock || undefined}
        inSheet={props.inSheet}
        onDone={props.onDone}
        onStartAnother={props.showSent ? undefined : startAnother}
        preview={Boolean(props.showSent) && !receipt}
      />
    );
  }

  if (lifecycle === 'success') {
    const steps = props.nextSteps ?? [];
    return (
      <div
        className={cx(styles.success, bounds)}
        role="status"
        aria-live="polite"
        tabIndex={-1}
        ref={successRef}
      >
        {/* The moment the form earns, in reading order: the mark, the THANKS at title scale, then
            what happens next — the caller's steps, numbered in blue, when it passes them. */}
        <Layout rowGap="stack">
          <Layout rowGap="block">
            <span className={styles.successMark}>
              <Icon name="check-circle" size="xl" />
            </span>
            <Layout rowGap="text">
              <h3 className={styles.successHeading}>
                {props.success?.heading ??
                  (variant === 'contact'
                    ? 'Thanks. We have your message.'
                    : 'Thanks. We have your enquiry.')}
              </h3>
              <p className={styles.successBody}>
                {props.success?.body ??
                  (steps.length > 0
                    ? 'Here is what happens next.'
                    : 'We will reply to the address you gave us.')}
              </p>
            </Layout>
          </Layout>
          {steps.length > 0 ? (
            <Layout as="ol" rowGap="block">
              {/* The first step is the one under way the moment the enquiry lands (owner, 31 Oct
                  2026): its numeral takes the accent and it is the list's current step; the rest
                  keep the neutral numerals of steps still to come. */}
              {steps.map((step, index) => (
                <li key={step.label} aria-current={index === 0 ? 'step' : undefined}>
                  <Cluster nowrap colGap="text" align="baseline">
                    <span
                      aria-hidden="true"
                      className={cx(styles.stepMarker, index === 0 && styles.stepNow)}
                    >
                      {String(index + 1).padStart(2, '0')}
                    </span>
                    <Layout rowGap="inline" className={styles.stepContent}>
                      <span className={styles.stepLabel}>{step.label}</span>
                      {step.detail ? (
                        <span className={styles.stepDetail}>{step.detail}</span>
                      ) : null}
                    </Layout>
                  </Cluster>
                </li>
              ))}
            </Layout>
          ) : null}
          {/* The scheduling link survives the swap. It used to, for free, because CtaSection
              rendered it outside the form; now the form owns it, so the success view carries it
              on — a sent enquiry does not make "talk sooner" any less of an offer. */}
          {props.scheduleHref ? (
            <Cluster colGap="block" rowGap="tight" align="center">
              <Button
                as="a"
                href={props.scheduleHref}
                emphasis="ghost"
                tone="primary"
                size="md"
                icon={<Icon name="arrow-right" />}
              >
                See available times
              </Button>
            </Cluster>
          ) : null}
        </Layout>
      </div>
    );
  }

  /* Sending is told by the button alone (F.4, the locked Sending state, 27 Nov 2026): a spinner and
     "Sending" in the submit, at its resting width, while the line beside or under it keeps its
     promise. The live region still announces the send, in words only a screen reader hears. */
  const announce = submitting
    ? variant === 'contact'
      ? 'Sending your message.'
      : 'Sending your enquiry.'
    : '';
  const heard = announce ? <span className={styles.hidden}>{announce}</span> : null;
  const status =
    lifecycle === 'error'
      ? verificationError ||
        (sales && salesCopy
          ? salesCopy.errors.send
          : 'That did not send. Your answers are still here — try again.')
      : lifecycle === 'invalid' && invalidCount > 0
        ? invalidCount === 1
          ? 'One answer needs a look before this can send'
          : `${invalidCount} answers need a look before this can send`
        : '';

  /* A sales form's send says what it asks for (spec § 2): the intent's words, or "Request an NDA". */
  const submitLabel =
    (sales && salesCopy ? (nda ? salesCopy.nda.submit : intentCopy?.submit) : undefined) ||
    intentGroup?.options.find((option) => option.value === intentValue)?.submit?.trim() ||
    props.submitLabel?.trim() ||
    (variant === 'audit'
      ? 'Request free audit'
      : variant === 'contact'
        ? 'Send message'
        : 'Send enquiry');

  /* The submit is the converting action, so it carries NO arrow on any variant (owner, 7 Oct 2026:
     a solid primary never takes one — the label carries the ask). Its partner, "See available
     times", is a ghost with the trailing arrow, because it navigates.
     The submit is the blue solid: the form sits in the close, which carries the page's one main
     action (r7-buttons, 8 Oct 2026 — there is no ink solid). */
  const submitButton = (
    <Button
      type="submit"
      emphasis="solid"
      tone="primary"
      size="md"
      block="until-md"
      busy={submitting}
    >
      {submitting ? (
        <span className={styles.sending}>
          <span className={styles.sendingKeep} aria-hidden="true">
            {submitLabel}
          </span>
          <Cluster
            nowrap
            colGap="tight"
            align="center"
            justify="center"
            className={styles.sendingNow}
          >
            <span className={styles.spinner} aria-hidden="true" />
            Sending…
          </Cluster>
        </span>
      ) : (
        submitLabel
      )}
    </Button>
  );

  const scheduleLink = props.scheduleHref ? (
    <Button
      as="a"
      href={props.scheduleHref}
      emphasis="ghost"
      tone="primary"
      size="md"
      icon={<Icon name="arrow-right" />}
    >
      See available times
    </Button>
  ) : null;

  /* The caption line, led by a blue mark. The mark is the clock at rest — the sentence is a
     promise about time — and the danger triangle when the line has become an error. The
     paragraph is the live region, so the status is announced where the reassurance sat. */
  const error = lifecycle === 'error' || (lifecycle === 'invalid' && invalidCount > 0);
  const caption = props.caption === null ? '' : props.caption?.trim() || CAPTION;
  const captionLine = (
    <Cluster nowrap colGap="tight" align="start" className={styles.note}>
      {status || caption ? (
        <span className={cx(styles.noteMark, error && styles.statusError)}>
          <Icon name={error ? 'danger-triangle' : 'clock-circle'} />
        </span>
      ) : null}
      <p
        className={cx(styles.noteText, error && styles.statusError)}
        id={statusId}
        role="status"
        aria-live="polite"
      >
        {status || caption}
        {heard}
      </p>
    </Cluster>
  );

  /* The action row's three shapes.

       full     the submit across the track (a one-track Layout stretches it), the scheduling link
                under it, then the line — every row at `text`.
       compact  the submit and ONE line beside it: the caption at rest, the status once there is
                one, in the same live region. The row WRAPS: the line asks for at least
                --enq-note-min-inline beside the submit, and in a track that cannot give it that (a
                phone column, a 392 card track) it drops under the submit at `text` and takes the
                whole width, rather than wrapping to three ragged lines beside a 48px button.
       enquiry  the submit and the scheduling link in ONE row — two ways to take the same next
                step, so they group, at `block`; wrapped on a narrow column the link drops under
                the submit at `block` too, as CtaSection's and CtaRow's action rows do (cmp-cta
                final fix round: at `tight` the two stacked ~12 apart at 390 while the K offer
                beside them stacked ~30 — one stacked-action gap in every variant). The line under
                them at `text`. Both lg (48, clears the touch floor). */
  const actions =
    props.submit === 'full' ? (
      <Layout rowGap="text">
        {submitButton}
        {scheduleLink}
        {captionLine}
      </Layout>
    ) : variant === 'compact' ? (
      <Cluster colGap="block" rowGap="text" align="center">
        {submitButton}
        {captionLine}
      </Cluster>
    ) : (
      <Layout rowGap="text">
        <Cluster rowGap="block" colGap="block" align="center">
          {submitButton}
          {scheduleLink}
        </Cluster>
        {captionLine}
      </Layout>
    );

  /* What the submission is and how the reader reached it (F.2): its type, the button pressed, and for
     /contact the page they came from. Rendered on every variant, the contact form's included. */
  const submissionContext = (
    <>
      <input type="hidden" name="form_type" value={formType} />
      {sales && !contactAsks ? <input type="hidden" name="intent" value={fixedIntent} /> : null}
      {ctaId ? <input type="hidden" name="cta_id" value={ctaId} /> : null}
      {entryRoute ? <input type="hidden" name="entry_route" value={entryRoute} /> : null}
    </>
  );

  /* The context that makes a submission attributable: hidden, not focusable, not announced. */
  const hiddenContext =
    props.variant === 'contact' ? null : (
      <>
        <input type="hidden" name="origin_route" value={props.context.originRoute} />
        <input type="hidden" name="placement" value={props.context.placement} />
        <input type="hidden" name="family" value={props.context.family} />
        <input type="hidden" name="service_or_audit" value={props.context.serviceOrAudit} />
        <input type="hidden" name="referrer" value={props.context.referrer} />
        <input type="hidden" name="campaign" value={props.context.campaign} />
      </>
    );

  /* ── The dressed forms (see EnquiryDress) ─────────────────────────────────────────────────── */
  if (dress) {
    const noteId = idFor('note');
    const formAttrs = {
      'data-hs-do-not-collect': 'true',
      'data-form-type': formType,
      className: cx(styles.form, bounds, props.inSheet && styles.inSheet),
      action: props.action,
      method: 'post',
      noValidate: true,
      ...(formHead
        ? { 'aria-labelledby': headId }
        : { 'aria-label': props.label ?? 'Send an enquiry' }),
      'aria-busy': submitting || undefined,
      onSubmit: handleSubmit,
      onFocus: (event: FocusEvent<HTMLFormElement>) => {
        trackStart(event);
        revealField(event);
      },
      onInput: (event: FormEvent<HTMLFormElement>) => saveDraft(event.currentTarget),
      ref: formRef,
    } as const;
    /* The foot's one line: "or write to …" and the note at rest; the status of a send replaces it,
       in the same live region the plain set uses. */
    const writeTo = dress.kind === 'choice' ? undefined : dress.writeTo;
    const restLine = (
      <>
        {writeTo ? (
          <>
            or write to <a href={`mailto:${writeTo}`}>{writeTo}</a>
          </>
        ) : null}
        {dress.kind === 'card' && dress.note
          ? writeTo
            ? ` · ${dress.note}`
            : dress.note
          : null}
      </>
    );
    const line = (
      <p
        className={cx(styles.dressLine, error && styles.statusError)}
        id={statusId}
        role="status"
        aria-live="polite"
      >
        {status || restLine}
        {heard}
      </p>
    );
    const email = emailSpec;
    const name = nameSpec;

    /* The message field's example: the latest picked need's own follow-up question, else the
       dress's prompt. */
    const needs = dress.kind === 'card' ? undefined : dress.needs;
    const pickedPrompt = [...picked]
      .reverse()
      .map((value) => needs?.options.find((option) => option.value === value)?.prompt)
      .find(Boolean);

    if (dress.kind === 'choice') {
      /* The reply line says the picks back as one sentence — "Product design and AI product UX,
         for a prototype. We reply within one business day." — then the promise. A send's status
         replaces the whole line, in the same live region. */
      const chosen = dress.needs.options
        .filter((option) => picked.includes(option.value))
        .map((option) => option.echo ?? option.label);
      const stage = dress.stage?.options.find((option) => option.value === stageValue);
      const stageWords = stage ? (stage.echo ?? stage.label) : undefined;
      const promise = dress.reply ?? (props.caption?.trim() ? props.caption : CAPTION);
      const echo =
        chosen.length > 0 || stageWords ? (
          <>
            {chosen.length > 0 ? (
              <strong className={styles.echoPick}>{listOf(chosen)}</strong>
            ) : null}
            {stageWords ? (
              <>
                {chosen.length > 0 ? ', for ' : 'For '}
                <strong className={styles.echoPick}>{stageWords}</strong>
              </>
            ) : null}
            {`. ${promise}`}
          </>
        ) : (
          promise
        );

      /* Two halves under one hairline split, then a foot across both (owner, 19 Oct 2026).

           halves  [1, 1] from 1024, a `gutter` apart, with the chip half's own `gutter` inset after
                   its hairline: 64 between the two, the `column` step two peer halves of one form
                   take, with the rule at its middle. The chip half comes first in the DOM, so a
                   phone reads the chips, then the fields; `reverse` sets the fields at the start
                   from 1024. The fields half is stretched to the chip half's height and its message
                   takes the rest (`fillLast`, FieldGroup `fill`), so both halves end on one line.
           foot    under a hairline: the reply line at the start, the send at its own width at the
                   end, from 1024; below, the send across the panel and the line under it. */
      return (
        <form {...formAttrs}>
          <Layout rowGap="block">
            {formHead}
            <Layout
              columns={{ lg: [1, 1] }}
              reverse={{ lg: true }}
              colGap="gutter"
              rowGap="block"
            >
              <div className={styles.choiceSide}>
                <Layout rowGap="block">
                  {renderChoiceGroup(dress.needs, 'needs')}
                  {dress.stage ? renderChoiceGroup(dress.stage, 'stage') : null}
                  {renderDressedUrl('fill', true, 'https://')}
                </Layout>
              </div>
              <Layout rowGap="text" fillLast>
                <Layout columns="fit" minTrack="xs" colGap="text" rowGap="text">
                  {renderField(name, {
                    visibleLabel: true,
                    placeholder: 'Your name',
                    look: 'fill',
                  })}
                  {renderField(email, {
                    visibleLabel: true,
                    placeholder: 'you@company.com',
                    look: 'fill',
                  })}
                </Layout>
                {phone
                  ? renderField(phone, { visibleLabel: true, placeholder: null, look: 'fill' })
                  : null}
                {renderField(work, {
                  visibleLabel: true,
                  placeholder: pickedPrompt ?? dress.prompt ?? work.label,
                  look: 'fill',
                  fill: true,
                })}
              </Layout>
            </Layout>
            <div className={styles.dressFoot}>
              <Layout
                columns={{ lg: ['auto', 1] }}
                reverse={{ lg: true }}
                colGap="block"
                rowGap="text"
                align="center"
              >
                {/* With a scheduling link the two asks group, as on the card; alone, the send
                    stretches across the panel below 1024. */}
                {scheduleLink ? (
                  <Cluster colGap="block" rowGap="text" align="center">
                    {submitButton}
                    {scheduleLink}
                  </Cluster>
                ) : (
                  submitButton
                )}
                <p
                  className={cx(styles.echo, error && styles.statusError)}
                  id={statusId}
                  role="status"
                  aria-live="polite"
                >
                  {status || echo}
                </p>
              </Layout>
            </div>
          </Layout>
          <TurnstileWidget ref={turnstile} />
          {hiddenContext}
          {submissionContext}
        </form>
      );
    }

    if (dress.kind === 'card') {
      /* The promise beside the send, and the live region a send's status takes over. */
      const reply = (
        /* A div, not a p: the promise is a Cluster (a div), which a paragraph cannot contain. */
        <div
          className={cx(styles.dressReply, error && styles.statusError)}
          id={statusId}
          role="status"
          aria-live="polite"
        >
          {status ? (
            status
          ) : (salesCard ? salesCopy?.reply : dress.reply) ? (
            <Cluster nowrap colGap="tight" align="center">
              <span className={styles.dressReplyMark}>
                <Icon name="bolt-circle" />
              </span>
              <span className={styles.dressReplyText}>
                {salesCard ? salesCopy?.reply : dress.reply}
              </span>
            </Cluster>
          ) : null}
          {heard}
        </div>
      );
      const after = dress.writeTo || dress.note;
      const cardWork = asksWork
        ? renderField(work, { visibleLabel: true, placeholder: null, look: 'fill' })
        : null;
      const nameField =
        salesCard || dress.name
          ? renderField(name, { visibleLabel: true, placeholder: null, look: 'fill' })
          : null;
      const emailField = renderField(
        dress.emailLabel && !salesCard ? { ...email, label: dress.emailLabel } : email,
        { visibleLabel: true, placeholder: null, look: 'fill' },
      );
      /* In the overlay the form stands beside its intent's words (EnquiryOverlay). */
      const overlay = props.inSheet && salesCopy ? intentCopy : undefined;
      const card = (
        <form {...formAttrs}>
          <Layout rowGap="block" fillFirst={props.inSheet}>
            {formHead}
            <Layout rowGap="text">
              {dress.intent ? renderChoiceGroup(dress.intent, 'intent') : null}
              {dress.role ? (
                <FieldGroup id={idFor('role')} label={dress.role.question} visibleLabel>
                  <Input
                    as="select"
                    id={idFor('role')}
                    name="role"
                    appearance="fill"
                    scale={props.fieldScale === 'lg' ? 'lg' : 'md'}
                    options={dress.role.options.map((option) => ({
                      value: option.value,
                      label: option.label,
                    }))}
                    value={roleValue}
                    disabled={submitting}
                    indicator={<Icon name="alt-arrow-down" />}
                    check={<Icon name="chrome-check" />}
                    onValueChange={setRoleValue}
                  />
                </FieldGroup>
              ) : null}
              {overlay ? (
                <Layout columns={{ lg: 2 }} colGap="text" rowGap="text">
                  {nameField}
                  {emailField}
                </Layout>
              ) : (
                <>
                  {nameField}
                  {dress.order === 'work-first' && !salesCard ? cardWork : null}
                  {emailField}
                </>
              )}
              {/* The spec's order: the website before the message (§ 2). */}
              {salesCard
                ? renderField(urlField, { visibleLabel: true, placeholder: null, look: 'fill' })
                : null}
              {phone
                ? renderField(phone, {
                    visibleLabel: true,
                    placeholder: null,
                    look: 'fill',
                  })
                : null}
              {dress.order === 'work-first' && !salesCard ? null : cardWork}
              {salesCard
                ? null
                : urlRequired
                  ? renderField(urlField, {
                      visibleLabel: true,
                      placeholder: null,
                      look: 'fill',
                    })
                  : (props.variant === undefined || props.variant === 'enquiry') &&
                      props.asksUrl === false
                    ? null
                    : renderDressedUrl('fill', true)}
              {salesCard && salesCopy ? ndaControl(salesCopy) : null}
            </Layout>
            {props.inSheet ? (
              /* The overlay's foot: the reply line over a full-width send, beside it from 1024. It stays
                 at the foot while the fields scroll under it. */
              <div className={cx(styles.dressFoot, styles.sheetFoot)} ref={sheetFootRef}>
                <Layout columns={{ lg: [1, 'auto'] }} colGap="text" rowGap="text" align="center">
                  {reply}
                  {submitButton}
                </Layout>
              </div>
            ) : (
              <div className={styles.dressFoot}>
                {/* The send with the promise beside it where the row holds both, wrapping under on a
                  narrow box (owner, 1 Dec 2026, /contact: "move the we reply line inline with the
                  button"), then the closing line. In the outline box that line takes a hairline of its
                  own (owner, 19 Nov 2026: "add another divider with the nda line"). */}
                <Layout rowGap="text">
                  <Cluster colGap="block" rowGap="text" align="center">
                    {submitButton}
                    {scheduleLink}
                    {reply}
                  </Cluster>
                  {after ? (
                    <p
                      className={cx(
                        styles.dressLine,
                        props.frame === 'outline' && styles.dressLineRuled,
                      )}
                    >
                      {restLine}
                    </p>
                  ) : null}
                </Layout>
              </div>
            )}
          </Layout>
          <TurnstileWidget ref={turnstile} />
          {hiddenContext}
          {submissionContext}
        </form>
      );
      return overlay && salesCopy ? (
        <OverlaySplit
          ref={overlayRef}
          grow="main"
          aside={<OverlayAside words={overlay} proof={salesCopy.proof} />}
        >
          {card}
        </OverlaySplit>
      ) : (
        card
      );
    }

    return (
      <form {...formAttrs}>
        <Layout rowGap="block">
          {formHead}
          <Cluster nowrap colGap="text" align="start">
            {/* Decorative: the name beside it says who this is. */}
            <img
              className={styles.portrait}
              src={dress.from.portrait}
              alt=""
              width={88}
              height={88}
              loading="lazy"
              decoding="async"
            />
            <Layout rowGap="tight">
              <Cluster colGap="tight" align="baseline">
                <span className={styles.fromName}>{dress.from.name}</span>
                <span className={styles.fromRole}>{dress.from.role}</span>
              </Cluster>
              <p className={styles.bubble} id={noteId}>
                {dress.note}
              </p>
            </Layout>
          </Cluster>
          {/* The note answered first: the chips under the bubble, set in to the bubble's edge from
              768 and flush on a phone. The bubble asks the question, so it describes the group. */}
          {dress.needs ? (
            <div className={styles.replies}>
              {renderChoiceGroup(dress.needs, 'needs', { shown: false, describedBy: noteId })}
            </div>
          ) : null}
          <div className={styles.composer}>
            <div className={styles.composerMain}>
              {renderField(work, {
                placeholder:
                  pickedPrompt ?? (dress.prompt ? `${work.label} ${dress.prompt}` : work.label),
                look: 'bare',
              })}
            </div>
            {/* Name · Email · Link (19 Oct 2026: the name is required). Three across where the
                composer is the full column (768–1023) or the wide panel (1440); one per row in
                the island’s narrower form track between, where three would leave each ~85. The
                email cell is the widest (4 : 5 : 4): its cue is the longest. */}
            <Layout
              columns={
                phone
                  ? { base: 1, md: 2, lg: 1, xl: 2 }
                  : { base: 1, md: [4, 5, 4], lg: 1, xl: [4, 5, 4] }
              }
            >
              <div className={styles.composerCell}>
                <Layout rowGap="inline">
                  <span className={styles.composerKey} aria-hidden="true">
                    Your name
                  </span>
                  {renderField(name, { placeholder: 'Name', look: 'bare' })}
                </Layout>
              </div>
              <div className={styles.composerCell}>
                <Layout rowGap="inline">
                  <span className={styles.composerKey} aria-hidden="true">
                    Your email
                  </span>
                  {renderField(email, { placeholder: 'you@company.com', look: 'bare' })}
                </Layout>
              </div>
              {phone ? (
                <div className={styles.composerCell}>
                  <Layout rowGap="inline">
                    <span className={styles.composerKey} aria-hidden="true">
                      {phone.optional ? 'Phone · optional' : 'Phone'}
                    </span>
                    {renderField(phone, { placeholder: 'Phone', look: 'bare' })}
                  </Layout>
                </div>
              ) : null}
              <div className={styles.composerCell}>
                <Layout rowGap="inline">
                  <span className={styles.composerKey} aria-hidden="true">
                    Link · optional
                  </span>
                  {renderDressedUrl('bare', false, 'https://')}
                </Layout>
              </div>
            </Layout>
            <div className={styles.composerFoot}>
              <Cluster justify="between" align="center" colGap="block" rowGap="text">
                {line}
                {submitButton}
              </Cluster>
            </div>
          </div>
        </Layout>
        <TurnstileWidget ref={turnstile} />
        {hiddenContext}
        {submissionContext}
      </form>
    );
  }

  return (
    <form
      data-hs-do-not-collect="true"
      data-form-type={formType}
      className={cx(styles.form, bounds)}
      action={props.action}
      method="post"
      noValidate
      aria-labelledby={formHead ? headId : undefined}
      aria-label={
        formHead
          ? undefined
          : (props.label ??
            (variant === 'audit'
              ? 'Request a free audit'
              : variant === 'contact'
                ? 'Contact Tcules'
                : 'Send an enquiry'))
      }
      aria-busy={submitting || undefined}
      onSubmit={handleSubmit}
      onFocus={(event) => {
        trackStart(event);
        revealField(event);
      }}
      onInput={(event) => saveDraft(event.currentTarget)}
      ref={formRef}
    >
      {/* Compact by nesting (r7-form): the fields are one group at `text` — with no labels and no
          reserved message lines, field to field is the 16 between two controls — and the actions
          sit a `block` below that group, so the submit reads as the end of the form and not as one
          more field. A message, when there is one, opens its own `tight` under its field. */}
      <Layout rowGap="block">
        {formHead}
        <Layout rowGap="text">{rows.map(renderRow)}</Layout>
        {actions}
      </Layout>

      <TurnstileWidget ref={turnstile} />
      {hiddenContext}
      {submissionContext}
    </form>
  );
}

'use client';

import type { CSSProperties, FocusEvent, FormEvent, ReactNode } from 'react';
import {
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from 'react';

import {
  Button,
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
  daysSince,
  type FormType,
  intentOf,
  pressedCtaRecently,
  recentCtaId,
  track,
  withIntent,
} from '@/lib/analytics';
import { submitProtectedForm } from '@/lib/client-contact-submit';
import { cx } from '@/lib/cx';
import { suggestEmail } from '@/lib/email-suggest';
import { FORMS_MOCKED, mockSubmit } from '@/lib/form-mock';
import { HEARD_ABOUT } from '@/lib/heard-about';
import { loadPhoneKit, type PhoneKit } from '@/lib/phone';
import { guessRegion } from '@/lib/phone-region';
import {
  clearDraft,
  type Draft,
  firstOnPage,
  markSent,
  readDraft,
  subscribeDraft,
  useSent,
  writeDraft,
} from '@/lib/form-store';
import { PRESS_EVENT, type PressEventDetail, readEntry } from '@/lib/enquiry-entry';
import { ENQUIRY_ROLE_ATTRIBUTE } from '@/lib/enquiry-pick';
import { ENDPOINTS, ROUTES } from '@/lib/routes';

import styles from './EnquiryForm.module.css';
import { registerPageForm } from './page-form';
import { SentTray } from './SentTray';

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

/* Journey 2's dates, in the site's British English: "27 Nov" on the card and the tag, "Monday 30
   November" for the reply. Read in the browser only, so the server never formats them. */
/* Written out by hand rather than by Intl, whose en-GB output gains a comma after the weekday in
   some browsers: the site's British form, day before month, no comma ("Tuesday 1 December"). */
const MONTHS = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];
const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const DAY_MONTH = {
  format: (at: number) => {
    const day = new Date(at);
    return `${day.getDate()} ${(MONTHS[day.getMonth()] ?? '').slice(0, 3)}`;
  },
};
const LONG_DAY = {
  format: (at: number) => {
    const day = new Date(at);
    return `${WEEKDAYS[day.getDay()]} ${day.getDate()} ${MONTHS[day.getMonth()]}`;
  },
};

/**
 * Fit a sent or already-sent view to the form's height (F.4): its drawing gives up height first,
 * down to its floor, so a shorter form keeps its card's size. Below its floor the drawing steps out;
 * only if the words alone still do not fit does the view run taller.
 */
function fitSentArt(view: HTMLElement, art: HTMLElement, block: number) {
  view.style.setProperty('--enq-sent-block', `${block}px`);
  const style = getComputedStyle(view);
  const full = parseFloat(style.getPropertyValue('--enq-sent-art-block'));
  const floor = parseFloat(style.getPropertyValue('--enq-sent-art-floor'));
  view.style.removeProperty('--enq-sent-art-fit');
  art.hidden = false;
  const rest = view.scrollHeight - art.offsetHeight;
  const room = Math.min(full, block - rest);
  art.hidden = room < floor;
  view.style.setProperty('--enq-sent-art-fit', `${Math.max(floor, room)}px`);
}

/** How long the sent view asks "How did you hear about us?" (owner, 30 Nov 2026): one timer. When
    it ends the picks are recorded, once, and the question gives way. A reader who leaves sooner has
    their picks recorded as they go. */
const ASK_FOR = 20_000;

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
   * Asks for a phone number: optional on a sales form, required on an application, never on the
   * privacy request. Off by default: Jatin ruled no phone on the forms (3 Dec 2026;
   * decisions/2026-12-03-forms-ask-no-phone). The field and its country-aware entry
   * (decisions/2026-12-02-phone-field-reads-like-the-country) stay built behind this switch, shown on
   * /design/enquiry-form, so turning it back on is one prop. The contact set carries its own.
   */
  asksPhone?: boolean;
  /**
   * Opens on the sent view, as if this form had just been sent (F.4): the specimen's state, and the
   * way a later visit will show a send the browser remembers (Journey 2, once designed). Nothing is
   * posted from it, the follow-up answers included.
   */
  showSent?: boolean;
  /**
   * Drawn inside the phone's bottom sheet (F.5, the locked bottom-sheet boards): the reply line over a
   * full-width send in a foot that stays at the sheet's foot while the fields scroll, and the sent
   * view and the already-sent card at their own height (the sheet may change height; the page's card
   * may not). A sheet's form never registers as the page's form.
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

/** Whether the rest of an address after `https://` makes a link: a host with a dot in it. */
function validLink(value: string): boolean {
  try {
    const url = new URL(normaliseUrl(value));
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
    /* The control and its message group at `tight`, but ONLY while there is a message: an empty
       message row is mounted (it is the live region) and must cost nothing, so with no message the
       group states no row gap and the empty row is zero tall. A visible label always opens a
       `tight` above its control. */
    <Layout
      rowGap={message || visibleLabel || suggestion ? 'tight' : undefined}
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
      {hint ? (
        <p className={styles.hint} id={hint.id}>
          {hint.text}
        </p>
      ) : null}
      {children}
      {messageRow}
    </Layout>
  );
}

/** A field's message for its current value: empty, malformed, or none. Submit sets it; editing only clears it. */
function messageFor(spec: FieldSpec, control: HTMLInputElement | HTMLTextAreaElement): string {
  if (control.value.trim() === '') return spec.empty;
  if (spec.type === 'url') return validLink(control.value) ? '' : 'Enter a valid link';
  if (control instanceof HTMLInputElement && control.validity.typeMismatch)
    return 'Enter a valid email';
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
  /* The enquiry just sent and its one-time key: the sent view's answers join it (F.4). */
  const sentEnquiry = useRef<{ documentId: string; token: string } | undefined>(undefined);
  const sentArt = useRef<HTMLSpanElement>(null);
  /* The sent view's question has had its time (ASK_FOR) and given way to "Send another". */
  const [askDone, setAskDone] = useState(false);
  /* Whether the sent view asks its question: only when the answers have an enquiry to join. */
  const [asksHeard, setAsksHeard] = useState(false);
  /* The answers wait for the question's timer (ASK_FOR): the latest set replaces anything still
     waiting, and goes when the timer ends, or at once when the page is left. A beacon outlives the page; where it is refused, a keepalive fetch does the same job. Best
     effort: the enquiry has already gone, so a lost answer is silent. */
  const followUpWaiting = useRef<FormData | null>(null);
  const followUpFlush = useRef<() => void>(() => undefined);
  useEffect(() => {
    function flush() {
      const body = followUpWaiting.current;
      if (!body) return;
      followUpWaiting.current = null;
      if (FORMS_MOCKED) {
        console.info(
          '[forms mock] follow-up',
          Object.fromEntries(body),
          body.getAll('heard_about'),
        );
        return;
      }
      if (navigator.sendBeacon?.(ENDPOINTS.enquiryFollowUp, body)) return;
      void fetch(ENDPOINTS.enquiryFollowUp, { method: 'POST', body, keepalive: true }).catch(
        () => undefined,
      );
    }
    window.addEventListener('pagehide', flush);
    followUpFlush.current = flush;
    return () => {
      window.removeEventListener('pagehide', flush);
      flush();
    };
  }, []);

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
  /* The page's sales form registers itself for the phone's bottom sheet to draw the same form (F.5).
     Once per mount: a page's form does not change its props while the page is open. */
  useEffect(() => {
    if (formType !== 'sales' || props.inSheet || props.showSent) return;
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
  const [pressedCta, setPressedCta] = useState<string | undefined>(() =>
    props.inSheet ? recentCtaId() : undefined,
  );
  const ctaId = pressedCta ?? entryCta;
  const entryRoute = entryFrom;
  useEffect(() => {
    if (formType !== 'sales') return;
    function onPress(event: Event) {
      setPressedCta((event as CustomEvent<PressEventDetail>).detail.ctaId);
    }
    window.addEventListener(PRESS_EVENT, onPress);
    return () => window.removeEventListener(PRESS_EVENT, onPress);
  }, [formType]);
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
      field_name: control.name,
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
  const draftKey = formType;

  const rememberedSales = useSent('sales');
  const remembered = formType === 'sales' && !props.showSent ? rememberedSales : undefined;
  const [pressedAgain, setPressedAgain] = useState(0);
  const writingAgain = Boolean(remembered && pressedAgain === remembered.sentAt);
  const showAlready =
    Boolean(remembered) &&
    !writingAgain &&
    lifecycle !== 'success' &&
    lifecycle !== 'submitting';
  /* Observed again whenever the form itself comes back: the already-sent card stands in its place
     until "Send another enquiry" (F.11), and that card has its own event below. */
  useEffect(() => {
    const form = formRef.current;
    if (!form || typeof IntersectionObserver === 'undefined') return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (!entries.some((entry) => entry.isIntersecting)) return;
        observer.disconnect();
        /* One view per form type per page, whichever placement the reader saw first. */
        if (!firstOnPage(`form_view:${formType}`)) return;
        track('form_view', {
          form_type: formType,
          page: window.location.pathname,
          trigger: writingAgain
            ? 'send_another'
            : pressedCtaRecently()
              ? 'cta'
              : 'scroll',
          ...withIntent(intentOf(formRef.current)),
        });
      },
      { threshold: 0.5 },
    );
    observer.observe(form);
    return () => observer.disconnect();
    // `writingAgain` is read as the view happens; the form's return is what re-observes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [formType, showAlready]);
  /* The head script's mark (lib/form-store SENT_EARLY_SCRIPT) holds a sales form invisible until
     the browser's answer is in; this is the commit where it is, so the mark goes before paint. */
  const hydrated = useSyncExternalStore(
    subscribeNever,
    () => true,
    () => false,
  );
  useLayoutEffect(() => {
    if (hydrated && formType === 'sales')
      document.documentElement.removeAttribute('data-sales-sent');
  }, [hydrated, formType]);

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
  }, [draftKey, instanceId, showAlready]);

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

  /* The sent view fits the form's height (F.4): the drawing gives up height first, down to its
     floor, so a shorter form (the contact set, a phone's wrapped chips) keeps its card's size. Below
     its floor the drawing steps out altogether; only if the words and the question alone still do
     not fit does the view run taller. Refitted on resize. */
  useLayoutEffect(() => {
    const view = successRef.current;
    const art = sentArt.current;
    if (lifecycle !== 'success' || !sentBlock || !view || !art) return;
    const fit = () => fitSentArt(view, art, sentBlock);
    fit();
    window.addEventListener('resize', fit);
    return () => window.removeEventListener('resize', fit);
  }, [lifecycle, sentBlock, askDone]);

  /* The question's one timer on the sent view (sales): when it ends, the picks are recorded and the
     question gives way. */
  useEffect(() => {
    if (lifecycle !== 'success' || formType !== 'sales' || askDone) return;
    const timer = window.setTimeout(() => {
      followUpFlush.current();
      setAskDone(true);
    }, ASK_FOR);
    return () => window.clearTimeout(timer);
  }, [lifecycle, formType, askDone]);

  /* Journey 2 (F.4): a sales enquiry this browser still remembers as sent opens on the
     already-sent card (board 1 on the canvas) instead of the empty form. "Send another enquiry"
     brings the form back, its name and email filled from the send, with a quiet tag beside the
     button saying when the last one went (board 2). It always starts on the card: a refresh or
     another page shows the card again (owner, 30 Nov 2026). */
  /* The form's height at rest, kept up to date while it shows, so the card keeps it when the
     already-sent card takes its place. */
  const restingBlockRef = useRef(0);
  const alreadyRef = useRef<HTMLDivElement>(null);
  const alreadyArt = useRef<HTMLSpanElement>(null);
  useLayoutEffect(() => {
    if (formRef.current) restingBlockRef.current = formRef.current.offsetHeight;
  });
  useLayoutEffect(() => {
    const view = alreadyRef.current;
    const art = alreadyArt.current;
    const block = restingBlockRef.current;
    if (!showAlready || props.inSheet || !view || !art || !block) return;
    const fit = () => fitSentArt(view, art, block);
    fit();
    window.addEventListener('resize', fit);
    return () => window.removeEventListener('resize', fit);
    // A sheet never holds a height, so its flag needs no dependency.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [showAlready]);
  /* The already-sent card seen (F.11): at least half in view, once per form type per page, like the
     form's own view. */
  const rememberedAt = remembered?.sentAt;
  useEffect(() => {
    const view = alreadyRef.current;
    if (!showAlready || !view || rememberedAt === undefined) return;
    if (typeof IntersectionObserver === 'undefined') return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (!entries.some((entry) => entry.isIntersecting)) return;
        observer.disconnect();
        if (!firstOnPage(`already_sent_view:${formType}`)) return;
        track('already_sent_view', {
          form_type: formType,
          page: window.location.pathname,
          placement,
          days_since_sent: daysSince(rememberedAt),
        });
      },
      { threshold: 0.5 },
    );
    observer.observe(view);
    return () => observer.disconnect();
    // The placement is fixed for a mount.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [showAlready, rememberedAt, formType]);
  function sendAnother() {
    track('send_another', {
      form_type: formType,
      page: window.location.pathname,
      placement,
      from: lifecycle === 'success' ? 'sent' : 'already_sent',
    });
    /* From the sent view too: its answers go, and the form comes back as the send-again form. */
    followUpFlush.current();
    setAskDone(false);
    if (lifecycle === 'success') setLifecycle('idle');
    if (remembered) setPressedAgain(remembered.sentAt);
  }
  /* The name and email of the remembered send go into the form as a draft (once, if nothing is typed
     yet), and focus lands on the first field still empty, so a keyboard reader writes on at once. */
  const contactName = remembered?.contact?.name ?? '';
  const contactEmail = remembered?.contact?.email ?? '';
  useEffect(() => {
    if (!writingAgain || readDraft(draftKey) || (!contactName && !contactEmail)) return;
    writeDraft(
      draftKey,
      {
        ...(contactName ? { name: [contactName] } : {}),
        ...(contactEmail ? { email: [contactEmail] } : {}),
      },
      'again',
    );
  }, [writingAgain, contactName, contactEmail, draftKey]);
  useEffect(() => {
    if (!pressedAgain) return;
    const empty = Array.from(
      formRef.current?.querySelectorAll<HTMLInputElement | HTMLTextAreaElement>(
        'input:not([type=hidden]):not([type=checkbox]):not([type=radio]), textarea',
      ) ?? [],
    ).find((control) => control.value === '');
    empty?.focus({ preventScroll: true });
  }, [pressedAgain]);

  function setMessage(field: keyof FieldMessages, message: string) {
    setMessages((current) => ({ ...current, [field]: message }));
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submissionInFlight.current) return;
    /* The engagement as the send leaves, for the send's events (F.11). */
    const intent = intentOf(event.currentTarget);
    track('form_submit_attempt', { form_type: formType, ...withIntent(intent) });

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
        field_names: validated.filter((spec) => next[spec.key]).map((spec) => spec.name),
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
        /* Sent: the draft goes for every placement, and the browser remembers the send for the
           type's own time (lib/form-sent). Privacy requests are not remembered. */
        clearDraft(draftKey);
        sentEnquiry.current = response.followUp;
        setAsksHeard(Boolean(response.followUp));
        /* A sheet changes height to fit; only the page's card keeps the form's (F.4, F.5). */
        setSentBlock(props.inSheet ? 0 : restingBlock);
        /* A specimen's form (it posts to the design endpoint) is never remembered as a send, so
           opening /design pages does not put the visitor's own browser into Journey 2. */
        const specimen = props.action.startsWith(ENDPOINTS.enquiryDesign);
        if ((formType === 'sales' || formType === 'careers') && !specimen) {
          const field = (name: string) => {
            const value = body.get(name);
            return typeof value === 'string' ? value : undefined;
          };
          markSent(
            formType,
            formType === 'sales' ? { name: field('name'), email: field('email') } : undefined,
          );
        }
      }
      /* Counted once per submission (F.1), however many placements of the form are on the page. */
      if (response.ok && firstOnPage(`submission_accepted:${submissionId}`)) {
        const accepted = {
          form_type: formType,
          page: window.location.pathname,
          placement,
          ...(ctaId ? { cta_id: ctaId } : {}),
          ...withIntent(intent),
        };
        track('submission_accepted', accepted);
        const conversion = conversionFor(formType);
        if (conversion) track(conversion, accepted);
      }
      if (response.verificationError) setVerificationError(response.verificationError);
      setLifecycle(response.ok ? 'success' : 'error');
    } catch {
      setLifecycle('error');
    } finally {
      submissionInFlight.current = false;
    }
  }

  /* The rows, in order. A row is one field or a PAIR side by side: compact pairs name and email,
     contact pairs name with company and email with phone (cmp-form final round — stacked one per
     row, the five-field set was 1021 tall and ran past the fold). A pair sits side by side wherever
     the form's own width holds two 192px tracks (`fit`, `xs`) and stacks where it does not, so the
     form decides from its track, not from the viewport. The optional link field is a row of its
     own at the end of the enquiry and audit sets. */
  /* The free-text question, in the page's wording where the enquiry set names one. */
  const work: FieldSpec =
    (props.variant === undefined || props.variant === 'enquiry') && props.workLabel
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
  const urlField = FIELD.url(urlLabel);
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

  /* The required fields a send checks, in the order they render, so focus lands on the FIRST
     failing field on the page. The plain sets read their rows; the dresses that add a name state
     their own order: the chip form's name and email come before its message, the composer's
     message comes before its details. */
  const validated: readonly FieldSpec[] =
    dress?.kind === 'choice'
      ? [FIELD.name('name'), FIELD.email('email'), ...(phone ? [phone] : []), work]
      : dress?.kind === 'card' && (dress.name || dress.order === 'work-first')
        ? [
            ...(dress.name ? [FIELD.name('name')] : []),
            ...(dress.order === 'work-first' && asksWork ? [work] : []),
            FIELD.email('email'),
            ...(phone ? [phone] : []),
            ...(dress.order !== 'work-first' && asksWork ? [work] : []),
            ...(urlRequired ? [urlField] : []),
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
      'aria-describedby': messageId,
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

  /* "Something new to tell us?" and the way to write again: the already-sent card's foot, and the
     sent view's once its question has had its time. */
  /* "Done", in a sheet: it closes the sheet, under a hairline at the view's foot (the locked sent
     sheet). */
  const doneFoot = props.onDone ? (
    <div className={cx(styles.sentAsk, props.inSheet && styles.sheetEnd)}>
      <Button
        type="button"
        emphasis="solid"
        tone="primary"
        size="md"
        block="until-md"
        onClick={props.onDone}
      >
        Done
      </Button>
    </div>
  ) : null;

  const sendAnotherFoot = (
    <div className={cx(styles.sentAsk, askDone && styles.sentSwap)}>
      <Layout rowGap="text" justifyItems="center">
        <Cluster colGap="tight" rowGap="inline" align="baseline" justify="center">
          <span className={styles.labelVisible}>Something new to tell us?</span>
          <span className={styles.labelAside}>It reaches us as a new enquiry.</span>
        </Cluster>
        <Button type="button" emphasis="outline" tone="primary" size="md" onClick={sendAnother}>
          Send another enquiry
        </Button>
      </Layout>
    </div>
  );

  /* The sales sent view (F.4, "Sent · Into the tray" on the Enquiry Sent State canvas, picked 30 Nov
     2026): the drawing of the card sliding into the tray, "Enquiry received" and when we reply,
     centred in the space above the one optional question, "How did you hear about us?", whose picks
     join the enquiry just sent. It keeps the form's height, so the card never changes size, and its
     copy is the screen's own: plain, no thanks, no name, no steps (owner, 27 Nov 2026). */
  if (lifecycle === 'success' && formType === 'sales') {
    const asks = asksHeard || props.showSent;
    const heardId = idFor('heard');
    return (
      <div
        className={cx(styles.sent, bounds)}
        role="status"
        aria-live="polite"
        tabIndex={-1}
        ref={successRef}
        style={
          sentBlock ? ({ '--enq-sent-block': `${sentBlock}px` } as CSSProperties) : undefined
        }
      >
        <Layout rowGap="block" fillFirst align="center" className={styles.sentStack}>
          <Layout rowGap="block" justifyItems="center">
            <span className={styles.sentArt} ref={sentArt}>
              <SentTray />
            </span>
            <Layout rowGap="tight" justifyItems="center">
              <h3 className={styles.sentHeading}>Enquiry received</h3>
              <p className={styles.sentBody}>
                We&rsquo;ll get back to you within one business day.
              </p>
            </Layout>
          </Layout>
          {askDone ? (
            sendAnotherFoot
          ) : asks ? (
            <fieldset
              className={cx(styles.group, styles.sentAsk, styles.sentTimed)}
              aria-labelledby={heardId}
              style={{ '--enq-ask-for': `${ASK_FOR}ms` } as CSSProperties}
            >
              {/* The question's timer, shown (owner, 30 Nov 2026): a blue line along the hairline
                  above it, shrinking back right to left over ASK_FOR, a plain countdown. When it is empty the picks go and the question gives way. */}
              <span className={styles.sentTimer} aria-hidden="true" />
              <Layout rowGap="text" justifyItems="center">
                <Cluster colGap="tight" rowGap="inline" align="baseline" justify="center">
                  <span id={heardId} className={styles.labelVisible}>
                    How did you hear about us?
                  </span>
                  <span className={styles.labelAside}>Optional, pick any</span>
                </Cluster>
                <Cluster colGap="tight" rowGap="tight" justify="center">
                  {HEARD_ABOUT.map((option) => (
                    <Chip
                      key={option.value}
                      type="checkbox"
                      name="heard_about"
                      value={option.value}
                      onChange={(event) => {
                        const enquiry = sentEnquiry.current;
                        if (!enquiry) return;
                        const group = event.currentTarget.closest('fieldset');
                        const body = new FormData();
                        body.set('documentId', enquiry.documentId);
                        body.set('token', enquiry.token);
                        for (const input of Array.from(
                          group?.querySelectorAll<HTMLInputElement>('input:checked') ?? [],
                        ))
                          body.append('heard_about', input.value);
                        /* Held until the question's timer ends, or the reader leaves. */
                        followUpWaiting.current = body;
                      }}
                    >
                      {option.label}
                    </Chip>
                  ))}
                </Cluster>
              </Layout>
            </fieldset>
          ) : null}
          {doneFoot}
        </Layout>
      </div>
    );
  }

  if (showAlready && remembered) {
    return (
      <div className={cx(styles.sent, bounds)} ref={alreadyRef}>
        <Layout rowGap="block" fillFirst align="center" className={styles.sentStack}>
          <Layout rowGap="block" justifyItems="center">
            <span className={styles.sentArt} ref={alreadyArt}>
              <SentTray still />
            </span>
            <Layout rowGap="tight" justifyItems="center">
              <h3 className={styles.sentHeading}>
                Enquiry received on {DAY_MONTH.format(remembered.sentAt)}
              </h3>
              <p className={styles.sentBody}>
                We&rsquo;ll get back to you by the end of {LONG_DAY.format(remembered.until)}.
              </p>
            </Layout>
          </Layout>
          {sendAnotherFoot}
          {doneFoot}
        </Layout>
      </div>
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
      ? verificationError || 'That did not send. Your answers are still here — try again.'
      : lifecycle === 'invalid' && invalidCount > 0
        ? invalidCount === 1
          ? 'One answer needs a look before this can send'
          : `${invalidCount} answers need a look before this can send`
        : '';

  const submitLabel =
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
            Sending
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
    const email = FIELD.email('email');
    const name = FIELD.name('name');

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
          ) : dress.reply ? (
            <Cluster nowrap colGap="tight" align="center">
              <span className={styles.dressReplyMark}>
                <Icon name="bolt-circle" />
              </span>
              <span className={styles.dressReplyText}>{dress.reply}</span>
            </Cluster>
          ) : null}
          {heard}
        </div>
      );
      const after = dress.writeTo || dress.note;
      const cardWork = asksWork
        ? renderField(work, { visibleLabel: true, placeholder: null, look: 'fill' })
        : null;
      return (
        <form {...formAttrs}>
          <Layout rowGap="block">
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
              {dress.name
                ? renderField(name, { visibleLabel: true, placeholder: null, look: 'fill' })
                : null}
              {dress.order === 'work-first' ? cardWork : null}
              {renderField(dress.emailLabel ? { ...email, label: dress.emailLabel } : email, {
                visibleLabel: true,
                placeholder: null,
                look: 'fill',
              })}
              {phone
                ? renderField(phone, {
                    visibleLabel: true,
                    placeholder: null,
                    look: 'fill',
                  })
                : null}
              {dress.order === 'work-first' ? null : cardWork}
              {urlRequired
                ? renderField(urlField, { visibleLabel: true, placeholder: null, look: 'fill' })
                : (props.variant === undefined || props.variant === 'enquiry') &&
                    props.asksUrl === false
                  ? null
                  : renderDressedUrl('fill', true)}
            </Layout>
            {props.inSheet ? (
              /* The sheet's foot (the locked sheet): the reply line over the full-width send. It
                 stays at the sheet's foot while the fields scroll under it. */
              <div className={cx(styles.dressFoot, styles.sheetFoot)} ref={sheetFootRef}>
                <Layout rowGap="text">
                  {reply}
                  {submitButton}
                  {after ? <p className={styles.dressLine}>{restLine}</p> : null}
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

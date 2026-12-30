import type { EnquiryCopy } from '../types';

/*
 * The enquiry's words as Jatin's spec gives them (docs/research/enquiry-spec-2026-12-19.md § 2–3),
 * word for word. The CMS's `enquirySetting` is seeded with the same copy and is what the site reads;
 * these stand in, field by field, only where the CMS leaves one empty or cannot be reached, so a
 * missing entry never shows an empty label. Booking is not in this release, so the review receipt
 * uses the spec's "no calendar" line.
 */
export const ENQUIRY_COPY_DEFAULTS: EnquiryCopy = {
  intents: {
    review: {
      heading: 'Work with us before you hire us.',
      lead: 'Get a free product review with the senior designer who would lead your project. Take away a written recommendation, even if you decide to do the work yourself.',
      compact:
        'Get a senior designer’s opinion and a written recommendation you can take back to your team.',
      messageLabel: 'What are you working on?',
      hint: 'A sentence or two is enough.',
      submit: 'Book a free product review',
      receiptHeading: 'We’ve received your review request.',
      receiptBody: 'We’ll email you within one business day to arrange a time.',
    },
    capacity: {
      heading: 'What would you like a designer to take off your plate?',
      lead: 'We’ll suggest who could join your team, how much of their time you’d need and when they could start.',
      messageLabel: 'Where could your team use some help?',
      hint: 'A project, a deadline or a gap in the team is enough.',
      submit: 'Discuss design capacity',
      receiptHeading: 'We’ve received your request for design support.',
      receiptBody: 'We’ll email you at {{email}} within one business day about availability.',
    },
    quote: {
      heading: 'What would you like us to price?',
      lead: 'Tell us what needs to be ready. We’ll clarify the scope, cost and dates with you before work begins.',
      messageLabel: 'What should we include in the quote?',
      hint: 'A rough outline is fine.',
      submit: 'Request a project quote',
      receiptHeading: 'We’ve received your quote request.',
      receiptBody:
        'We’ll email you at {{email}} within one business day to clarify the scope.',
    },
    unsure: {
      heading: 'What prompted you to get in touch?',
      lead: 'Tell us what’s happening. We’ll suggest where to start.',
      messageLabel: 'What are you trying to work out?',
      hint: 'One line is enough.',
      submit: 'Send enquiry',
      receiptHeading: 'Thanks for getting in touch.',
      receiptBody:
        'We’ll email you at {{email}} within one business day with a suggested next step.',
    },
  },
  reply: 'We’ll reply within one business day.',
  proof: {
    projects: '90+ projects',
    countries: '19 countries',
    rating: '4.8 on Clutch',
    ratingUrl: 'https://clutch.co/profile/tcules-saas-product-design-studio',
  },
  nda: {
    toggle: 'Need an NDA first?',
    note: 'Keep details private for now.',
    /* Stands in for the intent's hint: the message is still required (Jatin, 24 Dec 2026). */
    hint: 'One line is enough, nothing confidential.',
    submit: 'Request an NDA',
    receiptHeading: 'We’ve received your request.',
    receiptBody:
      'We’ll email you within one business day to arrange the NDA. Please keep product details private until it’s in place.',
  },
  neutral: {
    receiptHeading: 'We’ve received your enquiry.',
    receiptBody:
      'We’ll email you within one business day. There’s no need to share anything further for now.',
  },
  capacity: {
    question: 'When would you ideally like someone to start?',
    choices: [
      { value: 'asap', label: 'As soon as possible' },
      { value: 'month', label: 'Within a month' },
      { value: 'later', label: 'Later' },
    ],
    saved: 'Thanks, we’ve added that to your enquiry.',
    change: 'Change',
  },
  quote: {
    question: 'Already have a brief? Add a link to it.',
    hint: 'Only share a link you’re comfortable giving Tcules. You can also reply to our email.',
    add: 'Add link',
    saved: 'We’ve added the link to your request.',
    replace: 'Replace link',
    remove: 'Remove link',
  },
  startAnother: 'Start another enquiry',
  errors: {
    send: 'We couldn’t send your enquiry. Please try again or email hello@tcules.com.',
    update: 'Your enquiry is safe. We couldn’t save that extra detail. Try again or reply to our email.',
  },
};

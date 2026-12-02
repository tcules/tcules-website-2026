import { CASE_STUDY_SLUGS, ROUTES, caseStudyPath } from '@/lib/routes';
import type {
  ContactAsk,
  ContactSection,
  ContactProof,
} from '@/templates/CorpusPage/published-contact-model';

import { CLUTCH_RATING } from '../fixtures/ratings';

/**
 * STAND-IN (F.8, local review only, 1 Dec 2026). What the overhaul's Contact (Jatin's "9 · Contact"
 * board, design/overhaul `sources/overhaul/contact.ts`) carries and the CMS Contact Page cannot hold
 * yet: the hero's call sentence and rating, "What happens after you get in touch", the testimonials,
 * the free tools and the channels' hours note. Copy verbatim from the overhaul.
 *
 * Before any pull request, /ship-section moves each into Strapi (the steps, testimonials and tools
 * components added to the Contact Page's zone; the hero proof and hours note as fields) and this file
 * is deleted. Owner, 1 Dec 2026: "Fixture now, CMS later".
 *
 * Also at ship time (owner, 1 Dec 2026): CMS provisions for the new form, so the CMS's enquiry form
 * fields match what the F.4 sales form now draws (its sent view, already-sent card and heard-about
 * question replace the CMS's success heading, body and steps on every sales form).
 */

export const CONTACT_PROOF_STAND_IN: ContactProof = {
  note: 'Every project starts with a call with the senior product designer who would lead your work.',
  rating: {
    score: CLUTCH_RATING.score,
    platform: CLUTCH_RATING.platform,
    href: CLUTCH_RATING.href,
  },
};

/** The form's own head, the board's words (owner, 1 Dec 2026). In Strapi: the Contact CTA's heading
    and description, a text edit. */
export const CONTACT_FORM_HEAD_STAND_IN = {
  heading: 'Tell us about your project',
  lead: 'Anything from an idea to a product with years behind it.',
};

/**
 * Contact's engagement question and the line for everything else (owner, 2 Dec 2026;
 * decisions/2026-12-02-contact-is-a-sales-form). The values are the CMS's intent values; the words are
 * a first draft Jatin edits once the CMS holds them (the form's CMS provisions, at ship time).
 */
export const CONTACT_ASK_STAND_IN: ContactAsk = {
  question: 'What would you like to explore?',
  engagements: [
    { value: 'review', label: 'A free product review', submit: 'Book a free product review' },
    { value: 'capacity', label: 'Design capacity', submit: 'Add design capacity' },
    { value: 'quote', label: 'A fixed-price quote', submit: 'Ask for a quote' },
    { value: 'unsure', label: 'Not sure yet', submit: 'Send' },
  ],
  initial: 'unsure',
  elsewhere: 'Something else? Write to',
};

export const CONTACT_HOURS_NOTE_STAND_IN =
  'Most clients work several time zones away, so we agree shared working hours for each project.';

const STEPS = [
  {
    title: 'You send a few lines',
    body: "What you're working on and what should change. A link helps.",
  },
  {
    title: 'We arrange a call',
    body: 'We reply to set it up, sometimes with a question or two first.',
  },
  {
    title: 'We suggest where to start',
    body: 'Often a free product review of the part you choose. Stop there and you owe nothing.',
  },
  {
    title: 'You get a written proposal',
    body: 'The work, the people and the price, agreed before any paid work starts.',
  },
];

/** The bands before the channels: the steps, then the testimonials. */
export const CONTACT_BANDS_BEFORE_STAND_IN: ContactSection[] = [
  {
    key: 'stand-in-what-happens-next',
    type: 'steps',
    id: 'what-happens-next',
    heading: 'What happens after you get in touch',
    headingId: 'what-happens-next-heading',
    /* The board numbers the steps 01–04 over their titles. */
    steps: STEPS.map((step, i) => ({ ...step, eyebrow: String(i + 1).padStart(2, '0') })),
  },
  {
    key: 'stand-in-testimonials',
    type: 'testimonials',
    id: 'testimonials',
    heading: 'What clients say',
    headingId: 'testimonials-heading',
    presentation: 'wall',
    avatarPolicy: 'all_or_none',
    rating: {
      score: CLUTCH_RATING.score,
      platform: CLUTCH_RATING.platform,
      href: CLUTCH_RATING.href,
      mark: CLUTCH_RATING.mark,
      detail: 'Read the reviews',
    },
    items: [
      {
        id: 'doodle',
        quoteHtml:
          'Their research changed how we thought about scheduling across companies. The MVP was clearer because of it, and so was our roadmap.',
        name: 'Stephanie Leue',
        company: 'Doodle',
        rating: 5,
        link: { label: 'Read the Doodle case', href: caseStudyPath(CASE_STUDY_SLUGS.Doodle) },
      },
      {
        id: 'connectx',
        quoteHtml:
          "We didn't want another AI chat window. Tcules designed a dashboard where you ask a question and the digital twin of your building answers, with the right data and assets in view. They proved it in a working demo, then made it production-ready.",
        name: 'Pratik Ghoshal',
        role: 'CEO',
        company: 'ConnectX',
        rating: 5,
      },
      {
        id: 'primelis',
        quoteHtml:
          'For three years Tcules has designed every one of our products. They work like part of our product team, improving them continuously and helping us shape AI features our customers can check and trust.',
        name: 'Clément Contamine',
        role: 'CPO',
        company: 'Primelis',
        rating: 5,
      },
      {
        id: 'eden-ai',
        quoteHtml:
          'Eden AI gives developers one way into hundreds of AI models, so the product has to be easy to find your way around. Tcules understood that quickly. Our developers had specs they could build from, and our users told us they loved the new design without being asked.',
        name: 'Samy Melaine',
        role: 'Founder & CPTO',
        company: 'Eden AI',
        rating: 5,
        link: {
          label: 'Read the Eden AI case',
          href: caseStudyPath(CASE_STUDY_SLUGS['Eden AI']),
        },
      },
      {
        id: 'curamcare',
        quoteHtml:
          'Tcules started by asking our families and carers what got in their way, turned it into a clear product plan, then redesigned our web platform and both apps. Their developers built the frontend from those designs, so nothing got lost in the handover.',
        name: "Jody O'Neill",
        role: 'CEO & Co-founder',
        company: 'CuramCare',
        rating: 5,
      },
      {
        id: 'ringier',
        quoteHtml:
          'It was simply the most successful long-distance 3rd party collaboration I have seen. The company is on eye-level or above for the services they offer. Their staff were really good.',
        name: 'Roland Sailer',
        role: 'Director of Product',
        company: 'Ringier Media Switzerland',
        rating: 5,
      },
    ],
  },
];

/** The band after the questions: the free tools, as on the other studio pages. */
export const CONTACT_BANDS_AFTER_STAND_IN: ContactSection[] = [
  {
    key: 'stand-in-free-tools',
    type: 'tools',
    id: 'free-tools',
    heading: 'Free tools for product teams',
    headingId: 'free-tools-heading',
    lead: 'Work through your own product first. Bring what you find to a call, or keep it.',
    cards: [
      {
        title: 'How to choose a product design agency',
        body: 'Questions that test the fit before you sign.',
        link: {
          label: 'Read the free guide',
          href: `${ROUTES.guides}/how-to-choose-a-product-design-agency`,
        },
      },
      {
        title: 'How to use a UX audit',
        body: 'From the first question to a ranked list of fixes.',
        link: {
          label: 'Read the free guide',
          href: `${ROUTES.guides}/how-to-use-a-ux-product-audit`,
        },
      },
    ],
  },
];

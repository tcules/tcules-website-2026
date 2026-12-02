import type { IslandLink } from './LinksIsland';
import type { HomeHero, HomeRating, HomeSection } from './published-home-model';

/** What a way to reach the studio is, which decides where it sits. */
export type ContactChannelKind = 'email' | 'partners' | 'careers' | 'studio';

/** One way to reach the studio other than the form: its title and its one action. */
export type ContactChannel = {
  kind: ContactChannelKind;
  title: string;
  /** One line under the title, where the route needs it (the studio's street address). */
  body?: string;
  href: string;
  action: string;
};

type Head = { key: string; id?: string; heading: string; headingId: string };

export type ContactSection =
  | Extract<HomeSection, { type: 'cta' | 'faq' | 'testimonials' | 'tools' }>
  | (Head & {
      type: 'channels';
      channels: ContactChannel[];
      /** A note under the studio's address: the shared working hours. */
      note?: string;
    })
  | (Head & { type: 'links'; links: IslandLink[] })
  /** "What happens after you get in touch": numbered steps, four across (the overhaul's board). */
  | (Head & { type: 'steps'; steps: { eyebrow?: string; title: string; body: string }[] });

/** The hero's proof under its copy: the call sentence on a hairline, the platform score under it. */
export type ContactProof = { note: string; rating: Omit<HomeRating, 'detail' | 'mark'> };

/** One engagement Contact's form offers (decisions/2026-12-02-contact-is-a-sales-form). */
export type ContactEngagement = {
  value: 'review' | 'capacity' | 'quote' | 'unsure';
  label: string;
  /** The send button's words while it is picked. */
  submit: string;
};

/**
 * What the form asks first and what sits beside it for everything else (owner, 2 Dec 2026): the
 * engagement question, the answer it opens on, and the "Something else?" line before the address.
 */
export type ContactAsk = {
  question: string;
  engagements: ContactEngagement[];
  initial: ContactEngagement['value'];
  /** The words before the general address: "Something else? Write to". */
  elsewhere: string;
};

export type ContactPageModel = {
  hero: HomeHero;
  proof?: ContactProof;
  ask?: ContactAsk;
  sections: ContactSection[];
};

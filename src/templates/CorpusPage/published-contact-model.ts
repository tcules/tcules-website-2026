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

export type ContactPageModel = {
  hero: HomeHero;
  proof?: ContactProof;
  sections: ContactSection[];
};

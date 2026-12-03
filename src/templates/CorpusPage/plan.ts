import type { CorpusBand, CorpusBlock, CorpusPage } from '@/lib/corpus-types';
import { ROUTES } from '@/lib/routes';

import { glyphBand } from './glyph-bands';
import {
  bandArtefact,
  itemCutOuts,
  photoBeside,
  studioBandPhoto,
  studioCollage,
} from './images';
import { formBeforeFaq } from './order';
import { boldLead, exampleLink, linkLead, onwardLine, plain, type OnwardLine } from './text';

/**
 * OfferPage's plan: for every band of a corpus page, WHAT SHAPE it is and, from the page's rhythm,
 * how it is laid out. Pure data in, pure data out; `OfferPage.tsx` only places what it is told.
 *
 * The page-mapping (docs/page-mapping.md) is the design; this file is its rules, applied by the
 * words' structure rather than by a table of routes, so thirty more service pages, six audits and
 * twelve expertise pages take the same decisions without a new template.
 *
 *   1. SHAPE. A band is classified by the shape of its blocks (`kindOf`). A few shapes the structure
 *      cannot tell apart are told by the band id, which is the content team's own vocabulary
 *      (`complex-products` and `proof` are both "labelled claims ending in a quote", but one names
 *      products and the other names cases).
 *   2. SPLIT. One band may become two units (page-mapping § 0 rule 3): a head and its closing
 *      sentence; the first principles and the rest. An offer or a case set and the quote it ends on
 *      ARE split (owner, 26 Oct 2026): the quote follows as a `voice` band of its own on tint. A
 *      story's quote stays beside its story. A split's second part keeps the reading order, so no
 *      word moves.
 *   3. RHYTHM. Media sides alternate (the first is at the start); a third media split in a row
 *      becomes a read-down with the photograph aside; the close is tint unless the band above is, and
 *      two tints never touch. (The tint quote bands, and the horizon texture that announced them,
 *      went with the split quotes in home round 2.)
 *
 * Units are emitted in document order, with the one sanctioned exception every corpus template
 * shares (`formBeforeFaq`, order.ts): the enquiry form sits immediately before the FAQ.
 */

export type OfferKind =
  | 'outcomes'
  | 'symptoms'
  | 'record'
  | 'cases'
  | 'tiles'
  | 'router'
  | 'thread'
  | 'table'
  | 'deliverables'
  | 'reasons'
  | 'personas'
  | 'principles'
  | 'caseStories'
  | 'faq'
  | 'enquiry'
  | 'voice'
  /* 29 Oct 2026, the 26 Oct copy (docs/page-build/component-map.md § A, § B). */
  | 'quotes'
  | 'industries'
  | 'catalog'
  | 'challenges'
  | 'method'
  | 'related'
  | 'recognition'
  | 'destinations'
  | 'directory'
  | 'text'
  /** A labelled set of items that is not What you get (31 Oct 2026): the sheet, to design. */
  | 'set'
  /**
   * A worked example that carries a table (the audits' 3 Nov 2026 "What the report looks like"): a
   * sample page of the report (ReportBand). A worked example told as bold-led story rows is `record`.
   */
  | 'example'
  | 'note'
  | 'close'
  /** A listing's term index (4 Nov 2026, /glossary): its lead and its groups, set by ListingIndex. */
  | 'index'
  /** No rule names this band: it renders every block plainly and warns (a planning gap). */
  | 'generic';

/** Which half of a split a unit is. `whole` is a band that did not split. */
export type OfferPart = 'whole' | 'a' | 'b';

/**
 * The visual register a band is drawn in (decisions/2026-10-30-adjacent-bands-change-visual-register):
 * adjacent bands never share one. `figures` is reserved: no offer kind renders figures yet (About's
 * company record would).
 */
export type VisualRegister = 'flat' | 'isometric' | 'photo' | 'proof' | 'figures' | 'none';

export type OfferUnit = {
  /** The unit's anchor: the band's id, and `<id>-2` for a split's second part (page-mapping § 3). */
  id: string;
  band: CorpusBand;
  kind: OfferKind;
  part: OfferPart;
  /** For `caseStories`, which `###` item this unit shows. */
  itemIndex?: number;
  surface: 'paper' | 'tint';
  /**
   * The side a media-carrying unit's photograph sits on, alternating down the page. For a `voice`, the
   * side its portrait takes: the voices alternate among themselves, so two never mirror each other.
   */
  side?: 'start' | 'end';
  /** `reasons` is a media split (`B`) unless a third in a row would follow, then a read-down (`D`). */
  variant?: 'B' | 'D';
  /** Visual (a photograph, artefact, drawing, boxed table, icon set) or text-heavy: page-mapping § 3. */
  visual: boolean;
  /** The register the band is drawn in; adjacent bands change it (a development warning). */
  register: VisualRegister;
  /**
   * The band's onward line, lifted out of it and set as an ink island after it (tracker 2.53;
   * `placeOnward`). Absent where the band has none, or where an island there would break a rule.
   */
  onward?: OnwardLine;
};

/* ── Onward lines (tracker 2.53) ────────────────────────────────────────────────── */

/** The bands that are, or end in, an ink island of their own: an island beside one would be two. */
const ISLAND_KINDS: ReadonlySet<OfferKind> = new Set(['enquiry', 'close']);
const ENQUIRY_HREF = '#enquiry';

function endsInAsk(band: CorpusBand): boolean {
  const scan = (blocks: readonly CorpusBlock[]): boolean =>
    blocks.some(
      (block) =>
        (block.type === 'links' && block.links.some((link) => link.href === ENQUIRY_HREF)) ||
        (block.type === 'item' && scan(block.blocks)),
    );
  return scan(band.blocks);
}

/**
 * A band's onward line becomes an ink island after the band (`OnwardIsland`) unless that would set
 * two islands side by side or one beside the close (tracker 2.53): the next unit is the enquiry close
 * or a closing ask (`close`), or the band already ends in its own ask island (`AskIsland`, a band
 * carrying an `#enquiry` link). Where it may not, the line stays in its band, as written. Only the
 * band's last unit carries it, since the line is the band's last block. The island is a visual band,
 * so it never makes a text-heavy pair, and it sits on paper, so it never makes two tints touch.
 */
function placeOnward(planned: OfferUnit[]): void {
  planned.forEach((unit, index) => {
    const next = planned[index + 1];
    if (!next || next.band === unit.band) return;
    if (ISLAND_KINDS.has(unit.kind) || ISLAND_KINDS.has(next.kind) || unit.kind === 'faq')
      return;
    if (endsInAsk(unit.band)) return;
    const line = onwardLine(unit.band);
    if (line) unit.onward = line;
  });
}

/* ── Shape signatures ───────────────────────────────────────────────────────────── */

type Sig = 'Q' | 'F' | 'T' | 'I' | 'K' | 'U' | 'L' | 'A' | 'P';

function sigOf(block: CorpusBlock): Sig | null {
  switch (block.type) {
    case 'quote':
      return 'Q';
    case 'form':
      return 'F';
    case 'table':
      return 'T';
    case 'item':
      return 'I';
    case 'links':
      return 'K';
    case 'list':
      return 'U';
    case 'labelled':
      return 'L';
    case 'comment':
      return null;
    case 'paragraph':
      if (boldLead(block.runs)) return 'L';
      if (linkLead(block)) return 'A';
      return 'P';
  }
}

/** A band's shape: one letter per block (comments skipped). Read by `npm run corpus:census` too. */
export function signature(band: CorpusBand): string {
  return band.blocks
    .map(sigOf)
    .filter((sig): sig is Sig => sig !== null)
    .join('');
}

const QUOTE_MARK = /^["“‘']/;

/** A table whose second column is a quoted voice: its rows are people, not data compared across rows. */
function isPersonaTable(block: CorpusBlock | undefined): boolean {
  if (block?.type !== 'table' || block.header.length !== 2) return false;
  return (
    block.rows.length > 0 && block.rows.every((row) => QUOTE_MARK.test(plain(row[1] ?? [])))
  );
}

/** A labelled claim whose label is a quoted customer voice (`**"Customers keep getting stuck."** …`). */
function labelIsQuoted(block: CorpusBlock): boolean {
  const label =
    block.type === 'labelled'
      ? block.label
      : block.type === 'paragraph'
        ? boldLead(block.runs)?.label
        : undefined;
  return label !== undefined && QUOTE_MARK.test(plain(label));
}

/** The kind a band takes when its id alone does not decide it: read from the band's shape. */
type ShapeRule = (band: CorpusBand, sig: string) => OfferKind;

/** A band whose list items each open on a bold label ("**Who you work with.** One senior…"). */
const boldLedList = (band: CorpusBand): boolean =>
  band.blocks.some(
    (block) => block.type === 'list' && block.items.every((runs) => boldLead(runs) !== null),
  );

const personaOrChallenges: ShapeRule = (band) =>
  isPersonaTable(band.blocks.find((b) => b.type === 'table')) ? 'personas' : 'challenges';
/** A term index (`A` lines) where the copy uses the same id for a tool group (`L` + `P`). */
const termsOrTools: ShapeRule = (_band, sig) => (/^A+P?$/.test(sig) ? 'index' : 'directory');

/**
 * THE LOOKUP, SECTION ID FIRST (component-map § A and § B, 29 Oct 2026). The content team's band ids
 * are its own vocabulary for what a band IS, so a band is classified by its id before its shape: a
 * `testimonials` band is the proof wall whatever its paragraph count. Each entry names the kind, or
 * (for the few ids the copy spells in more than one shape) a rule over the shape. A band whose id is
 * not here falls back to `kindByShape`, and one that matches neither is `generic`, which renders every
 * block plainly and warns, in development and in the census.
 */
export const BAND_KINDS: Readonly<Record<string, OfferKind | ShapeRule>> = {
  /* ── § A · common bands ── */
  faq: 'faq',
  'frequently-asked-questions': 'faq',
  enquiry: 'enquiry',
  testimonials: 'quotes',
  'selected-work': 'cases',
  'why-tcules': 'reasons',
  'how-we-work-together': 'tiles',
  industries: 'industries',
  'what-you-get': (_band, sig) => (/^T/.test(sig) ? 'table' : 'outcomes'),
  'related-reading': (_band, sig) => (/^P+$/.test(sig) ? 'text' : 'related'),
  'related-terms': 'related',
  'hard-parts': personaOrChallenges,
  'what-we-design': 'catalog',
  /* A comparison of options to choose between ("Option | …") is the services hub's split tiles
     (owner, 2 Nov 2026, audits). A table of the free tools ("Tool | …", /tools) heads the tool groups
     after it, its columns in their tiles (CopyBands DirectoryBand, tools critic 4 Nov 2026). Any other
     comparison stays a table. */
  compare: (band) => {
    const table = band.blocks.find((block) => block.type === 'table');
    const key = table?.type === 'table' ? plain(table.header[0] ?? []).trim() : '';
    return /^options?$/i.test(key) ? 'router' : /^tools?$/i.test(key) ? 'directory' : 'table';
  },
  routes: 'table',
  articles: 'related',
  'client-recognition': 'recognition',
  method: 'method',
  scope: (_band, sig) =>
    /U/.test(sig) && /L/.test(sig) ? 'outcomes' : /T/.test(sig) ? 'table' : 'text',
  /* An audit's What you get (owner, 2 Nov 2026: "typical what you get section like the services page"). */
  deliverables: 'outcomes',
  'services-on-their-own': 'router',
  /* ── G11 · option and record tables ── */
  'company-record': 'table',
  'gap-map': 'outcomes',
  'client-list': 'table',
  'design-run': 'table',
  autonomy: 'table',
  authority: 'table',
  'search-jobs': 'table',
  'review-options': 'table',
  recovery: 'table',
  fidelity: 'table',
  handoff: 'table',
  'which-check': 'table',
  'component-contract': 'table',
  'which-do-you-need': 'table',
  finding: 'table',
  'status-example': 'table',
  'one-component': 'table',
  'which-service': 'table',
  'which-first': 'table',
  mapping: 'table',
  'which-job': 'table',
  'change-path': 'table',
  models: 'table',
  options: 'table',
  'hand-offs': 'table',
  'cross-check': 'table',
  strategies: 'table',
  continuity: 'table',
  transition: 'table',
  contracts: 'table',
  states: 'table',
  platforms: 'table',
  alternatives: 'table',
  /* ── G12 · hub routers ── */
  /* /audits' chooser: five named audits, each with who it is for and what you come away with. The
     /services hub solved the same table on 2 Nov (owner; named-services-are-service-tiles): split
     tiles, each its own drawing, the third column the tile's labelled panel (4 Nov 2026). */
  choose: 'router',
  /* /services' chooser: eight named services, so the service tiles, each its own drawing, the table's
     third column kept as a labelled detail (owner, 2 Nov 2026; named-services-are-service-tiles). */
  'service-guide': 'router',
  services: (_band, sig) => (/^[KU]$/.test(sig) ? 'router' : 'text'),
  /* ── G13 · labelled claim sets ── */
  /* About's working terms, bold-led bullets: a drawn set of how the work runs (owner, 31 Oct 2026). */
  'how-we-work': (band, sig) =>
    /^UK?$/.test(sig) && boldLedList(band) ? 'tiles' : /[ULI]/.test(sig) ? 'outcomes' : 'text',
  'what-we-look-for': 'outcomes',
  'people-decide': 'outcomes',
  contents: 'outcomes',
  'hard-cases': 'outcomes',
  format: 'outcomes',
  'change-types': 'outcomes',
  brief: (_band, sig) => (/^U/.test(sig) ? 'outcomes' : 'text'),
  /* ── G14 · steps and stages ── */
  trace: 'thread',
  'next-steps': 'method',
  'how-it-runs': 'method',
  decisions: 'method',
  'every-number': 'method',
  discovery: 'method',
  /* ── G15 · argued item sets ── */
  /* About's five stances on why Tcules over another studio: reasons to choose us (owner, 31 Oct 2026). */
  difference: 'reasons',
  'who-uses-tcules': 'outcomes',
  'product-responsibility': 'outcomes',
  'why-join': 'outcomes',
  'who-we-are-looking-for': 'outcomes',
  'what-youll-gain': 'outcomes',
  /* /future-interfaces-lab/join "How the fellowship works": its lead names a sequence (apply, pass a
     practical round, then build), so it is a method, not a set (4 Nov 2026). */
  'what-youll-do': 'method',
  /* /future-interfaces-lab/join "How selection works": three steps after the application island, split
     from its heading (owner, 4 Nov 2026: "how selection works as a new section after the form"). */
  'how-selection-works': 'method',
  /* /how-we-work's practical details: drawn cards, as About's working terms (owner, 1 Nov 2026). */
  essentials: 'tiles',
  'engagement-shapes': 'tiles',
  /* Why Tcules' principles are reasons to choose us, so they take Reasons (treatment rules § 6). */
  principles: (_band, sig) => (/I/.test(sig) ? 'reasons' : 'text'),
  /* ── G16 · destinations ── */
  'what-we-do': 'destinations',
  /* Two titled card sets with the pages' photographs (G16, § E /expertise; HubBands). */
  'product-types': 'destinations',
  'design-work': 'destinations',
  'ai-interfaces': 'destinations',
  'product-situations': 'destinations',
  /* ── G18 · open roles · G6 term indexes ── */
  'open-roles': 'related',
  /* The glossary's term groups: sections of the listing's index, each term a drawn card (4 Nov 2026). */
  'ai-in-products': 'index',
  'ai-in-practice': 'index',
  'design-and-code': 'index',
  structure: 'index',
  /* ── G23 · tool hub groups, or a term index where the same id names one ── */
  ai: termsOrTools,
  'design-systems': termsOrTools,
  modernisation: termsOrTools,
  prototypes: 'directory',
  /* ── G19 · prose bands on composed pages ── */
  /* /audits: the sixth audit, one linked row under its lead (§ E /audits). */
  prototype: 'related',
  ahmedabad: 'text',
  'product-work': 'text',
  'ai-fluency': 'text',
  'returning-clients': 'text',
  direction: 'text',
  threshold: 'text',
  'your-team': 'text',
  'working-loop': 'text',
  'design-to-release': 'text',
  'product-knowledge': 'text',
  'what-stays': 'text',
  'whats-next': 'text',
  use: 'text',
  'beyond-the-file': 'text',
  'every-state': 'text',
  testing: 'text',
  knowledge: 'text',
  'build-loop': 'text',
  studio: 'text',
  /* /why-tcules, the 3 Nov copy (2.60): claims carried by clients' words. Complex software and design
     to code are prose beside the photograph the copy binds to each (the team; ConnectX's coded demo);
     "Building an AI product?" argues for one service, its drawing beside the words (TextBand). */
  'complex-software': 'text',
  'design-to-code': 'text',
  'ai-products': 'text',
  /* Three instructions on reading the index: the listing's lead, beside the rail of groups it points
     at (4 Nov 2026). Not a method: the order is not a sequence (2026-10-11-no-decorative-numbering). */
  'how-to-use': 'index',
  /* ── G20 · closes and notes ── */
  'work-with-tcules': 'close',
  /* /careers "Tcules internships, residencies and Future Interfaces Lab places": prose with two inline
     links, a side path for early-career readers, not the page's ask (apply is). A close here fell to
     C-text, the no-link fallback, and took the close's automatic tint (4 Nov 2026). */
  lab: 'text',
  /* An application band takes the application on the page: the enquiry island in its application
     wording (owner, 4 Nov 2026: "reuse the existing enquiry form"), with or without selection steps
     (/future-interfaces-lab/join's `###` steps; /careers' email line). order.ts sets it before the FAQ. */
  apply: 'enquiry',
  'case-studies': (_band, sig) => (/^P$/.test(sig) ? 'close' : 'text'),
  purpose: 'close',
  promotion: 'close',
  join: 'close',
  'artefact-access': 'close',
  'your-rules': 'close',
  talk: 'close',
  /* The audits' "After the audit": one sentence and its onward link, the page's handover to the
     work that follows, so it is a closing ask on its ink island (owner, 4 Nov 2026), not a prose band. */
  'after-the-audit': 'close',
  confidentiality: 'note',
  /* ── G21 · one worked example; and the ids the earlier copy used ── */
  'signature-work': 'record',
  'complex-products': 'cases',
  proof: 'cases',
  /* A worked example that carries a table is a page of the report (the audits, 3 Nov 2026 copy); one
     told as bold-led story rows stays the case spread. */
  'worked-example': (band) =>
    band.blocks.some((b) => b.type === 'table') ? 'example' : 'record',
  engagement: 'tiles',
  approach: 'principles',
  /* ── G24 · home's own bands (HomePage composes them; this is the shared fallback) ── */
  'product-design': 'destinations',
  people: 'text',
  'ai-native-practice': 'text',
  insights: 'related',
  expertise: 'industries',
};

/**
 * The ids a page's own template composes itself, by route (HomePage `BANDS`, AboutPage
 * `ABOUT_BANDS`, each typed against this list). Every other band of those pages renders as
 * `BAND_KINDS` names it; the census reads this to know a band is drawn and not skipped.
 */
export const TEMPLATE_BANDS = {
  '/': [
    'client-recognition',
    'why-tcules',
    'product-situations',
    'product-design',
    'selected-work',
    'testimonials',
    'ai-native-practice',
    'expertise',
    'insights',
  ],
  '/about': [
    'what-we-do',
    'who-uses-tcules',
    'leadership',
    'company-record',
    'work-with-tcules',
  ],
  /* ContactPage (component-map § E /contact): the brief and the next steps as one band of peer halves. */
  '/contact': ['brief', 'next-steps', 'confidentiality'],
  /* The listings (ListingIndex): the list's own bands are the template's; the rest (client wall,
     proof wall, FAQ, enquiry) render by the plan's kind around it (component-map C13). */
  '/insights': [
    'new-product',
    'ai-product-ux',
    'design-systems',
    'modernisation',
    'saas-ux',
    'formats',
    'talk',
  ],
  '/case-studies': [
    'featured',
    'new-products',
    'established-products',
    'ai-products',
    'designed-and-built',
    'enquiry',
  ],
} as const satisfies Readonly<Record<string, readonly string[]>>;

/** The kind the id table gives a band, or undefined when its id is not in the table. */
export function kindById(band: CorpusBand): OfferKind | undefined {
  const rule = BAND_KINDS[band.id];
  if (rule === undefined) return undefined;
  return typeof rule === 'function' ? rule(band, signature(band)) : rule;
}

/**
 * A band's kind: its id first (`BAND_KINDS`), then its shape. A form is always the enquiry. The shape
 * rules are the fallback for a band the content team named outside the table; `generic` is what
 * neither recognises.
 */
export function kindOf(band: CorpusBand): OfferKind {
  const sig = signature(band);
  if (sig.includes('F')) return 'enquiry';
  const kind = kindById(band) ?? kindByShape(band, sig);
  /* "What you get" is one band, four parts (OfferParts); any other labelled set the copy calls by
     another name is a set of items (31 Oct 2026, kinds:check on the composed pages). */
  return kind === 'outcomes' && !isWhatYouGet(band) ? 'set' : kind;
}

/**
 * The bands that are "What you get": the service and expertise pages' `what-you-get`, and an audit's
 * `deliverables` (or `gap-map`, the readiness review's), which render the same four parts (owner,
 * 2 Nov 2026). One answer, read by the planner, the sheet parser and the renderer.
 */
const WHAT_YOU_GET_IDS: ReadonlySet<string> = new Set([
  'what-you-get',
  'deliverables',
  'gap-map',
]);
export const isWhatYouGet = (band: CorpusBand): boolean => WHAT_YOU_GET_IDS.has(band.id);

/** The shape fallback: the rules OfferPage applied before the id table, still right for an unnamed band. */
export function kindByShape(band: CorpusBand, sig: string = signature(band)): OfferKind {
  const items = band.blocks.filter(
    (b): b is Extract<CorpusBlock, { type: 'item' }> => b.type === 'item',
  );
  if (items.length >= 2 && sig === 'I'.repeat(items.length)) {
    return items.every((item) =>
      item.blocks.every(
        (b) => b.type === 'paragraph' || b.type === 'list' || b.type === 'comment',
      ),
    )
      ? 'faq'
      : 'caseStories';
  }

  if (/^A{3,}$/.test(sig)) return 'router';

  const labelled = band.blocks.filter((b) => sigOf(b) === 'L');
  if (labelled.length >= 3 && labelled.every(labelIsQuoted) && /^L+$/.test(sig))
    return 'symptoms';

  if (/^PT/.test(sig))
    return isPersonaTable(band.blocks.find((b) => b.type === 'table')) ? 'personas' : 'table';
  if (/^L{3,6}Q?$/.test(sig)) return 'outcomes';
  if (/^P?Q+L?$/.test(sig)) return 'quotes';
  if (/^P+K?$/.test(sig)) return 'text';
  /* Prose with a list in it (the legal pages, /how-we-work/ai-transparency) is still prose. */
  if (/^[PU]+K?$/.test(sig)) return 'text';
  return 'generic';
}

/* ── Planning ───────────────────────────────────────────────────────────────────── */

/* Product-design round 6 (11 Oct 2026, page-mapping § 23): `symptoms` (ruled tiles since VoiceLedger's retirement, 17 Nov 2026), `record`
   (CaseSpread) and `tiles` (EngagementOptions) no longer carry a photograph beside their copy, so they
   take no side in the alternation. `record` keeps its evidence image, always at the end of its claim. */
const MEDIA_KINDS: ReadonlySet<OfferKind> = new Set([
  'deliverables',
  'reasons',
  'principles',
  'caseStories',
]);

/** Kinds that read as visual in the rhythm (a photograph, artefact, drawing, boxed table, icon set, covers). */
const VISUAL: ReadonlySet<OfferKind> = new Set([
  'symptoms',
  'record',
  'example',
  'cases',
  'tiles',
  'router',
  'thread',
  'table',
  'deliverables',
  'reasons',
  'personas',
  'principles',
  'caseStories',
  'industries',
  'recognition',
  'destinations',
  'directory',
]);

/**
 * Prose bands that carry an isometric illustration of their own claim beside them, in place of any
 * photograph the copy binds. /how-we-work's four "what working with us is like" bands unpack the
 * hero's promise as one story, so they share one register (owner, 1 Nov 2026,
 * docs/page-build/pages/how-we-work.md). Each slot is a labelled placeholder until drawn.
 */
/* Empty since 4 Nov 2026: the owner rejected /how-we-work's four bands as one alternating
   image-and-words split each ("designed for the content"); each now takes its content's shape
   (SITUATION_PROSE, CLAIM_LIST, the bound prototype, the AI band beside its heading). */
const ILLUSTRATED_PROSE: ReadonlySet<string> = new Set<string>([]);

/**
 * Prose bands that are a set of short titled claims, a sentence or two each (/how-we-work "Who you
 * work with", /why-tcules "Experienced in complex, specialist software"): home's Why Tcules list, the
 * heading at the left, the claims down the right, one ruled row each led by its glyph (owner, 4 Nov
 * 2026: "the service page, expertise page, homepage are the north star").
 */
const CLAIM_LIST: ReadonlySet<string> = new Set([
  'your-team',
  'working-loop',
  'design-to-release',
  'product-knowledge',
  /* /matter-design-system: "What a working design system adds to a Figma file", what a system needs
     beyond the file (owners, coded components, docs, releases, a machine reader). No frame of the
     file shows that, so the isometric placeholder until drawn (matter critic, pass 2, 4 Nov 2026: the
     old site's green screen-and-code picture that stood here for an hour was removed). */
  'beyond-the-file',
  /* /future-interfaces-lab: "Where we think software interfaces are heading", the Lab's thesis told in
     three paragraphs; an abstract claim, so one band-scale isometric illustration, and it keeps the
     short `purpose` intro from touching another prose band (docs/page-build/pages/future-interfaces-lab.md). */
  'direction',
  /* /careers "How AI fits into the job": what to hand AI and what to check, and where software is going;
     an abstract claim about the job, so one band-scale isometric illustration
     (docs/page-build/pages/careers.md). */
  'ai-fluency',
  /* Swapped with complex-software (owner, 4 Nov 2026: "swap the layouts … keeping the same position"). */
  'design-to-code',
  /* Untitled lines as list rows, each led by its glyph (owner, 4 Nov 2026: "this is list card"). */
  'ai-native-practice',
]);

/**
 * Prose bands whose claims or lines are a set of cards under the head, each led by its glyph (owner,
 * 4 Nov 2026: "stop using project/case study images in sections … make the 2 items cards"; "3 cards,
 * one for each line"): the three-ways cards (EngagementOptions `cards`).
 */
const CARD_SETS: ReadonlySet<string> = new Set(['design-to-release', 'complex-software']);

/** Routes whose bands alternate tint and paper down to the quotes band (planOffer). */
const ALTERNATING: ReadonlySet<string> = new Set(['/how-we-work', '/why-tcules']);

/** Whether a prose band is a set of cards (`CARD_SETS`). */
export const isCardSet = (bandId: string): boolean => CARD_SETS.has(bandId);

/** Whether a prose band is a set of short titled claims (`CLAIM_LIST`). */
export const isClaimList = (bandId: string): boolean => CLAIM_LIST.has(bandId);

/**
 * Prose bands that name the reader's starting situations, each a bold-led paragraph ("**A new
 * product.** We find who it's for…"): home's "where to start" board, every situation at once with its
 * drawing, title and sentence, none of them a link (owner, 4 Nov 2026: "isn't this essentially the
 * where to start section?").
 */
const SITUATION_PROSE: ReadonlySet<string> = new Set(['product-knowledge']);

/** Whether a prose band names starting situations (`SITUATION_PROSE`). */
export const isSituationProse = (bandId: string): boolean => SITUATION_PROSE.has(bandId);

/** Whether a prose band carries an isometric illustration of its own claim (`ILLUSTRATED_PROSE`). */
export const isIllustratedProse = (bandId: string): boolean => ILLUSTRATED_PROSE.has(bandId);

/**
 * The register a band is drawn in, from its kind, whether the page draws it (`drawn`, the scenes it was
 * given) and whether a photograph is bound to it. Claims and reasons take isometric illustrations,
 * items take flat drawings, proof is cases and records (decisions/2026-10-30-claim-visual-depicts-the-claim).
 */
export function registerOf(
  kind: OfferKind,
  band: CorpusBand,
  page: CorpusPage,
  drawn: ReadonlySet<string>,
): VisualRegister {
  const bound = page.composition.mediaBindings.some(
    (m) => m.bound && m.supportsSection === band.id,
  );
  switch (kind) {
    case 'cases':
    case 'caseStories':
    case 'record':
    case 'recognition':
      return 'proof';
    case 'router':
    case 'tiles':
    case 'thread':
      return 'flat';
    case 'reasons':
    case 'challenges':
    case 'enquiry':
      return 'isometric';
    case 'industries':
      return 'photo';
    /* A set of destinations the page draws item by item is flat; otherwise its images are photographs
       or captures (/future-interfaces-lab: the drawn tools, then the captured experiments). */
    case 'destinations':
      return drawn.has(band.id) ? 'flat' : 'photo';
    /* A close drawn beside its one figure (/future-interfaces-lab `promotion`). */
    case 'close':
      return drawn.has(band.id) ? 'flat' : 'none';
    case 'deliverables':
      return bound ? 'photo' : 'none';
    case 'outcomes':
    case 'set':
    case 'catalog':
    case 'symptoms':
    case 'table':
    case 'method':
    case 'text':
      /* The page's own artefact, a real image of the thing (images.ts ARTEFACT_BAND). */
      if (bandArtefact(page.route, band.id)) return 'photo';
      /* Each item a detail of the page's own artefact (images.ts ITEM_CUT_OUTS). */
      if (itemCutOuts(page.route, band.id)) return 'photo';
      if (ILLUSTRATED_PROSE.has(band.id) || SITUATION_PROSE.has(band.id)) return 'isometric';
      /* The studio collage is six photographs (images.ts STUDIO_COLLAGE). */
      if (studioCollage(page.route, band.id)) return 'photo';
      /* A set beside one studio photograph (images.ts PHOTO_BESIDE). */
      if (photoBeside(page.route, band.id)) return 'photo';
      return drawn.has(band.id)
        ? 'flat'
        : bound || studioBandPhoto(page.route, band.id)
          ? 'photo'
          : 'none';
    default:
      return 'none';
  }
}

/**
 * Two closes that share ONE ink island, by route: the first band's unit renders the island in two peer
 * halves, the second band's words in its end half, and the second band takes no unit of its own
 * (kinds.ts `BANDS_ELSEWHERE` names where its words went). /future-interfaces-lab: the candidate's ask
 * (`join`) and the product owner's (`talk`), each one sentence with one link; two islands would touch,
 * and as prose they made three text bands in a row after the FAQ (4 Nov 2026, owner to confirm).
 */
export const PAIRED_CLOSES: Readonly<Record<string, Readonly<Record<string, string>>>> = {
  '/future-interfaces-lab': { join: 'talk' },
};

/**
 * Closes whose inline links all go to one destination, set as the ink island with that destination as
 * the one action (CopyBands `CloseBand`), by route and band. Opt-in until the owner rules it for every
 * such close (4 Nov 2026, /future-interfaces-lab/join "Ask to see work from an experiment").
 */
const ISLAND_CLOSES: ReadonlySet<string> = new Set([
  `${ROUTES.futureInterfacesLabJoin}#artefact-access`,
]);

/** Whether this route sets the close as its single-destination island (`ISLAND_CLOSES`). */
export const isIslandClose = (route: string, bandId: string): boolean =>
  ISLAND_CLOSES.has(`${route}#${bandId}`);

/** The band a close shares its island with on this route, if any (`PAIRED_CLOSES`). */
export const pairedCloseOf = (route: string, bandId: string): string | undefined =>
  PAIRED_CLOSES[route]?.[bandId];

/**
 * Steps set under an application's form, in its band, rather than as a band of their own: by route,
 * the steps band and the form band it goes under (blocks.tsx APPLICATION_FORMS `stepsBand`; owner,
 * 4 Nov 2026, /future-interfaces-lab/join "How selection works": "just under the form is fine").
 */
const STEPS_UNDER_FORM: Readonly<Record<string, Readonly<Record<string, string>>>> = {
  [ROUTES.futureInterfacesLabJoin]: { 'how-selection-works': 'apply' },
};

/** Whether a band's words live in another close's island on this route, so it takes no unit. */
const pairedAway = (route: string, bandId: string): boolean =>
  Object.values(PAIRED_CLOSES[route] ?? {}).includes(bandId) ||
  STEPS_UNDER_FORM[route]?.[bandId] !== undefined;

type Draft = Omit<OfferUnit, 'surface' | 'side' | 'variant'> & {
  variant?: OfferUnit['variant'];
};

/**
 * Bands their template always sets with a photograph, bound or not (HomePage's `ai-native-practice`
 * Banner takes its placeholder studio photo until the shoot), so the rhythm check reads them as the
 * visual band they render as.
 */
const PHOTOGRAPH_BANDS: ReadonlySet<string> = new Set(['ai-native-practice']);

function drafts(page: CorpusPage, drawn: ReadonlySet<string>): Draft[] {
  const units: Draft[] = [];
  const unit = (
    band: CorpusBand,
    kind: OfferKind,
    part: OfferPart,
    extra: Partial<Draft> = {},
  ) => {
    units.push({
      id: part === 'b' ? `${band.id}-2` : band.id,
      band,
      kind,
      part,
      register: part === 'b' ? 'none' : registerOf(kind, band, page, drawn),
      /* A prose band or the hard parts with a photograph of their own read as visual, and so do hard
         parts that cite examples: each row is drawn with its case's cover (round 5, 30 Oct). */
      visual:
        kind === 'generic'
          ? false
          : VISUAL.has(kind) ||
            PHOTOGRAPH_BANDS.has(band.id) ||
            studioBandPhoto(page.route, band.id) !== undefined ||
            bandArtefact(page.route, band.id) !== undefined ||
            ILLUSTRATED_PROSE.has(band.id) ||
            SITUATION_PROSE.has(band.id) ||
            drawn.has(band.id) ||
            /* Six studio photographs, or an icon set (glyph-bands.ts). */
            studioCollage(page.route, band.id) !== undefined ||
            photoBeside(page.route, band.id) !== undefined ||
            glyphBand(page.route, band.id) !== undefined ||
            /* A paired close is an island, and an island is a visual band. */
            (kind === 'close' &&
              (pairedCloseOf(page.route, band.id) !== undefined ||
                isIslandClose(page.route, band.id))) ||
            band.blocks.some(
              (block) =>
                block.type === 'paragraph' &&
                /^illustration, not client work$/i.test(plain(block.runs).trim()),
            ) ||
            ((kind === 'challenges' || kind === 'text') &&
              page.composition.mediaBindings.some(
                (m) => m.bound && m.supportsSection === band.id,
              )) ||
            (kind === 'challenges' &&
              band.blocks.some((block) =>
                block.type === 'paragraph'
                  ? exampleLink(block.runs) !== undefined
                  : block.type === 'item' &&
                    block.blocks.some(
                      (inner) =>
                        inner.type === 'paragraph' && exampleLink(inner.runs) !== undefined,
                    ),
              )),
      ...extra,
    });
  };

  for (const band of formBeforeFaq(page.bands)) {
    if (pairedAway(page.route, band.id)) continue;
    const kind = kindOf(band);
    const quoted = band.blocks.some((block) => block.type === 'quote');
    switch (kind) {
      /* The client's words get a band of their own, on tint, right after the band they support
         (owner, 26 Oct 2026, product-design page): a quote beside an offer or a set of cases, or a
         line under it, "reads as noise", and a case card never holds one (22 Oct). The offer and the
         cases keep their order; the voice follows them. */
      case 'outcomes':
      case 'set':
      case 'cases':
        unit(band, kind, 'whole');
        /* A quote at display size is the band's one picture, not a body of words (§ 3). */
        if (quoted) unit(band, 'voice', 'whole', { id: `${band.id}-voice`, visual: true });
        break;
      case 'personas':
        unit(band, 'personas', 'a');
        unit(band, 'personas', 'b', { visual: false });
        break;
      case 'principles':
        unit(band, 'principles', 'a');
        unit(band, 'principles', 'b', { visual: false });
        break;
      case 'caseStories': {
        const items = band.blocks.filter((b) => b.type === 'item');
        items.forEach((_, index) =>
          unit(band, 'caseStories', index === 0 ? 'a' : 'b', {
            itemIndex: index,
            id: index === 0 ? band.id : `${band.id}-${index + 1}`,
          }),
        );
        /* A story's quote is set BESIDE its story, in the story's own band (OfferBands caseStories),
           never after the last story as a band of its own (home round 2, 10 Oct 2026). */
        break;
      }
      default:
        unit(band, kind, 'whole');
    }
  }
  return units;
}

/** Routes whose bands alternate tint and paper down the page (owner, 4 Nov 2026). */
const ALTERNATE_GROUNDS: ReadonlySet<string> = new Set([
  ROUTES.futureInterfacesLab,
  ROUTES.futureInterfacesLabJoin,
]);

/**
 * The page's units, with surfaces, media sides and texture decided from the whole sequence.
 */
export function planOffer(
  page: CorpusPage,
  drawn: ReadonlySet<string> = new Set(),
  hero?: VisualRegister,
): OfferUnit[] {
  const raw = drafts(page, drawn);
  const planned: OfferUnit[] = [];
  /* The side the next media-carrying unit takes: the first is at the start, then they alternate. */
  let side: 'start' | 'end' = 'start';
  /* How many media splits (B) have come in a row. A read-down with a photograph aside (D) is a
     media unit for the sides but ends the run, as does any band with no photograph. */
  let bRun = 0;

  /* Which side the next voice's portrait takes: the first at the start, then they alternate. */
  let voiceSide: 'start' | 'end' = 'start';

  for (const draft of raw) {
    /* Tint is the proof band (page-mapping § 1.7): a voice always sits on it. The close is home's
       island on a paper band (owner, 26 Oct 2026), so it takes no tint of its own. */
    const surface: OfferUnit['surface'] =
      draft.kind === 'voice' || draft.kind === 'quotes' ? 'tint' : 'paper';
    if (draft.kind === 'voice') {
      planned.push({ ...draft, surface, side: voiceSide });
      voiceSide = voiceSide === 'start' ? 'end' : 'start';
      continue;
    }

    /* Prose with a photograph of its own is a media split (B) too: without this every one of them
       took the start side, and /how-we-work's three ran image-left down the page (1 Nov 2026). */
    /* The studio collage is not a split: its big frame always sits at the end, so it takes no side. */
    const carriesMedia =
      (MEDIA_KINDS.has(draft.kind) && !(draft.kind === 'principles' && draft.part === 'b')) ||
      (draft.kind === 'text' &&
        studioCollage(page.route, draft.band.id) === undefined &&
        (draft.register === 'photo' || draft.register === 'isometric'));
    /* Two media splits already in a row: a third would be a third B. A read-down with the
       photograph beside its head says the same thing in a different shape (page-mapping M11). */
    const variant: OfferUnit['variant'] =
      draft.kind === 'reasons' ? (bRun >= 2 ? 'D' : 'B') : undefined;
    const isB = carriesMedia && draft.kind !== 'symptoms' && variant !== 'D';

    let unitSide: OfferUnit['side'];
    if (carriesMedia) {
      unitSide = side;
      side = side === 'start' ? 'end' : 'start';
    }
    bRun = isB ? bRun + 1 : 0;

    planned.push({ ...draft, surface, side: unitSide, variant });
  }

  /* A worked example is a story on its own ground: tint, unless a neighbour is already tint (two tints
     never touch). */
  planned.forEach((unit, index) => {
    if (unit.kind !== 'record' && unit.kind !== 'example' && unit.kind !== 'close') return;
    const touches = [planned[index - 1], planned[index + 1]].some((n) => n?.surface === 'tint');
    if (!touches) unit.surface = 'tint';
  });

  /* Alternating grounds, by route (owner, 4 Nov 2026, the Future Interfaces Lab pages: "alternating
     bands"): the first band under the hero on tint, then paper, tint, down the page. An island close
     (the enquiry form, a close island) stays on paper, its island the band's colour, and the count
     runs on through it, so two tints never touch. */
  if (ALTERNATE_GROUNDS.has(page.route)) {
    let previous = 'paper' as OfferUnit['surface'];
    for (const unit of planned) {
      const island =
        unit.kind === 'enquiry' ||
        (unit.kind === 'close' &&
          (pairedCloseOf(page.route, unit.band.id) !== undefined ||
            isIslandClose(page.route, unit.band.id) ||
            unit.band.blocks.some((block) => block.type === 'links')));
      unit.surface = !island && previous !== 'tint' ? 'tint' : 'paper';
      previous = unit.surface;
    }
  }

  /* A page whose bands alternate grounds for rhythm (owner, 4 Nov 2026, /how-we-work: "lets use
     alternating tint bands"): from the first band after the client marks to the quotes band, tint and
     paper in turn, so two tints never touch; the form and the FAQ stay paper. */
  if (ALTERNATING.has(page.route)) {
    const from = planned.findIndex((unit) => unit.kind === 'recognition') + 1;
    const to = planned.findIndex((unit) => unit.kind === 'quotes');
    if (to > from) {
      for (let index = from; index <= to; index += 1) {
        const unit = planned[index];
        if (unit) unit.surface = (to - index) % 2 === 0 ? 'tint' : 'paper';
      }
    }
  }

  placeOnward(planned);

  /* Rhythm: never two text-heavy bands adjacent (page-mapping § 3). A warning, not a refusal: the
     page renders as written and the fault is visible on it. */
  if (process.env.NODE_ENV !== 'production') {
    /* A band no rule names is a planning gap, not a design: it says so (the census flags it too). */
    for (const unit of planned) {
      if (unit.kind === 'generic') {
        console.warn(
          `OfferPage ${page.route}: band "${unit.id}" (${signature(unit.band)}) reaches 'generic'; name it in BAND_KINDS (plan.ts).`,
        );
      }
    }
    /* Adjacent bands change register (decisions/2026-10-30-adjacent-bands-change-visual-register). */
    const run: { id: string; register: VisualRegister }[] = [
      ...(hero ? [{ id: 'hero', register: hero }] : []),
      ...planned,
    ];
    run.forEach((a, index) => {
      const b = run[index + 1];
      if (b && a.register === b.register && a.register !== 'none') {
        console.warn(
          `OfferPage ${page.route}: two adjacent bands share the ${a.register} register (${a.id}, ${b.id}); decisions/2026-10-30-adjacent-bands-change-visual-register.`,
        );
      }
    });
    planned.forEach((unit, index) => {
      const next = planned[index + 1];
      if (
        next &&
        !unit.visual &&
        !next.visual &&
        unit.kind !== 'enquiry' &&
        next.kind !== 'enquiry'
      ) {
        console.warn(
          `OfferPage ${page.route}: two text-heavy bands adjacent (${unit.id}, ${next.id}). Mark the exception in docs/page-mapping.md.`,
        );
      }
    });
  }
  return planned;
}

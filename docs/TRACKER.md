# Tracker

**The one list of what's next.** Work top to bottom unless a task says otherwise. Update it in the same
PR as the work: tick the box and add the PR number.

`[ ]` todo · `[~]` in progress · `[x]` done · `[-]` dropped (say why)

**Every task is done when:** `npm run verify` passes · the specimen is updated · it has been checked at
1440 and 390 · the fix lives in the component or its tokens, not in a route.

The handoff and launch tracker (Stages 0–6, closed 17 Nov 2026) is in git history:
`git show e17fb37c:docs/TRACKER.md`.

---

## Now — the page overhaul (9 pages)

Jatin's new copy and layouts for Home, Product Design, Design-led MVP Development, Product
Modernisation, B2B SaaS expertise, How we work, About, Careers and Contact, laptop and phone:
https://claude.ai/artifact/RJaNv6S6sQf9qQj7JsB4HP (the top rows are the final picks; the archive below
them is superseded). The pages are built on their real routes on staging (`main`), with fixture content;
Strapi is updated when the designs go to production (owner, 17 Nov 2026).

### Rulings (each logged with `/decide` in the PR that applies it)

- [x] **O.1** Pricing may be shown. Supersedes the "plans without prices" design direction (owner, 17 Nov 2026). Logged as decisions/2026-11-19-three-ways-are-priced-plans.
- [x] **O.2** An icon may sit inline with a row's title (owner, 17 Nov 2026). Built as ListCard `titleIcon`; logged as decisions/2026-11-17-row-title-may-carry-inline-icon.
- [x] **O.3** Testimonials on phone may show three and a "See 3 more" button (owner, 17 Nov 2026). Logged as decisions/2026-11-17-testimonial-wall-folds-on-phone; live on every wall (overhaul phase 2).
- [x] **O.4** The client-logo marquee's motion (with O.6): no pause button. Hover or keyboard focus on a logo
      pauses the row and highlights that logo; reduced motion keeps it still, logos wrapped and centred
      (owner, 17 Nov 2026, accepting that this falls short of WCAG 2.2.2).
- [x] **O.4a** decisions/2026-10-19-hover-is-a-move is scoped to cards with an interactive flat drawing;
      it does not govern the marquee, buttons or other controls (owner, 17 Nov 2026). Logged as
      decisions/2026-11-17-hover-is-a-move-for-drawn-cards.

### New components

- [x] **O.5** Chat thread: the client's line, then Tcules' reply, as a conversation. Built from scratch. Live from Strapi (`shared.chat-thread`), Home first.
- [x] **O.5a** Retire `VoiceLedger`: `/expertise/healthtech`'s hard-parts band moves to the existing ruled
      tile set it already looks like; About's unused code path, the specimen and its token layer go. Done
      17 Nov: the component, specimen and tokens are gone; healthtech renders ListTiles.
- [x] **O.6** Client-logo marquee: a `ticker` arrangement of `LogoGrid`. On every live logo band (decisions/2026-11-23-client-logos-are-the-ticker). No hero needs logos (owner, 25 Nov 2026).
- [-] **O.7** ~~The six sides of a B2B product: the wheel and its six annotated sides (SaaS).~~ Dropped: the
      autonomy ladder (O.8) replaces it (owner, 25 Nov 2026).
- [x] **O.8** How much the software does on its own: the autonomy ladder and the AI receipt (SaaS).
      `AutonomyLadder`, from the Expertise zone's Autonomy Ladder section in Strapi.

### Component updates

- [x] **O.9** `ListCard`: the stage rows (stage drawing, link on the right) and the "first step" strip under them. Live as `Stages`; replaces the situation gateway (decisions/2026-11-23-stages-replace-the-situation-gateway).
- [x] **O.10** `EngagementOptions` `plans`: prices, one highlighted plan. Live (decisions/2026-11-19-three-ways-are-priced-plans).
- [x] **O.11** A legend marker for keep / fix / rebuild (MVP "Your prototype is the brief"). Built as `AreaMark`
      (/design/area-mark) and ListCard `verdict`; live on MVP.

### To design

- [x] **O.12** MVP "Your demo works": our own drawing. `ov-mvp-development-underneath`, live on MVP.
- [x] **O.13** MVP "Your prototype is the brief": our own drawing. `ov-mvp-development-prototype-brief`, live on MVP.
- [~] **O.14** How we work "The engagement moves with your product": our own drawing, and a lighter
      arrangement than the 2 × 3 ruled facts. Live (drawing across the band, six tiles under it); the
      drawing needs improving (owner, 25 Nov 2026).
- [x] **O.15** The text-only tile sets on How we work: give each set a shape. The terms keep their drawings
      (decisions/2026-11-24-how-we-work-takes-the-overhaul); What stays the same stays text only
      (decisions/2026-11-25-what-stays-the-same-is-text-only). About's sets move to its new design (O.21)
      and Contact's to its own work (O.23) (owner, 25 Nov 2026).
- [x] **O.16** Stage drawings (about 10 unique across the six stage bands) and the four free-tool drawings.
      All 22 overhaul scenes are drawn (stages for every page, SaaS included); the tool drawings are in
      `wyg-tool-*`.

### Pages

- [x] **O.17** Home Live from Strapi (23 Nov 2026).
- [x] **O.18** The service-page skeleton, then Product Design, MVP Development and Product Modernisation Live from Strapi (decisions/2026-11-24-service-pages-take-the-overhaul).
- [x] **O.19** B2B SaaS expertise from Strapi, without the framework band until the new framework
      (decisions/2026-11-26-b2b-saas-takes-the-overhaul-without-its-framework).
- [x] **O.20** How we work Live from Strapi (decisions/2026-11-24-how-we-work-takes-the-overhaul).
- [ ] **O.21** About (deferred until Jatin's update; owner, 24 Nov 2026)
- [x] **O.22** Careers Live from Strapi (decisions/2026-11-24-careers-takes-the-overhaul).
- [ ] **O.23** Contact: built as F.8 in the form system below.

### On hold

- `Accordion`'s circled open/close buttons: not decided.

---

## Now: the form system

From the forms review with Jatin on 26 Nov 2026 (Granola: "Website forms system, CTA strategy, and Figma
seat renewal") and Devagya's answers the same day. The spec it builds on is `docs/specs/EnquiryForms.md`;
everything in it already on `main` (#322 to #327) stays.

**How it ships.** Every step lands on `main` (staging) only. The complete system, P1 and P2, is reviewed
with Jatin once, after P2. Nothing goes to `new-cms` (production) before that approval; then one new-cms
PR per step, in this order.

### P1 · Building blocks

- [x] **F.1** Shared form store. Sent state per form type, sales and careers kept apart, surviving reloads
      and other pages; careers stays out of the sales rule. Sales forgets at the end of the next business
      day (it follows the "We reply within a business day" promise); careers after 30 days (no reply
      promise yet). The prompt names the date it was sent. The page form and the bottom sheet are one
      form, typing included; typed text lives in memory on the page only, never in storage. Each
      submission is tracked once. Storage reads and writes go through one consent check, so the cookie
      banner (backlog) connects in one line. Built in `lib/form-store`, `lib/form-sent` and `lib/storage`
      (decisions/2026-11-27-form-store-sent-and-drafts; #350).
- [x] **F.2** Remove the intent picker: the page and the button pressed are already captured. Supersedes
      decisions/2026-11-25-intent-picker-is-a-dropdown with a new `/decide` entry; `intent_change` goes.
      Intent removed entirely (Devagya, 27 Nov): decisions/2026-11-27-enquiries-carry-no-intent; #351. The site
      no longer reads it; the CMS's intent collection and fields go in tcules-cms-2026 #11 once this is live.
      "Work email" stays as it is.
- [x] **F.3** Smarter fields, in the shared controls so every form gets them: `https://` shown at the start
      of a link field and stripped from a pasted link; the right keyboard and autofill per field; phone
      with a country code, digits only, validated; a suggestion for a mistyped email domain; spaces
      trimmed; a file field states its types and size before upload. Errors still show on submit only.
      Built (decisions/2026-11-27-smarter-form-fields; #352). The file rule is ready for F.7's CV field; the
      phone field shows today only on the contact form variant, which no live page uses yet (F.8).

### P1 · Design first (mocks, owner review, then build)

- [x] **F.4** Sent, and send another: one experience for the page form, the bottom sheet and any later
      dialog. The sent message, the "You've already sent this, send another?" prompt on a later visit, the
      CTA showing the form was sent, and "How did you hear about us?" after sending, brought back from
      `design/enquiry-popup`. Built (#355). The CTA does not show the form was sent: the state is a quiet
      tag on the form only (decisions/2026-12-02-form-status-is-a-quiet-tag).
- [x] **F.5** Phone: a bottom sheet opens on every CTA, whether or not the page has a form, linked to the
      page's form when it has one. The submit button stays in a footer; the sheet fits the space above the
      keyboard and the field being typed in stays in view. Built (#355; decisions/2026-12-02-phone-sheet-foot).
- [x] **F.6** Laptop: decided by Jatin's spec (19 Dec): a review scrolls to the page's form, capacity and
      quote open a popup. Built in F.19.
- [ ] **F.7** Careers application experience, designed from scratch. Assumed fields until Jatin gives the
      real ones: CV, portfolio link, two or three qualifying questions, the role. How the role is
      chosen (chips, a dropdown or something else) is decided in this design. Jatin decides the fields.
- [x] **F.8** Contact page: port the overhaul's design. Its hero form is the page form the bottom sheet
      links to. Job applicants are led to Careers: a clear route on the page before the form, and
      Contact's form is sales only, so applications stop arriving as "New client inquiry". Built (#357): the engagement question (decisions/2026-12-02-contact-is-a-sales-form,
      still proposed), the hero's texture behind the form, the phone on every form, and the phone
      field redesign. The phone came off every form on 3 Dec (Jatin; decisions/2026-12-03-forms-ask-no-phone):
      the field stays built behind `asksPhone`. The bands the CMS cannot hold yet, the form head and the engagement copy are
      stand-ins (`content/sources/strapi/contact-stand-in.ts`) until /ship-section; the CMS takes
      `intent` with F.9 (held back in `strapi/client-contact.ts` until then).
- [ ] **F.9** Emails per form type (CMS `client-contact-emails.ts`). Internal notifications with their own
      subject, labels and fields for sales, careers and privacy (today a careers application arrives as
      "New client inquiry", with client labels, the role as a slug, the portfolio twice and three "Not
      provided" rows: Jatin's sample in #tcules-website, 26 Nov). Designed HTML acknowledgements for clients
      and candidates. Designed and tested in Gmail on 2 Dec (canvas PttbKqYgYZubiWnGG2ta6v, Round 4); the
      rulings and Rakesh's review are in docs/research/forms-review-2026-12-01.md and the 2026-12-02
      decisions. Next: build in the CMS (worktree tcules-cms-form-emails), then F.18 on the website.
- [x] **F.18** Replaced by F.19: Jatin's spec puts the intent in the link, not the button's words, and
      keeps the page form's heading fixed. Was: the website's half of the 2 Dec rulings (decisions/2026-12-02-intent-comes-from-the-button,
      2026-12-03-forms-ask-no-phone):
      - each button passes its intent (`review`, `capacity` or `quote`) with its `cta_id`; Contact's
        engagement question (F.8) sets it there, opening on `unsure`;
      - the form section's heading, lead and button follow the button pressed, without changing the
        section's height, and focus moves to the heading. The first copy is written to be relevant; Jatin
        edits it in the CMS;
      - no phone on any form (Jatin, 3 Dec: decisions/2026-12-03-forms-ask-no-phone, done in its own PR);
      - careers sends the page it was applied from;
      - role and intent go to the CMS as fields, never as text in the message ("Role:", "Proof of
        work:"); HubSpot gets intent.

      Needs the CMS fields from F.9 first. How a button declares its intent is decided in this step.

- [ ] **F.19** Jatin's commercial enquiry spec v1.0 (19 Dec; docs/research/enquiry-spec-2026-12-19.md;
      decisions/2026-12-21-commercial-enquiry-follows-jatins-spec), without booking:
      - [x] website: intent in the link, the entry matrix, the popup and sheet with the intent's words and
            proof, the form per intent with the NDA chip, request keys, receipts with the optional step,
            `enquiry_accepted`, the heard-about question and the stored send removed
            (worktree tcules-enquiry-spec, local);
      - [x] CMS: intent, NDA, start window, brief link and request key on Client Contact; replayed
            sends; the receipt's key and `updateClientContactDetail`; the delayed plain acknowledgement;
            Enquiry Settings (worktree tcules-cms-enquiry-spec, local);
      - [x] website: the split popup, the full-height phone sheet, the message-and-reply sent view, and the
            message required with an NDA too (decisions/2026-12-24-enquiry-popup-is-split,
            2026-12-24-nda-request-needs-a-message);
      - [x] review with Jatin, 24 Dec;
      - [ ] CMS: the redesigned form emails (tcules-cms-2026, local); deploying them changes live emails;
      - [ ] at go-live: the "Add design capacity" and "Ask for a quote" buttons in the CMS link to
            `/contact?intent=capacity` and `/contact?intent=quote` (today `#enquiry`), and the Tag Manager
            lead trigger takes both names (guide § 4);
      - [ ] later: booking on the review receipt; holding the acknowledgement once a person has replied.

### P1 · Build, then waiting on Jatin

- [ ] **F.10** Private CV storage: a private R2 bucket, not the public media bucket. Code plus a one-page
      setup sheet (bucket, a token scoped to it, Railway variables, a lifecycle rule that deletes CVs after
      six months) for Devagya and Jatin to follow, as Jatin owns Cloudflare. Six months is a proposal;
      Jatin decides. Until it is set up, the careers form works on staging with uploads off.
- [x] **F.11** Analytics: the forms' events reviewed end to end against the live Tag Manager container
      and cut to what answers a question (Devagya, 3 Dec: "wondering if you've overdone things"). Seven
      events in visit order, `cta_click` to `generate_lead`, with `intent` where the form holds one; no
      sheet, already-sent or send-another events (the button press and the form view already say it);
      `submission_accepted` and `form_submit_attempt` gone, `form_send_error` added. Fixed: a send from the
      sheet now carries its button's `cta_id`, and every lead would have counted twice in GA4 and Google
      Ads once live (the old window-event listener and the data layer). docs/specs/EnquiryForms.md § 6,
      with the Tag Manager changes its owners make. #359. The footer newsletter sends `newsletter_signup`
      on a confirmed sign-up (3 Dec), so sign-ups stay in GA4 when its own form tracking goes off at F.17.

### P2 · CTAs inside Insights articles (after P1)

The options and variations are on the overhaul canvas (`insight-cta`, `insight-cta-var`). Approach B, one
box inside the article, was preferred on 26 Nov. The box variants need more thought before any build.

- [ ] **F.12** The box inside the article: variants that suit the content best. Not the author card (B2):
      it promises a conversation with the author we cannot keep (Jatin, 26 Nov).
- [ ] **F.13** Strapi rich-text support so editors place the box where it fits.
- [ ] **F.14** Links in the text that jump to the form carry a marker (A1's down-arrow ring).
- [ ] **F.15** The phone's bottom bar steps aside while the box or the form at the end is on screen.
- [ ] **F.16** Insights rich-text layout improvements.

### Then

- [ ] **F.17** One review of the whole system with Jatin on staging. After approval, a new-cms PR per step.
      - [ ] at go-live: bring `docs/decisions/` on `new-cms` level with `main`, in a PR of its own: every
            missing ruling and every changed one (51 and 4 on 22 Dec 2026; compare again on the day)
            (owner, 22 Dec 2026)

      **Tag Manager and GA4 changes**, for the container's owners. Exact steps, menu by menu, in
      docs/guides/tag-manager-forms-setup.md (§ numbers below). Tag Manager loads on production only, and
      production has the new form events only once F.17's new-cms PRs ship, so the steps fall into three
      groups by when they can be done.

      **GROUP A · DO NOW. Safe before F.17: each does nothing until the new events reach production.**
      - [ ] § 1 GA4: register nine custom dimensions (`cta_id`, `placement`, `destination`, `form_type`,
            `trigger`, `intent`, `field_names`, `reason`, `origin_route`).
      - [ ] § 2 Tag Manager: seven Data Layer Variables for those parameters.
      - [ ] § 3 Tag Manager: one trigger and one GA4 event tag for the seven new events (the six form
            events and the footer newsletter's `newsletter_signup`).
      - [ ] § 4 Tag Manager: `cta_id` and `intent` on the existing lead tag, which keeps the name
            `form_submission` (Devagya, 3 Dec).
      - [ ] § 5 Tag Manager: Hotjar and Factors.ai deleted (Jatin, 17 Nov;
            decisions/2026-11-17-tracking-loads-after-the-page); the Google tag fires once per page; the
            old site's leftovers deleted; Audit Tool changes kept out; publish.

      **GROUP B · ON THE DAY F.17 GOES LIVE. Not before.**
      - [ ] § 6 GA4: Form interactions off, after checking `form_submit` is not a key event.
      - [ ] § 7 One real enquiry: one `enquiry_accepted`, one GA4 `form_submission`, one Google Ads
            conversion.

      **GROUP C · AFTER § 7 PASSES. Never before F.17: until then this listener counts production's leads.**
      - [ ] § 8 Tag Manager: delete the old lead listener (Custom HTML, `tcules:client-contact-success`).

### Waiting on others

- Jatin: the careers fields; dialog yes or no; how long CVs are kept; the Cloudflare setup with Devagya.
  At F.17, edits to the first-draft copy: the acknowledgements' next steps per intent, the "While you
  wait" items per page, and the form section's copy per button. The email recipients are set by Devagya
  in the CMS's Form Email Settings (decisions/2026-12-21-form-email-recipients); at F.17 Jatin confirms
  keeping them editable there, which departs from his spec's "controlled application settings".
- Cookie consent banner (backlog): F.1 is built ready for it.

### Not now

- Google Sheets copy of careers applications: skipped for now (Devagya, 26 Nov).

---

## Follow-ups from 26 Nov 2026

- [x] Prerender pages, refreshed by the CMS webhook (#334, new-cms #339). Railway confirmed: replicas 1,
      default build command, `CMS_REVALIDATION_SECRET` set, build log shows `build-preflight: CMS readable`.
- [ ] Staging's own Strapi webhook (`<staging>/api/revalidate`, staging's secret). Staging did not pick
      up the B2B SaaS publish; production did. Needed before #334, which keeps pages until a webhook
      expires them.
- [-] What `kinds:check` surfaced once pages were prerendered (#334). Dropped: `_pages` and `kinds:check`
      are removed (#341, new-cms #342; decisions/2026-11-26-pages-corpus-removed).
- [ ] `npm run test:cms-cache` still expects 413 at the old 256 KB webhook limit; #272 raised it to 8 MB.
      Update the test.
- [x] `_pages` removed from both branches; `/contact` and share cards read the CMS (#341, new-cms #342).
      The CMS Contact Page query made public, published only (tcules-cms-2026 #10). The `main` slug guard
      from #341 taken out again (#343, new-cms #344): unpublishing in the CMS is the control.
- [ ] Remove the corpus page templates nothing renders any more: `HomePage`, `AboutPage`, `OfferPage`,
      their planning code (`plan.ts`, `kinds.ts`, `CopyBands`, `OfferBands`, `BandView`) and whatever
      only they import. Two PRs (main, new-cms); prove the blast radius (no route changes).
- [ ] Node 22 on Railway: `sanitize-html@2.18.1` needs Node 22.12+, Railway builds on 20.20.2 because
      `engines` says `>=20.11.1`. Raise `engines.node` to `>=22.12.0` (two PRs), then check the next
      staging and production deploys, rich text pages first.
- [ ] CMS content gaps the build log reports (CMS edits, not code): no client logo for Doodle, Knovos
      and SafeXpay on `/case-studies`; the six "why" cards have no illustration on about 40 service,
      expertise and audit pages; `/careers` form success copy is missing; three `/expertise` directory
      cards (Content, Knowledge & Discovery; EdTech & Learning; ClimateTech & Energy) have no image.
- [ ] tcules-cms-2026: four tests fail on the deployed branch (`migration/case-study-staging-20261104`):
      Client Grid, Offer Sheet, Service Card, Shared Hero. They failed before #10.
- [ ] B2B SaaS: compare the overhaul with the live page band by band, every field, after the content script
      missed the testimonial band's Clutch rating (fixed 26 Nov). The ladder caption's "Hand over, Govern
      and Grow" stays for now (Devagya, 26 Nov).
- [ ] `new-cms` has no branch protection; 46 commits reached it without a PR. Protecting it like `main`
      is Devagya's call, after telling Mihir.

---

## From the call on 3 Dec 2026

Notes: docs/research/call-2026-12-03-hero-marquee-aeo.md (Granola: "Design is becoming code: hero text and
marquee refinement").

- [ ] **C.1** Hero text section around "Design is becoming code": explore layouts and ways to visualise the
      title line (references first, then mocks on a canvas). Which hero (home only?) to confirm.
- [ ] **C.2** Client-logo marquee: remove the context line above the ticker. Decide first: the home hero only,
      or every ticker (then a `LogoGrid` change and a `/decide` entry).
- [ ] **C.3** Agent-readiness research: the AEO tool discussed (CDN or own middleware), whether it is a
      one-time job or ongoing, and how readable the site is to an agent today. A perspective by 10 Dec 2026.
- Form events in Tag Manager for production: already F.17 above.

---

## Backlog — after the overhaul

- [ ] Level-2 sub-services, 26 pages (`/services/<line>/<service>`), from existing components (owner, 4 Nov 2026).
- [ ] Branded case study cards, an experiment on Linear's concept (owner, 3 Nov 2026).
- [ ] Tools in the listings, looking like tools rather than standard cards (owner, 3 Nov 2026).
- [-] CTA modal: the enquiry form in a dialog on desktop, a bottom sheet on mobile (owner, 5 Nov 2026).
      Moved into the form system as F.5 and F.6.
- [ ] Cookie consent banner: not designed yet (owner, 31 Oct 2026).
- [ ] From the Jatin review, 22 Oct: a Stripe-like bento of visual-heavy vertical cards · an "Ask AI" feature
      for learning about Tcules on the site · the reply-style form redesigned as an AI chat window.
- [ ] /contact: an animation that celebrates a sent enquiry as the panel turns into the next steps
      (owner, 1 Nov 2026). Reduced motion and decisions/2026-10-19-hover-is-a-move apply; anything beyond
      transform-only motion needs a new ruling.
- [ ] /contact: pre-fill the form from the page the visitor came from (owner, 31 Oct 2026).
- [ ] Rewrite ch05 §9 placement specs from the shipped components (addendum B6; owner, 4 Nov 2026).
- [ ] Note, not yet graded (owner, 21 Dec 2026): the enquiry form's fields end with an empty gap. A field
      with a visible label stacks label, hint, control and message at `tight`, and the message row (the
      empty live region, always mounted) still takes a `tight` gap after the control
      (`FieldGroup` in patterns/EnquiryForm/EnquiryForm.tsx, the branch after `fill`). So every such field
      is 8px taller than its parts, and the gap to the next field reads as the form's step plus 8.
      Measure which forms and pages it reaches before deciding a fix.
- [ ] The /design sandbox brought up to date and organised (owner, 21 Dec 2026). Every specimen shows the
      component as it ships today, on the bands live pages use (the enquiry form specimen still draws its
      forms on islands, retired for the enquiry close on 18 Nov: decisions/2026-11-18-enquiry-close-is-an-ink-band),
      with retired states removed. The index grouped by tier and by job, so a reviewer finds a component
      and its current states without scrolling past history.
- [ ] Shared context between chats (owner, 3 Dec 2026). What is said in one Claude chat does not reach the
      others, even in the same folder: Claude's memory is read once when a chat opens and lives on one
      computer only, and work in an unpushed worktree is invisible to every other chat and teammate. Seen
      on 3 Dec: F.9's Round 5 went to Jatin and the F.10 change ("Careers asks for a CV link; F.10 dropped",
      unpushed in tcules-intent-button) were both missed by a chat building F.11. Wanted: context that
      reaches every chat live, without spending much agent time on it. Proposed, not decided: a draft PR the
      moment an item starts; one pinned "live status" thread for news that is not code (a GitHub issue,
      public since the repo is, or Slack); a `CLAUDE.md` rule and a session-start hook that prints both.

**Content asks, addressed later.** The design is content-agnostic, so nothing here blocks the work:
`TESTIMONIAL-REGISTER-V10.csv` (quote text behind the v10 quote IDs) · anything logged in
`docs/content-changes.md`.

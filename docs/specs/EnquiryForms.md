# Enquiry forms: types, pickers, buttons and tracking

> **The commercial enquiry follows Jatin's spec, 21 Dec 2026**
> (docs/research/enquiry-spec-2026-12-19.md; decisions/2026-12-21-commercial-enquiry-follows-jatins-spec).
> For a sales enquiry it holds over everything below: the intent is in the link (`#enquiry`, or
> `/contact?intent=`), capacity and quote open a popup on a laptop, the receipt replaces the sent view,
> and the lead event is `enquiry_accepted`. Careers and privacy are as below.

> **Superseded in part, 27 Nov 2026.** Enquiries carry no intent (decisions/2026-11-27-enquiries-carry-no-intent;
> docs/TRACKER.md F.2). Everything here about intents is retired: the picker (§ 4), `?intent=` and the
> intent preselection (§ 2), `intent` and `intent_initial` (§ 5), the intent parameters and
> `intent_change` (§ 6), the Enquiry Intent collection and `defaultIntent` (§ 7), and the intent edge
> cases (§ 9). Form types, `cta_id`, `entry_route`, the privacy form and HubSpot for sales only stand.
>
> **Intent recorded again, 2 Dec 2026** (decisions/2026-12-02-intent-comes-from-the-button, superseding the
> 27 Nov entry): four values, `review`, `capacity`, `quote` and `unsure`, taken from the button pressed and
> chosen only on Contact. The picker, `?intent=`, `intent_initial` and `intent_change` stay retired. § 6 is
> current as of F.11 (3 Dec 2026), after a review of the whole analytics set and the live Tag Manager
> container.

## 0 · Front matter

|                     |                                                                                                                                                                                                                                                                                                                       |
| ------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Scope**           | Site-wide behaviour. Touches `EnquiryForm` (pattern), the buttons that lead to it, `LongformPage` (the legal pages' close), the `/contact` page's form, the API route, Strapi and the GTM data layer                                                                                       |
| **Status**          | `approved` (Devagya, 25 Nov 2026). Points for the staging review in § 11                                                                                                                                                                                                                                                                     |
| **Source**          | Jatin's "Form & CTA Experience Prototype" (`tcules-form-experience-live-style.html`, 20 Nov 2026) for the behaviour. Devagya's answers of 25 Nov 2026 for what to take from it. The look comes from our design system |
| **Written**         | 25 Nov 2026, by Claude Code for Devagya                                                                                                                                                                                                                                                                               |
| **Rulings it keeps** | 2026-10-16 form errors on submit only · 2026-10-19 form choices are chips · 2026-10-28 enquiry card has no title and no placeholders · 2026-10-29 forms only on the island · 2026-11-20 buyer pages close on the form                                                                                              |

## 1 · The problem, in one paragraph

A reader decides to get in touch at a specific moment: a service page's "Start with a pilot", a guide
about UX audits, an open role. Today every one of those buttons lands on the same form, which knows the
page it sits on but not what the reader clicked or meant. Sales sees "an enquiry". Careers and privacy
requests either borrow the sales form or have nowhere to go. And nothing tells us how many people
click, start, give up or send. This work makes each form know **what the reader came for**, lets them
**correct it** when there is a real choice, sends **privacy requests** through their own form, and
**measures the journey** from the click to an accepted send.

## 2 · Behaviour: what a button does

**Every ask takes the reader to a form on a page.**

| The button is… | What happens |
| --- | --- |
| An ask (a call to action) on a page **that has its own form** | Scrolls to the page's form, selects the button's intent in the picker (§ 4), and moves focus to the form's picker group (the phone keyboard stays closed until the reader picks a field). The URL hash becomes `#enquiry`, so the back button returns the reader to where they were |
| An ask on a page **with no form of its own** | Goes to `/contact`, carrying the intent in the URL (`/contact?intent=start-pilot`). The page it came from and the button are kept for 30 minutes in the tab's session storage, because a client-side navigation leaves no referrer. `/contact` selects the intent and records both |
| The **nav's ask** ("Book a free product review") | Same rule as any ask: scrolls on a page with a form, goes to `/contact` on one without |
| The nav's **Contact** menu item, and the footer's | Always goes to `/contact`. It names a page and is not an ask (rule already in code since 18 Nov) |

Every ask stays a real link (`#enquiry` or `/contact?…`). A new tab, a modified click, a crawler or a
page whose script never loaded all still reach a form. The scroll and the preselection are an
enhancement on top of a link that already works.

**Which pages have their own form.** Every buyer page closes on the form already (2026-11-20): services,
audits, tools, glossary, About, home, and the insights family. **Insight articles get the form at the
bottom with a relevant default** (§ 4). Careers keeps its application form. The legal pages gain the
privacy form (§ 6). The build starts by listing every route and whether it has a form, and the list
goes in the PR, so "a page with no form" is a known list rather than a guess.

## 3 · Form types

One `EnquiryForm`, configured by type. A type decides the fields, the picker's options, the submit
label and how the submission is tagged.

| Type | Lives on | Fields | Picker | Submit label |
| --- | --- | --- | --- | --- |
| **Sales** | Every buyer page and `/contact` | Name, email, "What are you working on?", link (optional). As today | Ways to work with us (§ 4) | As today |
| **Careers** | `/careers` | As today's application: name, email, link to work (required) | Open roles, plus **General application, always**, as the role chips it has today | As today |
| **Privacy** | Privacy policy, cookie policy, terms of use | Name, email, "What do you need help with?" | Hidden while it has one option; appears by itself when the CMS gets a second (§ 4) | "Send" |

The privacy form follows the forms-only-on-the-island ruling: the legal pages close on the island,
with no drawing. The 28 Oct ruling also holds: the form card carries no title and no placeholders. The
privacy close's heading and line sit on the island beside the form, as on every other close.

"How did you hear about us?" keeps its place; Devagya supplies its options.

## 4 · The picker

**The pattern, from the prototype's dropdowns.** Each form type has its own short list of **intents**.
An intent is what the reader wants to do, in their words, never a product name. Every button carries
one intent. Every page has a default intent for when the reader arrives without a button. The form opens
with that intent already chosen, and the reader can change it.

**Shown only when there is a choice.** A type with two or more options shows the picker. A type with
one option shows nothing: no picker and no "your selected interest" line. The one intent is recorded
silently. The rule is computed from the option count, so adding a second privacy option in Strapi makes
the privacy picker appear with no code change.

**Sales options, starting list** (from the prototype, editable in Strapi; see § 12, question 2):

1. Discuss a project
2. Start with a pilot
3. Scope a project
4. Embedded design team
5. Discuss a UX audit
6. Discuss a paid prototype review
7. Request an introductory call

**Careers options:** one per open role, taken from the roles the careers page already lists, then
**General application**, always last and always present. With no roles open, General application is
the only option, so the picker hides and the form still takes applications.

**Defaults:**

| Page | Default intent |
| --- | --- |
| A service page | Discuss a project |
| An audit page | Discuss a UX audit or Discuss a paid prototype review, chosen per audit in Strapi |
| An insight article | Its own default, set per article in Strapi; falls back to Discuss a project. A UX audit guide defaults to Discuss a UX audit |
| Home, About, hubs, `/contact` with no `?intent` | Discuss a project |
| `/careers` | The role whose button was pressed, else the first open role, else General application |

A button's intent always beats the page default. A reader's own change always beats both, until the
page is left.

**How it looks.** A **dropdown** (Devagya, 25 Nov), the form's first row, above the fields: a native
`<select>` dressed in the form's field style, showing the chosen intent. It reads as the line the
prototype has ("Your selected interest"), so the reader sees at once what the button promised and can
change it in one tap. A native select gives every phone its own picker wheel or sheet. This ruling
covers the intent picker; the 2026-10-19 chips ruling continues to govern the form's other pick
questions, such as "How did you hear about us?"

## 5 · What gets recorded with every submission

Kept as today: `origin_route`, `placement`, `family`, `service_or_audit`, `referrer`, `campaign`.

Added:

| Field | Holds |
| --- | --- |
| `form_type` | `sales`, `careers` or `privacy` |
| `intent` | The intent at submit |
| `intent_initial` | The intent the form opened with, so we can see when readers correct it |
| `cta_id` | The button pressed: `{page}_{placement}_{intent}`, or `direct` when the reader scrolled to the form themselves |
| `entry_route` | For `/contact` only: the page the reader came from (the `from` parameter) |

**Where each type goes.** Every submission is saved as a Strapi client-contact entry, and Strapi's
notification worker emails the team (`tcules-cms-2026`, `src/utils/client-contact-emails.ts`), with an
acknowledgement to the sender.

| Type | Strapi entry | Team email | Sender's acknowledgement | HubSpot |
| --- | --- | --- | --- | --- |
| Sales | Yes | "New Client Inquiry", as today | "We've received your enquiry", as today | Yes, with the new fields as properties |
| Careers | Yes | Subject names the application and the role | Worded for an application | Only sales goes to HubSpot |
| Privacy | Yes | Subject names the privacy request | Worded for a privacy request | Only sales goes to HubSpot |

The API sends to HubSpot when `form_type` is `sales`, and only then. Careers applications go to HubSpot
today (they post to the enquiry endpoint); this moves them to Strapi and email alone. HubSpot gains
properties for `intent`, `intent_initial` and `cta_id` (Devagya creates them; I list the exact names in
the PR). Each type's team email has its own recipients (Devagya, 21 Dec 2026; decisions/2026-12-21-form-email-recipients): sales to hello@, Jatin, Rakesh, Anshu and Yash; careers to hello@, Jatin and Shoghi; privacy to hello@ and Jatin. A test address (devagya+test@tcules.com) emails only Devagya. The lists and the test addresses are edited by hand in the CMS's Form Email Settings.

## 6 · Analytics events

Rewritten 3 Dec 2026 for F.11, after a review of everything the forms send and of the live Tag Manager
container (`GTM-KMJSP983`, version 18). This is what `src/lib/analytics.ts` pushes to the data layer.
**Every event answers a question someone asks of the reports, and nothing else is sent:** which buttons
bring enquiries, how many who see a form start it and send it, what stops them, and what each enquiry is
about. Events carry names and IDs only; what the reader types stays in the form. The page is not a
parameter, because GA4 records the page of every event on its own; the lead keeps `origin_route` only
because the container's lead tags already read that name.

The push happens on every environment, so a staging review can read `window.dataLayer` in the console.
Tag Manager loads on live only, after the page is ready (lib/tracking-start), and replays whatever was
queued before it arrived.

Tag Manager remembers a pushed value until the page reloads, so each push also clears every parameter its
event does not carry (as `undefined`). In the console those keys show on every event; they are not sent.

### 6.1 · A visit, in order

| # | The visitor | Event | Parameters |
| --- | --- | --- | --- |
| 1 | opens a page | `page_view` | sent by the Google tag itself, not by the site |
| 2 | presses an enquiry button (a link to this page's form or to /contact) | `cta_click` | `cta_id` (`{page}_{placement}`), `placement` (`hero`, `band-3`, `nav-menu`…), `destination` (`inline`: scrolled to this page's form; `contact`; `sheet`: the phone's enquiry sheet opened) |
| 3 | sees a form, at least half of it, once per form type per page | `form_view` | `form_type` (`sales`, `careers`, `privacy`), `trigger` (`cta`: a button brought them; `scroll`: no button, including a form already in view on arrival; `send_another`: it came back after "Send another enquiry"), `intent` |
| 4 | clicks or tabs into a text field, once per form type per page | `form_start` | `form_type`, `intent` |
| 5a | presses send with fields to fix | `form_validation_error` | `form_type`, `field_names` (comma-separated: `email,name`) |
| 5b | presses send with every field right, and it does not go | `form_send_error` | `form_type`, `reason` (`verification`: the bot check failed; `server`: the site refused it; `network`: it never reached the site) |
| 6a | sends a sales enquiry and the site confirms it (never before), once per send | `enquiry_accepted` | `origin_route` (the page it was sent from), `placement` (`enquiry`: the page's form; `sheet`; `contact`), `cta_id` (absent when they scrolled to the form; a send from the sheet carries the button that opened it), `intent` |
| 6b | sends a careers application, confirmed | `application_submitted` | as `enquiry_accepted` |

A privacy request has events 3 to 5 and no 6: it is neither a lead nor an application.

Outside the enquiry journey, the footer newsletter sends one event, `newsletter_signup`, with no
parameters, once the site confirms the sign-up (added 3 Dec 2026). GA4's own form tracking counted this
form until now; it goes off at F.17, and this event keeps sign-ups in the reports.

`intent` is one of `review`, `capacity`, `quote` or `unsure` (decisions/2026-12-02-intent-comes-from-the-button),
read from the form's control named `intent`: Contact's engagement question (F.8) now, the button pressed
once F.18 lands. Where a form holds none, the parameter is left out. There is no `intent_change`.

The OpenAI pixel hears a sales lead directly (`lead_created`), outside Tag Manager.

### 6.2 · What Tag Manager does with them

What the live container does today, and what it should do. Its owners make these changes, step by step
in docs/guides/tag-manager-forms-setup.md; the site
needs none of them to keep counting leads, because `generate_lead` arrives under the name and with the
`origin_route` and `placement` the existing tags already read.

| Event | GTM trigger | GTM tag, today | Should be |
| --- | --- | --- | --- |
| `page_view` | Initialization | Google tag `G-LVLFBKRT38`, page view on. It also fires on Consent Initialization, All Pages, a `/blogs-new` page view, a form submit and `ajaxComplete` | Initialization only |
| `cta_click` | Custom Event `cta_click` | none | GA4 event tag `cta_click` |
| `form_view` | Custom Event `form_view` | none | GA4 event tag `form_view` |
| `form_start` | Custom Event `form_start` | none | GA4 event tag `form_start`, with GA4's own form interactions switched off |
| `form_validation_error` | Custom Event `form_validation_error` | none | GA4 event tag `form_validation_error` |
| `form_send_error` | Custom Event `form_send_error` | none | GA4 event tag `form_send_error` |
| `generate_lead` | Custom Event `generate_lead` | GA4 event tag sending `form_submission` (`origin_route`, `placement`); Google Ads conversion `AW-11278509028` | the same two, the GA4 tag also sending `cta_id` and `intent` |
| `application_submitted` | Custom Event `application_submitted` | none | GA4 event tag `application_submitted` |
| `newsletter_signup` | Custom Event `newsletter_signup` | none (GA4's form interactions count the form's submit today) | GA4 event tag `newsletter_signup` |

One GA4 event tag can carry all seven of the new events: trigger on a Custom Event matching
`^(cta_click|form_view|form_start|form_validation_error|form_send_error|application_submitted|newsletter_signup)$` as a regex,
event name `{{Event}}`, and every parameter above mapped from a Data Layer Variable (a missing one is
simply not sent). The parameters to register in GA4 as event-scoped custom dimensions: `cta_id`,
`placement`, `destination`, `form_type`, `trigger`, `intent`, `field_names`, `reason` and
`origin_route` (skipping any already registered). Key events in GA4: `form_submission`, as today. The
Google Ads conversion stays as it is.

**Fixed before it reached production: every lead counted twice.** The container's custom HTML tag
listens for the site's `tcules:client-contact-success` window event and pushes its own `generate_lead`,
and since F.1 the form pushes one too, so each send would have fired the GA4 tag and the Google Ads
conversion twice once the form system went live. The site no longer sends the window event (3 Dec 2026),
so that listener tag is dead and can go.

## 7 · Strapi changes

Built the proper way, through fields and components (no workarounds), in `tcules-cms-2026`. Devagya
deploys.

- **Enquiry intent** (collection): `label`, `key` (stable, used in tracking), `formType` (`sales | careers | privacy`), `order`. Seeded with the § 4 lists and one privacy intent.
- **The CTA button component** gains an optional `intent` relation. Empty means the page default.
- **Pages that carry a form** (service, audit, insight, home and so on) gain an optional `defaultIntent` relation.
- **Careers roles** stay where they are. The careers form's options are built from them, plus General application.
- The API accepts `form_type` and the new fields, and rejects an `intent` key it does not know, so a stale link cannot write an unknown intent into Strapi or HubSpot.
- **Client contact** gains `formType`, `intent`, `intentInitial`, `ctaId` and `entryRoute`, and the notification emails use `formType` for their subject and acknowledgement (§ 5).

## 8 · Accessibility

- The picker is a native `<select>` with a visible label ("What would you like to do?"), so its name and value are announced and every platform's keyboard and screen-reader support comes with it.
- When a button scrolls to the form, focus moves to the dropdown, and its label and chosen intent are announced. Where there is no picker, focus moves to the form's first field label group without opening a keyboard.
- Errors stay as ruled: on send only, all at once, focus to the first.
- Targets for WCAG 2.1 AA: the dropdown takes the field height (above 24), its label and value use the field tokens' contrast on each surface, and its focus ring is the field's.

## 9 · Edge cases to build against

- A link with an unknown `?intent=`: the page default is used and the bad key is dropped.
- A button pointing at an intent of another type (a sales intent on the careers form): the page default is used.
- Careers with no open roles: General application only, no picker.
- The reader changes the intent, scrolls away and presses another ask: the new button's intent wins, because it is a fresh statement of what they want.
- A page with two forms (none today): each keeps its own intent. The build refuses a second `#enquiry` anchor.
- Script blocked: links still land on `#enquiry` or `/contact?…`, and the form posts with the page default.

## 10 · Proving it

- `/design/enquiry-form` gains every case: each type, dropdown shown and hidden, preselected, changed, errors, on each surface.
- `npm run verify`, then `npm run build && npm run aria:check`, then `/audit-component EnquiryForm`, then `npm run shots -- enquiry-form`.
- A data-layer log on the dev server for one journey per type. I'll paste the event list in the PR so the events can be checked without opening GTM.
- Blast radius: build the base and the branch, diff every page, and list each page that changed.

## 11 · Points for the staging review

Devagya brings these up when reviewing the forms with Jatin:

1. **Who receives the careers and privacy emails.** Settled 2 Dec 2026, and again 21 Dec 2026 with Dhrumil removed and the lists editable in the CMS: decisions/2026-12-21-form-email-recipients.
2. **The wording of the seven sales intents** in § 4, which can be edited in Strapi.
3. **The wording Claude wrote:** the privacy close's heading, line and thank-you, and the careers and privacy emails' subjects and acknowledgements (CMS `client-contact-emails.ts`).
4. **Careers keeps its role chips** rather than the dropdown.
5. **The partnership form.** Parked on 25 Nov as a section of `/contact`, not a second form there. To decide: whether it ships, where it lives, its fields, and whether it is a fourth form type with its own emails (it would stay out of HubSpot, as careers and privacy do).

## 12 · Build order

Each step lands on `main` (staging) first.

1. **Analytics events** (§ 6), on the forms as they are.
2. **Strapi:** the intent collection, the button and page fields, the API (§ 5, § 7).
3. **Picker and button behaviour** (§ 2, § 4), for sales and careers, including General application.
4. **Privacy form** on the three legal pages (§ 3).
5. **Review on staging with Jatin and Devagya.** A review list per type: the route, the button to press, what the form should open with, what to change, and where the submission should arrive. The points in § 11 are on the list. Fixes from the review land on `main`.
6. **Live.** After approval, the `new-cms` PRs, one per step, in the same order. Strapi changes deploy before the site changes that read them.

Each rule above gets logged with `/decide` in the PR that applies it: an ask scrolls to the page form,
else goes to `/contact`; the intent picker is a dropdown and shows only with a choice; HubSpot receives sales submissions only; careers always offers General
application; privacy forms on the legal pages.

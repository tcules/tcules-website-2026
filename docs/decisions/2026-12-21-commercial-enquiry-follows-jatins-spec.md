---
title: The commercial enquiry follows Jatin's spec of 19 Dec 2026, without booking for now
date: 2026-12-21
status: active
area: [forms, content]
source: "Jatin's commercial enquiry spec v1.0 (Slack, 19 Dec 2026; verbatim in docs/research/enquiry-spec-2026-12-19.md). Devagya, 21 Dec 2026: \"calendar booking comes later since it is the least decided part. we'll go live without this for now\"; on suppressing the follow-up once someone has replied, \"yes\" (parked); \"i am the backend owner as well\"; on the page-to-proof mapping, \"sounds like you know what to do here\"; \"Jatin's spec supersedes previous decisions as required\""
supersedes:
  - 2026-11-25-asks-go-to-the-page-form
  - 2026-12-02-intent-comes-from-the-button
  - 2026-12-02-sent-question-counts-down
  - 2026-12-02-sent-record-keeps-name-and-email
  - 2026-12-02-form-status-is-a-quiet-tag
  - 2026-12-02-form-emails-boxed-and-light
dbf: []
dbf_status: none
enforced_by: review
---

Every commercial enquiry follows Jatin's spec (docs/research/enquiry-spec-2026-12-19.md). Where it and an
earlier ruling differ, the spec holds.
Two later rulings change parts of what follows: 2026-12-24-nda-request-needs-a-message (the message is
required with an NDA too) and 2026-12-24-enquiry-popup-is-split (the proof on a phone, Skip, the NDA line).

What it changes:

- **Intent is in the link, never in the button's words.** `#enquiry` is the page's own form, which is
  always the free product review; `/contact?intent=capacity|quote` names the others and is also the real
  fallback when scripts do not run. "Not sure yet" exists on Contact only.
- **Where a press goes.** A review on a page with a form scrolls there on a laptop (focus on the band's
  heading) and opens the sheet on a phone. Capacity, quote, and a review on a page without a form, open
  a popup on a laptop and the sheet on a phone. The nav's and footer's Contact item still goes to Contact.
- **The overlay carries the intent's words**: heading, line (a shorter one on a phone where it has one),
  the same proof line everywhere with only the Clutch rating linked. A labelled Close, Escape, and the
  first Back closes it. The page's own form keeps its band's heading and never changes with the button.
- **The form**: name, work email, website (optional), the intent's message label and hint, "Need an NDA
  first?" (picked, the message may stay empty and the send says "Request an NDA"), and a send in the
  intent's words. One draft per intent; the page's review form and the review sheet share theirs.
- **The receipt replaces the form** and says when we reply, with the address as text. At most one
  optional step, which never holds the enquiry up: capacity asks when someone should start, quote takes a
  link to a brief. The NDA and the neutral receipt (a message that mentions an NDA) ask nothing.
  "How did you hear about us?" is gone, and so is the sent record: nothing about a sales send is stored in
  the browser, and the receipt lasts as long as the tab.
- **Emails**: the acknowledgement goes about 90 seconds after the send, from the record as saved, in plain
  HTML and text with Reply-To hello@. The team's email keeps its card.
- **Analytics**: the lead is `enquiry_accepted`, once per enquiry, never for a replayed send; form events
  carry the surface; `optional_detail_saved` reports the step's type only.
- **The words live in the CMS** (Enquiry Settings), field by field over the spec's own, which the website
  keeps as its fallback.

Not in this release: calendar booking (the review receipt says we will email to arrange a time), and
holding back the acknowledgement once a person has replied. The page-to-proof mapping for emails starts
with the three defaults, one per intent, kept in the CMS.

**Why.** Jatin has the final approval (2026-10-22-rulings-valid-once-devagya-logs-them), and the spec is
that approval for the whole commercial enquiry. The earlier rulings each solved part of it; the spec
replaces them with one system, so a reader always sees the offer they chose, and a team member always
knows what was asked for.

**The mistake it prevents.** A form that says "Book a free product review" to someone who asked for a
quote; an intent guessed from a button's label, which breaks the day the label is reworded; a question
after sending that holds the reader up; and a name and email kept in the browser after the reader has
gone.

**How to apply.** A button that should open a commercial enquiry links to `#enquiry` (the review) or to
`contactHref(intent)` (lib/enquiry-intent.ts); nothing reads its words. Its copy is edited in the CMS's
Enquiry Settings, never in code. A new commercial form uses `EnquiryForm` with `intent`, so it gets the
intent's draft, words, receipt and events with no extra wiring. Booking, when it is decided, is added to
the review receipt by a new ruling that supersedes the "Not in this release" paragraph.

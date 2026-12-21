---
title: Form emails are a paper card on the site's tint, light only; acknowledgements centre their opening
date: 2026-12-02
status: superseded
area: [forms, content]
source: "Devagya, inbox tests, 2 Dec 2026 (\"test the sender facing emails with a center alignment but clearly boxed or something so it doesn't read as floating or misaligned\"; \"B is good. lock it in\"; on the team email, \"center and box this as well\"; \"corner radii for the box needs to be explicitly added. i also like the bg color for the entire body and a white/paper color bg for the card itself. we can keep this for both internal and external emails\"; \"add all social platforms at the bottom\"; \"to the sender facing templates, can we add some illustration?\"; \"we can't really control stuff on emails in terms of responsiveness or themes so i'll take whatever it is\"; \"lets just get rid of the dark mode stuff so the emails are light in size and clean\"); canvas Round 4 (PttbKqYgYZubiWnGG2ta6v, version 26)"
supersedes: []
dbf: []
dbf_status: none
enforced_by: review
---

Every form email, team and acknowledgement, is one paper card (`#fffefa`) with a light border and an
explicit 12px corner radius, centred on the site's tint (`#f3f1ea`). An acknowledgement centres its
opening (the wordmark, the F.4 sent drawing, the heading and the first line), then a rule, then the steps,
the receiving party and "While you wait", left-aligned. Its footer sits under the card: LinkedIn,
Instagram, X, YouTube and Clutch, then why they got the email. The privacy acknowledgement carries no
links. A team email centres the eyebrow, name and email, and keeps the rest left. Type is Georgia for
headings, Helvetica for text and Menlo for mono labels, the fonts Gmail keeps.

The emails are light only. There is no dark palette and no swapped images. Each app's own dark mode does
what it does.

**Why.** Left-aligned with no box, the email floated in a wide window and read as misaligned. Dark mode
cannot be controlled where it matters: Gmail ignores it, and its hidden images showed as attachments in
Apple Mail.

**The mistake it prevents.** Round 2's open, left-aligned layout, a card whose square inner cell hid its
rounded corners, and the dark-mode build of 2 Dec, with six images per email.

**How to apply.** Table layout with inline styles. Every background is a `bgcolor` attribute plus
`background-color`, because Gmail drops a plain `background`. Buttons are coloured table cells. Images load
by URL from the CMS, never embedded.

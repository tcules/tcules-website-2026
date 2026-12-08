---
title: "Social drawings come from one kit that every generator uses; a generator never invents a value or a shape"
date: 2026-12-08
status: active
area: [illustration]
source: "Devagya, 8 Dec 2026, Claude Code session reviewing the social system drift, on Yash's feedback (Slack, 8 Dec) and the article \"The user who can't be blamed\""
supersedes: []
dbf: []
dbf_status: none
enforced_by: review
---

There is one drawing kit, the single source of truth for every social drawing, built from the website's
illustration style (`2026-11-05-illustrations-match-the-approved-heroes` and the people ruling
`2026-11-05-figures-tcules-blue-clients-light`). Every generator draws through it. In the owner's words,
"the generator never invents size, color, stroke, transparency etc." and must "not invent new ways to draw
already defined shapes". A person, a floor, a device are each drawn by the kit's own shape, never by hand.

**Why.** Three sources were in use at once: Yash's `tc-iso.js` and `Design-Language.md` (written to the
22 Oct rules, which say "never human figures"), and a per-week `lib.mjs` with its own floor and armless
figures. The owner: "the 'people' drawings has drifted".

**The mistake it prevents.** The article v1 images (8 Dec), with a weekly pawn helper; the v2 redraw with
`tc-iso.js`, abstract planes and cubes that passed the kit's checks and said nothing; the week of 7 Dec
drawings on `lib.mjs` (floor stroke 1.8 with 10/8 dashes, figures without arms).

**How to apply.** `tcules-social` holds the kit in its protected folders; `tc-iso.js`, the weekly
`lib.mjs` and `Design-Language.md` are retired, and the visual decisions in Yash's own log are superseded
by this log. When the website style changes, the owner updates the social kit at the weekly review.

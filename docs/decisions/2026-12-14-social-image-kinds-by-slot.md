---
title: "Each social image is drawn for its slot's job: covers are isometric in their frame with a title; inline images are explainers; carousel inner frames are the designer's call"
date: 2026-12-14
status: active
area: [imagery, process]
source: "Devagya, 14 Dec 2026, Claude Code session on why Bhumika's workflow only produced isometric drawings for an article brief"
supersedes: []
dbf: []
dbf_status: none
enforced_by: scripts/lib/slots.mjs, scripts/records.mjs
amends: 2026-12-08-social-article-is-its-own-format (its cover rule)
---

Every image fills a slot, and the slot sets its job and its kind:

| Slot | Size | Job | Kind |
|---|---|---|---|
| Text post image | 1080 × 1350 | draw attention | isometric illustration in the cover frame, with a line from the post as its title |
| Carousel cover (01) | 1080 × 1350 | draw attention | isometric illustration in the existing cover frame (wordmark, title, support, swipe arrow) |
| Carousel inner frame (02, 03, 05, 06) | 1080 × 1350 | explain one step, on its own | the designer's call: explainer, flat graphic or type only |
| Article cover, LinkedIn | 1920 × 1080 | draw attention | isometric illustration, the title and a small Tcules logo in a corner |
| Article cover, website | 1920 × 1080 | draw attention | the same illustration only, laid out again, never cropped |
| Article inline image | 640 wide, never taller than square | explain one paragraph | explainer (round 6 of the "Article explainer frames" canvas) |

The turn (04) and the close (07) stay templates. Flat graphics stay available: inside an explainer, or
as a carousel inner frame's drawing, wherever they show the point best.

The article cover is its own frame, not the carousel cover: similar in spirit, sized for its space,
carrying only the illustration, the title and a logo that isn't too big. It is SocialFrame's `cover` in
the `article` format (the words in the first two fifths, the wordmark small at their head, the title
at their foot, the illustration in the rest) and the `article-web` format (the illustration alone).

Where the slot leaves the kind open, the designer makes the call by asking what the best way to show
this information is. For a first iteration Claude draws the variations it thinks fit, side by side; the
designer chooses, and each choice and its reason is recorded (`npm run record -- chose`). Devagya's
weekly queue gathers the choices, and repeated ones improve the options guide (`docs/images.md`) and
Claude's first variations, as corrections do (2026-12-10-social-designer-corrections-improve-generation).

Inner frames a designer makes climb the full approval chain: the designer, Yash's pick, Jatin's yes.

**Why.** Devagya: "3D Isometric Illustrations: Article Cover, Carousel Cover. These include a title and
use the designed frames. These are meant to draw attention. Explainers: inline images that explain
paragraphs." And on inner frames: "that shouldn't even be the question. it should be: what is the best
way to show this information", "the whole point is that the designer makes the judgement which looks
better. she needs to know that she has those options."

**The mistake it prevents.** Bhumika's version of "The user who can't be blamed" had only the
isometric kit to draw with: her guide named no other kind, she couldn't save an explainer in her own
folder, her review page took only an SVG, and the brief didn't say which slot it filled. The 8 Dec
ruling had also taken the title off the article cover.

**How to apply.** Briefs carry `slot` (one of `scripts/lib/slots.mjs`); `npm run records` fails a brief
without one. Designers draw explainers in their own version folder. The options and what each is good
for are in `docs/images.md`.

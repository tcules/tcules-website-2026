---
title: "A LinkedIn article is its own social format, with its own rules: the cover is the drawing only"
date: 2026-12-08
status: active
area: [content, imagery]
source: "Devagya, 8 Dec 2026, Claude Code session reviewing the social system drift, on Yash's feedback (Slack, 8 Dec) and the article \"The user who can't be blamed\""
supersedes: []
dbf: [ch10 §B]
dbf_status: pending
enforced_by: review
---

Social work comes in three formats, each with its own rules: the **text post** (one cover image), the
**carousel** (seven frames) and the **article** (a cover plus inline images, each tied to one paragraph).
A generator settles the format before anything else, and never borrows another format's rules. An
article cover is the illustration only: no title, no eyebrow, no support line, because LinkedIn prints
the article's title directly under it.

**Why.** The owner, on the article cover: "i realize that it is an 'ARTICLE' not a post so it needs to have
a different layout". "Article" was not recorded anywhere, so the generator filled the gap with post rules
and an older ruling.

**The mistake it prevents.** The cover for Jatin's article "The user who can't be blamed" (8 Dec): the
carousel cover's title, a mono eyebrow ("AI AGENTS · SAAS PRODUCT DESIGN") and a title-left,
drawing-right layout taken from the podcast and video thumbnail ruling, with the title printed twice.

**How to apply.** `tcules-social` names the three formats in its skill and generators. An article's
inline images follow `2026-12-08-social-image-pairs-one-paragraph`; their look is proposed in
`2026-12-08-social-explainer-frames`. Chapter 10 has no article section yet.

**Superseded in part (14 Dec 2026).** The cover is no longer the drawing only: the LinkedIn article cover carries the illustration, the title and a small logo, and the drawing-only layout is the website version. See `2026-12-14-social-image-kinds-by-slot`. The three formats stand.

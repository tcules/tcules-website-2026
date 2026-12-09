---
title: "A component or section is only as big as what it holds: no empty space inside it without a reason"
date: 2026-12-09
status: active
area: [layout, components]
source: "Devagya, 9 Dec 2026, review of the article explainer frames (Design canvas \"Article explainer frames\", rounds 1 to 6), Claude Code session on the social system"
supersedes: []
dbf: []
dbf_status: none
enforced_by: review
---

"Components and sections shouldn't have empty space within them for no reason." Every box, tile, card,
panel and frame hugs its content. None is stretched or padded to fill a height or a width it was handed.
This holds in every format: website bands, social posts, carousel frames, article images.

**Why.** A box taller than its content reads as unfinished and adds weight without meaning. The owner has
said it three times: the listings round (23 Oct), the form states (27 Nov) and now the explainers.

**The mistake it prevents.** The "05 Stops" explainer, round 1: three tiles stretched to the row's height,
their text sitting in the top half. Also a dashed "your product" region drawn taller than the bubbles in it.

**How to apply.** Before showing a mock, check each box against its content. If a set of peers must share
a height, change the arrangement or the type so their content is near-equal; never pad the short one. A
frame with a fixed size (a carousel at 1080, a cover) stays fixed: the rule applies to what is inside it.
The forms' fixed height (decisions/2026-12-02-form-states-keep-the-forms-height) is a reason, so it stands.

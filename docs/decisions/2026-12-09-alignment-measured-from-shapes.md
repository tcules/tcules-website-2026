---
title: "Spacing is measured from the shapes, not their labels: even arrows, equal padding, few sizes per box, optical centring"
date: 2026-12-09
status: active
area: [layout, spacing, type, iconography]
source: "Devagya, 9 Dec 2026, review of the article explainer frames (Design canvas \"Article explainer frames\", rounds 1 to 6), Claude Code session on the social system"
supersedes: []
dbf: []
dbf_status: none
enforced_by: review
---

In any format: an arrow sits evenly between the two shapes it joins, measured from the shapes and not
from their labels. Sibling boxes share one padding. A box uses as few type sizes as it can, aligned to one
edge. A glyph inside a circle is centred optically. A title never breaks inside a quoted phrase.

**Why.** Owner, round 2 and 6: "the email chip is touching the email box and the padding is weirdly off";
"multiple font sizes with no clear alignment or padding inside the box"; "the arrow padding is not
consistent between the 2 circles because of the labels"; "lock is not centered in the circle"; "'are you
… sure?' is split in 2 lines".

**The mistake it prevents.** A node block as wide as its long label (PRODUCTION), so the arrow stopped
22px from one circle and 12px from the other; a lock glyph at its geometric centre that read low.

**How to apply.** Make a node exactly as wide as its shape and let its label hang centred; measure the gaps
on the render. Keep phrases that must stay whole on one line with non-breaking spaces. Nudge a glyph
whose weight sits off-centre (a padlock) by a pixel and say so.

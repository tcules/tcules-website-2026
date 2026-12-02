---
title: An automatic scroll brings the whole field into view, label and air included, never its edge to the top of the screen
date: 2026-12-02
status: active
area: [forms, motion]
source: "Devagya, F.5 review on a phone, 1 Dec 2026 (\"i want the focus to land in a way that the field remains visible entirely (padding + label and field). the label shouldn't be touching the top edge. i think this should be the case for all auto-scrolls that the focused element shouldn't go to top but its padding or whatever should touch the top so the element itself remains fully visible\")"
supersedes: []
dbf: []
dbf_status: none
enforced_by: review
---

Whenever the site scrolls something into view for the reader (focus moving to the next field, an error,
a jump to a form), the whole element lands visible: its label, the field and some air above. The element
never meets the top edge of the screen.

**Why.** A field whose label scrolls out of sight leaves the reader typing into a box they cannot name.

**The mistake it prevents.** The phone sheet moving focus to the next field with its label above the
visible area and the field's top line on the screen's edge (design/bottom-sheet, 1 Dec 2026).

**How to apply.** Every programmatic scroll, site-wide, not only the sheet: scroll the element's padded
box, or set a scroll margin, never the bare element.

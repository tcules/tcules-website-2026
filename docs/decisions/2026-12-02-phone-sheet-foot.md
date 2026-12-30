---
title: The phone sheet's send stays at its foot with air under it, and a shadow over the foot says there is more above
date: 2026-12-02
status: active
area: [forms, layout]
source: "Devagya, F.5 review, 30 Nov and 1 Dec 2026 (\"the button sticks to the bottom and looks off. maybe padding under it when keyboard is open will be good\"; \"some shadow above the footer divider to indicate scroll if there's content and no shadow when the form is fully scrolled down\"; \"on bottom sheet, the button remains at the bottom\"; \"on one phone the footer doesn't extend all the way to the sides\")"
supersedes: []
dbf: []
dbf_status: none
enforced_by: review
---

On the phone's enquiry sheet the send button stays in the foot, with air under it when the keyboard is
open. The foot runs edge to edge. While there is more of the form to scroll, a soft shadow sits above the
foot's divider. When the form is scrolled to its end, the shadow goes.

**Why.** A button jammed against the keyboard looks broken, and without a cue the reader cannot tell the
sheet scrolls.

**The mistake it prevents.** The first F.5 sheet: the send pressed against the keyboard, a foot that
stopped short of the sides, and no hint of more fields (design/bottom-sheet, 30 Nov 2026).

**How to apply.** The `EnquiryForm` phone sheet. The line under the button is never used for status
(2026-12-02-form-status-is-a-quiet-tag).

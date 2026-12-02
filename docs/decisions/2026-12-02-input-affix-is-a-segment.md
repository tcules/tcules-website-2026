---
title: A field's prefix is a segment of its own, never mistaken for placeholder text
date: 2026-12-02
status: active
area: [forms, components]
source: "Devagya, F.4 review, 27 and 30 Nov 2026 (\"this looks like placeholder text. i want it to read clearly as a prefix\"; \"i want the prefix segmented. it shouldn't look like placeholder\"; \"rule on the segment looks bad and out of place\")"
supersedes: []
dbf: []
dbf_status: none
enforced_by: review
---

An affix such as `https://` reads as part of the field's frame, on a segment of its own ground, not as
grey text where the value goes. The segment carries no dividing rule.

**Why.** A prefix in placeholder ink looked like a hint to type over, so the reader could not tell what
was fixed and what was theirs.

**The mistake it prevents.** The link field's `https://` in placeholder ink (27 Nov), then the segment
drawn with a rule beside it (30 Nov).

**How to apply.** `Input affix`. 2026-11-27-smarter-form-fields still governs what the affix does.

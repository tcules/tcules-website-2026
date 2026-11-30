---
title: "A chip's hover is a pale tint and a firmer rule, not a lift"
date: 2026-11-19
status: proposed
area: [forms, motion, colour]
source: "Owner, reviewing the enquiry pop-up's follow-up chips, 19 Nov 2026"
supersedes: []
dbf: []
dbf_status: none
enforced_by: "tokens (--chip-bg-hover, --chip-rule-hover in tokens/components/chip.css, every surface); Chip"
---

An unpicked chip no longer rises on hover. It takes a pale tint and its rule firms, both on the
chip's one curve. A picked chip does not change on hover. The index look keeps its own hover (its
label darkens).

**Why.** The owner: "I don't like that they move on hover. I'd rather do a subtle color change
instead of move." This is an exception to decisions/2026-10-19-hover-is-a-move for chips, the same
way the outlined button took a pale fill (decisions/2026-10-30-outline-hover-takes-a-pale-fill).

**The mistake it prevents.** A row of choices that jumps under the pointer as it crosses them.

**How to apply.** Paper: tint brandeis-50, rule brandeis-300. Tint: brandeis-100, rule brandeis-300.
Ink: neutral-800, rule neutral-500. Blue: brandeis-600, rule brandeis-200. Promote once the owner has
seen it in the pop-up and on the pages with chip forms.

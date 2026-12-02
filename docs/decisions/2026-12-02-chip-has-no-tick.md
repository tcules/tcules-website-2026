---
title: A chip shows its pick by its fill alone; it carries no tick
date: 2026-12-02
status: active
area: [forms, components]
source: "Devagya, F.8 review of /contact, 2 Dec 2026 (\"i think the check mark in the chip is useless because we fill it in on selection. the check mark also causes layout shifts.\")"
supersedes: []
dbf: []
dbf_status: none
enforced_by: review
---

A checked chip is a solid fill with its label reversed; an unchecked one is an outline. Nothing else
marks the pick: no tick, and nothing opens room inside the pill when it is checked.

**Why.** The fill already says "picked", so the tick said it twice, and opening its room widened the
pill and shifted the rest of the row.

**The mistake it prevents.** A tick glyph returning to the chip, and a checked state that changes the
pill's width.

**How to apply.** `Chip` has no `tick` prop. Outline against solid is a difference in shape, so the pick
is never carried by colour alone.

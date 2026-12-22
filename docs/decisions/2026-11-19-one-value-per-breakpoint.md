---
title: "One spacing value per breakpoint, never a clamp"
date: 2026-11-19
status: active
area: [layout]
source: "Owner, 19 Nov 2026: \"'one spacing value at every width' means that for one breakpoint the spacing/padding value is one fixed value and not a clamp\""
supersedes: []
dbf: []
dbf_status: none
enforced_by: review
---

Within a breakpoint a spacing or padding value is one fixed value, never a `clamp()` or a fluid value. A
component may step its own padding or inset at a breakpoint, and doing so needs no ruling each time.

**Why.** "One spacing value at every width" was about fixed values against fluid ones, not about using the
same number on a phone and a desktop.

**The mistake it prevents.** Reading CLAUDE.md's gap-scale rule 4 as a ban on phone-only padding steps, and
asking for an exception each time.

**How to apply.** State the step as a breakpoint token (`-m`) in the component's layer. The gap between two
things still keeps its step at every width (CLAUDE.md, the gap scale, rule 4).

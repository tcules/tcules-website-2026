---
title: A field's focus ring sits on its edge, with no gap; a dropdown's options round at 8
date: 2026-12-02
status: active
area: [forms, components]
source: "Devagya, F.8 review of /contact, 2 Dec 2026 (\"change the focus ring offset to 0 so it just renders as a border\"; \"dropdown item hover border radii 8px\")"
supersedes: []
dbf: []
dbf_status: none
enforced_by: review
---

A focused field's ring is drawn on the field's own edge with no gap, so it reads as the field's border
turning blue. The highlighted option in a dropdown list has an 8 radius.

**Why.** The gap made the ring a second outline floating off the field.

**The mistake it prevents.** The shared focus offset returning to fields, and 4-radius option grounds in a
list whose fields are 8.

**How to apply.** `--inp-ring-offset` and `--inp-option-radius` in `tokens/components/input.css`. Fields
only: buttons, links and chips keep the shared `--focus-ring-offset`.

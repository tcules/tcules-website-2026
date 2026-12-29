---
title: The enquiry popup is split in two, and a phone gets a lean full-height sheet
date: 2026-12-24
status: active
area: [forms, components]
source: "Devagya, 22 Dec 2026 (Form Emails canvas, Rounds 7 to 14); reviewed with Jatin on 24 Dec 2026. Devagya, 24 Dec 2026: \"we removed 'skip' already\", \"trust figures on desktop is also fine\""
supersedes: []
dbf: []
dbf_status: none
enforced_by: review
---

From 1024 the enquiry popup has two halves: what the enquiry is for (heading, line, drawing, three trust
figures) beside the form, then the sent drawing beside the receipt. Below 1024 they stack. On a phone the
sheet is the height of the screen and holds words and fields only.

- **Trust figures** (projects, countries, the Clutch rating) show from 1024 only, as the site's own `Stat`.
- **No Skip** on the sent view. A step left alone is simply left; the enquiry is already complete.
- **The NDA line** is "Keep details private for now."
- **The sent drawing** is the message and our reply. It is approved as it is.

This changes the proof line on a phone, the Skip and the longer NDA line in
2026-12-21-commercial-enquiry-follows-jatins-spec. The rest of that ruling stands.

**Why.** The laptop has room to say why the enquiry is worth sending. A phone does not, and there the form
itself matters most.

**The mistake it prevents.** A phone sheet carrying a badge and a drawing that push the fields down, and a
Skip button that makes an optional step look owed.

**How to apply.** `OverlayAside` holds the first half; its laptop-only parts take `asideWide`. A new part
of the popup is laptop-only unless the form cannot work without it.

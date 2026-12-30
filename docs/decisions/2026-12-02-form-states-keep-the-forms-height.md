---
title: Every state of a form keeps the height of the empty form, with no empty space and no cropped drawing
date: 2026-12-02
status: active
area: [forms, layout]
source: "Devagya, F.4 review, 27 Nov 2026 (\"one requirement is that the height of the section is what the initial form takes and everything else has to fit in ... i hate when heights change across states or if there's empty space in any state\"; \"the dead space at the bottom shouldn't exist\"; \"illustration shouldn't be cropped any where\")"
supersedes: []
dbf: []
dbf_status: none
enforced_by: review
---

The empty form sets the height of its section. Filled, Sending, Sent, Already sent and Send again all fit
inside that height: nothing grows, nothing shrinks, and no state leaves empty space at its foot. A
drawing in a state is never cropped (2026-10-16-drawing-never-cropped-faces-its-form still stands).

**Why.** A section that changes height as the form changes state moves the page under the reader, and
empty space in a state reads as something missing.

**The mistake it prevents.** The first F.4 Sent screens, which left dead space under the message and
cropped the sent drawing to fit (27 Nov 2026).

**How to apply.** Design every state against the empty form's height first. A state that cannot fit is a
copy or content problem to solve, not a reason to let the section grow.

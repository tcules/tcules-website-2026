---
title: The sent view's optional question gives way to "Send another" after a visible countdown that runs right to left
date: 2026-12-02
status: superseded
area: [forms, motion]
source: "Devagya, F.4 review, 30 Nov 2026 (\"I want the optional question to disappear after a set time and be replaced with the 'send another' button/section\"; \"i need the 20-sec timer to be visibly displayed\"; \"that ruling for the slider is there because the timer needs to start filled and then empty in the direction of the next slide. here it's a plain countdown so must run backwards (right to left)\")"
supersedes: []
dbf: []
dbf_status: none
enforced_by: "code (ASK_FOR in src/patterns/EnquiryForm/EnquiryForm.tsx)"
---

After a send, the optional "How did you hear about us?" question stays for a set time (20 seconds) and
then gives way to "Send another". The time left is shown as a bar that empties from right to left, a
plain countdown.

**Why.** The question is a short window, not a permanent fixture, and a reader should see how long it
stays. A slider's bar empties toward the next slide (2026-10-30-slider-bar-empties); this one points
nowhere, so it runs backwards like any countdown.

**The mistake it prevents.** A hidden timer, and a bar copied from the slider that filled left to right.

**How to apply.** `EnquiryForm`'s sent view and the phone sheet. Different countdowns run in different
directions for a reason: name the reason before reusing a bar.

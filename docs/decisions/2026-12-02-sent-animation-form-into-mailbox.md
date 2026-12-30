---
title: The sent animation is one continuous motion, the form flying into a mailbox that shuts, in about two seconds
date: 2026-12-02
status: proposed
area: [forms, motion]
source: "Devagya, F.4 animation rounds, 27 to 30 Nov 2026 (\"a mailbox style animation ... all of this happens in the isometric illustration style that we already have\"; \"not animated elements in the UI, but the UI animating with illustrations\"; \"i think this whole thing should be done in 1-2 seconds\"; \"one continuous motion from form to the last state. no pauses in between. no things like folding the envelope. just the form flies into the mailbox and the mailbox shuts as the form finishes its motion\"; \"i want to pause this animation work for now and focus on getting the implementation done first\", 30 Nov)"
supersedes: []
dbf: []
dbf_status: none
enforced_by: review
---

Proposed, and paused on 30 Nov 2026. When the work resumes: on send, the form itself animates into the
sent state in the site's isometric drawing style. The form flies into a mailbox and the mailbox shuts as
the form finishes its motion, in one continuous movement of about two seconds, with no pauses, no
envelope folding and no bounce. It ends on the sent drawing and the message.

**Why.** "The UI animating with illustrations", not decorated UI. Earlier sequences with many steps felt
rushed, ran to 5.5 seconds and read like a fast-forwarded film.

**The mistake it prevents.** The paper plane ("cliche ... near to no delight"), confetti and bursts ("a
confetti does not speak tcules at all"), and the multi-step envelope sequence of 30 Nov.

**How to apply.** Until it resumes, the Sent screen shows the static "Into the tray" drawing (direction
B). Review motion with a replay control or timeline, never as a one-off play.

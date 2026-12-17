---
title: "Each designer draws their own version; designer, then Yash, then Jatin approve; Devagya promotes what the approved version introduced"
date: 2026-12-10
status: active
area: [process]
source: "Devagya, 10 Dec 2026, Claude Code session designing the social system for more people (whiteboard \"Social system: roles, approvals and how the system stays clean\"); supersedes Devagya's ruling of 8 Dec that only Yash approves and Jatin does not"
supersedes: [2026-12-08-social-yash-approves-assets]
dbf: []
dbf_status: none
enforced_by: scripts/record.mjs, scripts/records.mjs, scripts/lib/versions.mjs
---

Yash writes a brief (the words the image goes with and what it says) for any image he wants a designer to
draw, in any format: an article image, a cover illustration, a drawing for a carousel. He names no designer;
any designer may draw a version, and two may draw the same post to compare. A designer's approval means
their version is complete and they are satisfied with it, and it freezes the picture. Yash is told
automatically when versions are ready, picks one and records whose, and takes it to Jatin. Jatin's
approval makes it final. Any no sends that version back to its designer as a draft, with the feedback.
Jatin's approval turns the proposals of that version into candidates; only Devagya promotes one into the
system, with a ruling. If Yash changes a brief after picking a version, Claude asks him whether it still
fits; if not, it goes back to its designer.

**Why.** Devagya laid out the chain: "after they are satisfied with their work, they approve it ... once
designer approves, it gets sent to Yash for review ... if he approves, then Yash takes to Jatin for a final
review", "a person only approves their own output", "Yash decides what goes to Jatin. he records whose
version is approved", and "Jatin's approvals makes a post's new ideas candidates that I can promote".

**The mistake it prevents.** A post approving its way into the system: Jatin judges a post, not a rule,
so a one-off flourish or two opposite choices would otherwise both become the kit. Also Jatin looking at
a picture that changed after Yash approved it.

**How to apply.** Every approval, pick and piece of feedback is an event (`npm run record -- event ...`),
which refuses the wrong person (only the designer approves their own version, only Yash picks, only
Jatin's answer makes it final). The kit refuses to redraw a frozen version. An asset with no brief
(frames Claude builds from the templates with Yash's words: carousels, covers, text-post images) is
approved by Yash alone, as before, and recorded in the week's `approvals.md` (Devagya, 11 Dec 2026).

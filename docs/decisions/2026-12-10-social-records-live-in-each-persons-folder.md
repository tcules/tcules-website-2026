---
title: "Proposals, requests, events and corrections are files in their author's own folder, one per record, never edited by anyone else"
date: 2026-12-10
status: active
area: [process]
source: "Devagya, 10 Dec 2026, Claude Code session designing the social system for more people (whiteboard \"Social system: roles, approvals and how the system stays clean\")"
supersedes: []
dbf: []
dbf_status: none
enforced_by: scripts/records.mjs
---

`people/<id>/proposals/` holds what a version introduced that the system lacks; `requests/` what someone
asks Devagya for, each with when it was asked and whether it was approved or rejected; `events/` every
approval, pick and piece of feedback, in the folder of whoever said it; `feedback/` corrections to how
Claude drew something. Nothing is ever edited by anyone but its author; a version's status is read from its
events, never stored. A designer's view on the look is a proposal, never a logged decision. Requests replace
`docs/requests.md`, which is kept as the record of what came before.

**Why.** Devagya: "each request its own md file with a record of when it was requested and whether it was
approved or rejected", and a designer's "visual opinions should be logged as proposals".

**The mistake it prevents.** One shared requests file or status file that two people save at once, and
designer feedback that lived only in a chat.

**How to apply.** Claude writes records with `npm run record`; `npm run records` checks every one. Jatin
isn't in the repo: whichever session hears his answer records it, as a new file in `people/jatin/events/`.

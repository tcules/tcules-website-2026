---
title: "Each designer's version of a post is reviewed in its own artifact, a page per iteration; comments there count as recorded feedback"
date: 2026-12-10
status: active
area: [process]
source: "Devagya, 10 Dec 2026, Claude Code session designing the social system for more people (whiteboard \"Social system: roles, approvals and how the system stays clean\")"
supersedes: []
dbf: []
dbf_status: none
enforced_by: scripts/review.mjs
---

One Claude artifact per post per person, a new page for each iteration and one page noting what changed in
each. When a designer approves their version they are prompted to share its artifact with everyone at
Tcules, so Yash can review it. Yash's and Jatin's comments on it are recorded as events, and Yash may pick
a version by comment. Comments from Rushali's account are read as Yash's (the risk that Rushali comments
herself is accepted).

**Why.** Devagya: "designers should be allowed to review directly in Claude Artifacts per post rather than
each SVG individually", then "one artifact per post per person", shared with "Anyone at Tcules".

**The mistake it prevents.** Reviewing loose SVG files one by one, and feedback that reached a designer on
Slack and never reached the post.

**How to apply.** Bhumika uses Atharva's Claude account and Yash uses Rushali's, so artifacts belong to
accounts, not people: every page and event names the person from `CLAUDE.local.md`. Built in a later step.

---
title: "A designer's corrections to how Claude draws are recorded; repeated ones become proposed skill changes Devagya approves"
date: 2026-12-10
status: active
area: [process]
source: "Devagya, 10 Dec 2026, Claude Code session designing the social system for more people (whiteboard \"Social system: roles, approvals and how the system stays clean\")"
supersedes: []
dbf: []
dbf_status: none
enforced_by: scripts/queue.mjs
---

When a designer corrects how Claude drew something, Claude records it in `people/<id>/feedback/` without the
designer doing anything. Once a week, corrections that repeat become proposed changes to the social skill,
with the evidence; Devagya approves them. Yash's feedback keeps changing the skill directly, as before.

**Why.** Devagya: "designer's feedbacks should help improve the generation system", and agreed Devagya approves
those changes because they affect every drawing.

**The mistake it prevents.** The same correction made by hand in every session, or one designer's taste
rewriting the procedure for everyone without anyone seeing it.

**How to apply.** `npm run record -- feedback --post <post> -- <the correction>`. The weekly proposal is built
in a later step; until then the files wait in each designer's folder.

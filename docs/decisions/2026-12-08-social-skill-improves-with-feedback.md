---
title: "Yash's feedback improves the social skill directly; a changelog lets the owner review it weekly"
date: 2026-12-08
status: active
area: [process]
source: "Devagya, 8 Dec 2026, Claude Code session reviewing the social system drift, on Yash's feedback (Slack, 8 Dec) and the article \"The user who can't be blamed\""
supersedes: []
dbf: []
dbf_status: none
enforced_by: review
---

Yash works through one skill in `tcules-social`. Yash's feedback improves it as it comes, and every change
is a changelog entry, so the owner can see "what was the skill without yash's changes" and "what it is
now". The owner reviews the changelog with that week's designs and judges whether the skill improved or
worsened. No test workflow beyond that for now.

**Why.** The owner: "we should make a skill for yash to use and then improve that skill with his feedback
over time. i can check in with him weekly to see if the skill has drifted".

**The mistake it prevents.** Drift nobody could trace: rules relaxed session by session in different agents,
seen only when the posts looked wrong.

**How to apply.** One commit per skill change, with its changelog line. The weekly review also checks the
social kit against the website's style.

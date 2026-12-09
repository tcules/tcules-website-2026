---
title: "Status gains a pale green (success-100) for a right outcome's badge, at the pale red's lightness"
date: 2026-12-09
status: active
area: [colour]
source: "Devagya, 9 Dec 2026, review of the article explainer frames (Design canvas \"Article explainer frames\", rounds 1 to 6), Claude Code session on the social system (round 5: \"blocked, nothing deleted in a green badge\"; 9 Dec: add a pale green to the website colours)"
supersedes: []
dbf: ["ch02 Paper, absolutes and status"]
dbf_status: applied
enforced_by: tokens:check
---

`--color-success-100` is #D6EDD9: the status green at the same lightness against paper as
`--color-danger-100` (1.23:1 each). It is the ground of a badge that reports a right outcome, as
danger-100 is for a wrong one. Text on it is ink (13.95:1). Status stays never decorative.

**Why.** Explainers mark outcomes red or green, and the token set had a pale red but no pale green, so the
first green badge mixed its own colour.

**The mistake it prevents.** A colour mixed in one drawing (`color-mix` of success-500 into paper) that no
token holds.

**How to apply.** Use it only as a status ground. ch02 says green "is only ever a rule": that sentence
changes with this entry. A success-500 check on this ground is 2.46:1, so the badge's words carry the
meaning and the glyph is supplementary.

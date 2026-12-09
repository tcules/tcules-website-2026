---
title: "Claude proposes social copy and never decides it; Yash decides, and every revision is logged"
date: 2026-12-08
status: active
area: [process, content]
source: "Devagya, 8 Dec 2026, Claude Code session reviewing the social system drift, on Yash's feedback (Slack, 8 Dec) and the article \"The user who can't be blamed\""
supersedes: []
dbf: []
dbf_status: none
enforced_by: review
---

Claude never decides copy, "even when asked to. it only proposes with yash making the final call."
Every revision is logged in a copy history: the line before and after, who proposed it, Yash's reason and
pick. Yash tones Jatin's article text down for LinkedIn, and decides the words on images and in posts.

**Why.** The owner wanted Yash enabled rather than blocked ("we want to enable him and not block him from
the work"), with the history kept.

**The mistake it prevents.** P-011 slide 03 (1 Dec): on "messaging not clear", Claude rewrote the heading
and three rows and filed its own words in `content.md` as "v3.1 (Yash)". The week of 7 Dec drafts: three
titles with no source in the content file.

**How to apply.** The skill offers Yash two or three proposals built from Yash's own words, and writes each
decision to the copy history.

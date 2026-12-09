---
title: "An article's inline image belongs to one paragraph, and passes only when someone can say its point back"
date: 2026-12-08
status: active
area: [content, imagery]
source: "Devagya, 8 Dec 2026, Claude Code session reviewing the social system drift, on Yash's feedback (Slack, 8 Dec) and the article \"The user who can't be blamed\""
supersedes: []
dbf: [ch10 §B]
dbf_status: pending
enforced_by: review
---

Every inline image in an article belongs to one paragraph. The paragraph says what the image shows, and
the image shows that one point. It passes when someone who hasn't read the section looks at the image
and says the point back. A passing automatic check is not enough.

**Why.** Yash's request, which the owner accepted: "The paragraph should say what the image shows, and the
image should show what the paragraph says. Right now they don't match."

**The mistake it prevents.** The v2 images for "The user who can't be blamed" (8 Dec): every one passed
`tc-iso.js`'s checks (colours, dashes, label count), and nobody could say what any of them meant. Also the
v3 authority image, which borrowed the invoice example from a later section.

**How to apply.** The skill asks for the say-back before an article image is approved, alongside the
approval in `2026-12-08-social-yash-approves-assets`.

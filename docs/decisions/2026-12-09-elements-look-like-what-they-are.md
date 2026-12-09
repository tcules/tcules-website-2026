---
title: "Every element looks like what it is, and where the website has a component for it, that component is used"
date: 2026-12-09
status: active
area: [components, imagery]
source: "Devagya, 9 Dec 2026, review of the article explainer frames (Design canvas \"Article explainer frames\", rounds 1 to 6), Claude Code session on the social system"
supersedes: []
dbf: []
dbf_status: none
enforced_by: review
---

A drawn thing must read as the real thing at a glance. A chat message is the website's ChatThread bubble,
a setting is the website's Switch, a label is the website's Tag, an agent's rules are a box headed "Agent
rules" in mono, an email is a plain email box. When the website has a component for it, use that
component's look exactly; never draw a look-alike. Applies to every format: the site, social posts,
carousels, articles.

**Why.** The owner, round 2: "chat bubble doesn't look like one. you can use part of the chatthread
component"; round 3: "agent rules need to be designed as boxes clearly with mono text and the element
should look clearly like it is an agent rule … the email should also clearly look like an email but not
overly done."

**The mistake it prevents.** Agent rules drawn as a chat thread; a speech bubble in a plain box; a pill
switch where the site's Switch is a rounded rectangle; a bespoke label where the site has Tag.

**How to apply.** Before drawing a UI element, look for it in the Design System artifact and the repo's
components (and their open design branches, such as the Switch on design/cookie-consent). Reuse its
geometry and tokens. Not "overly done": the least that makes it unmistakable.

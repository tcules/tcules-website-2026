---
title: "The client-logo ticker has no line above it"
date: 2026-12-24
status: active
area: [proof, components]
source: "Owner, 24 Dec 2026: \"'Some of the teams we've worked with' remove this line from all logo marquees\""
supersedes: []
dbf: []
dbf_status: none
enforced_by: "LogoGrid arrangement=\"ticker\" draws no head"
---

The moving row of client logos stands alone on every page: no context line, eyebrow or heading above it.
Screen readers still hear it named "Client logos". Boxed logo walls (/clients) keep their heading.

**Why.** The owner asked for the line to go from every marquee. The logos already say what they are.

**The mistake it prevents.** A new page passing a heading to the ticker and bringing the line back on one
page only.

**How to apply.** LogoGrid `ticker` ignores the head props. Strapi still requires a title on a logo
section; on a ticker it is not shown.

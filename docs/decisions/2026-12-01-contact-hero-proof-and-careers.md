---
title: Contact's hero holds its proof as one unit, the careers route at the copy's foot, and the reply promise beside the send
date: 2026-12-01
status: active
area: [layout, content, forms]
source: "Devagya, F.8 review of /contact, 1 Dec 2026 (\"the line of text and the rating feel out of place and floating. then the looking to work with us is also floating. like there's no sense of spacing there\"; \"move the 'we reply..' line inline with the button\"; \"keep the form order the same, Name, Work email, what you're working on, url\"; the form head \"Tell us about your project / Anything from an idea to a product with years behind it.\")"
supersedes: []
dbf: []
dbf_status: none
enforced_by: review
---

On Contact, the call sentence and its Clutch rating are one tight unit on the aside's hairline. The
careers route ("Looking to work with us?" → Careers) and the "Something else? Write to hello@…" line sit
at the copy column's foot, level with the form's bottom edge from 1024, and follow the copy before the
form below it. The form opens on its own head, "Tell us about your project" / "Anything from an idea to a
product with years behind it.", asks Name, Work email, Phone (optional), What are you working on?, then
the link, and its reply promise sits beside the send, wrapping under it only when the row is too narrow.

**Why.** Loose lines spaced at the same step as everything else read as floating; grouping by what
belongs together gives the column its shape.

**The mistake it prevents.** The rating as a stray line under the sentence; the careers route floating in
the column's middle; the reply promise as a line of its own under the send.

**How to apply.** `PageHero copyFoot`; `PublishedContact` (`HeroProof`, `CareersRoute`); the card form's
foot in `EnquiryForm`. The form head and the engagement copy are stand-ins until /ship-section moves them
to Strapi.

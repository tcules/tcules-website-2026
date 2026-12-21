---
title: Each form type emails its own team, without Dhrumil; a test address emails only Devagya
date: 2026-12-21
status: active
area: [forms, process]
source: "Devagya, 21 Dec 2026 (\"Dhrumil has left the org, remove him from the list.\" and \"can do a test-only email switch so the test emails drop in to devagya@tcules.com\"; the 2 Dec lists otherwise confirmed: \"okay\")"
supersedes: [2026-12-02-form-email-recipients-by-type]
dbf: []
dbf_status: none
enforced_by: "CMS Form Email Settings, edited by hand and seeded with these lists (tcules-cms-2026#13)"
---

| Form | Team email goes to |
| --- | --- |
| Sales | hello@, Jatin, Rakesh, Anshu (anshu@tcules.com), Yash (yashr@tcules.com) |
| Careers | hello@, Jatin, Shoghi (shoghi@tcules.com) |
| Privacy | hello@, Jatin |

An enquiry sent from a test address (`devagya+test@tcules.com`) sends its team email only to
devagya@tcules.com. Its acknowledgement goes to the address it came from.

The lists, the test addresses and the test recipient live in the CMS's **Form Email Settings** and are
edited there by hand (Devagya, 21 Dec 2026: "add the Form Email Settings page"). A list left empty sends
to hello@. A later change of who is on a list needs no new ruling: this one is the starting lists.

Replying to a team email replies to the person who wrote in.

**Why.** Each list is the people who act on that kind of message, and Dhrumil has left. Staging and
production share one CMS, so a test on staging would otherwise email the whole sales team.

**The mistake it prevents.** The 2 Dec lists were logged but never built: until this change every form
type still went to hello@, Jatin, Rakesh and Dhrumil, so Anshu, Yash and Shoghi received nothing and
applications reached the sales team.

**How to apply.** One recipient list per type in Form Email Settings, never one shared list. Test on
staging only from a test address.

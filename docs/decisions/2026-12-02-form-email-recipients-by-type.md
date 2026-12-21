---
title: Each form type emails its own team; sales to six people, careers to three, privacy to two
date: 2026-12-02
status: superseded
area: [forms, process]
source: "Devagya, 2 Dec 2026 (\"who receives which email. Sales -> hello, Jatin, Rakesh, Anshu, Yash, Dhrumil. Careers -> hello, Jatin, Shoghi. Privacy -> hello, Jatin. (for now, will change as needed)\"; the addresses anshu@tcules.com and yashr@tcules.com confirmed the same day)"
supersedes: []
dbf: []
dbf_status: none
enforced_by: "code (CMS client-contact-emails.ts, once built)"
---

For now, and to change as needed:

| Form | Team email goes to |
| --- | --- |
| Sales | hello@, Jatin, Rakesh, Anshu (anshu@tcules.com), Yash (yashr@tcules.com), Dhrumil |
| Careers | hello@, Jatin, Shoghi (shoghi@tcules.com) |
| Privacy | hello@, Jatin |

Replying to a team email replies to the person who wrote in.

**Why.** Each list is the people who act on that kind of message.

**The mistake it prevents.** The 25 Nov interim, where every type went to hello@, Jatin, Rakesh and
Dhrumil, so privacy requests and applications reached the sales team.

**How to apply.** One recipient list per type in the CMS, never one shared list. Yash's address is yashr@,
not yash@. This replaces the recipients line in docs/specs/EnquiryForms.md § 5.

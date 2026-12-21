---
title: Each form type emails its own team, without Dhrumil; a test address emails only Devagya
date: 2026-12-21
status: active
area: [forms, process]
source: "Devagya, 21 Dec 2026 (\"Dhrumil has left the org, remove him from the list.\"; \"can do a test-only email switch so the test emails drop in to devagya@tcules.com\"; the 2 Dec lists otherwise confirmed: \"okay\"; asked \"can the per form emails be configured in the CMS by hand?\", then \"yes, add the Form Email Settings page to #13\")"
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

An enquiry sent from a test address (`devagya+test@tcules.com`) sends its team email back to that same
address, never to the team, so it lands in Devagya's inbox. Its acknowledgement goes there too. (21 Dec,
later: the separate test recipient was folded into the test list, after Devagya asked why
"testAddresses and testRecipient are 2 fields but act as one".)

The lists and the test addresses live in the CMS's **Form Email Settings** and are
edited there by hand, one address per line in a plain text box so every address is in view. A later change of who is on a list needs no new ruling: this one sets the
starting lists. The page guards against a slip, since a wrong list means missed leads:

- an address that is not a valid email is refused on save;
- a list left empty sends that form's team email to hello@, so no submission goes unseen;
- if the page cannot be read, the starting lists above are used;
- a change applies to the next submission; emails already queued keep their recipients;
- it is private: the website cannot read it, only the CMS's email queue does.

**A departure from Jatin's spec, made knowingly.** The enquiry spec (docs/research/enquiry-spec-2026-12-19.md
§ 3) keeps "routing, recipient allowlists, calendar configuration and state rules in controlled
application settings", apart from the copy kept in Strapi. Devagya chose an admin-edited page so that a
change of who receives the email needs no deploy; the guards above stand in for the control. Jatin can
overrule this at the staging review, which would move the lists back into the CMS code.

Replying to a team email replies to the person who wrote in.

**Why.** Each list is the people who act on that kind of message, and Dhrumil has left. Staging and
production share one CMS, so a test on staging would otherwise email the whole sales team.

**The mistake it prevents.** The 2 Dec lists were logged but never built: until this change every form
type still went to hello@, Jatin, Rakesh and Dhrumil, so Anshu, Yash and Shoghi received nothing and
applications reached the sales team.

**How to apply.** One recipient list per type in Form Email Settings, never one shared list. Test on
staging only from a test address.

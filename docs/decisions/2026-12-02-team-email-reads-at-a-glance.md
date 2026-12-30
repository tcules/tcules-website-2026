---
title: Team emails read at a glance; the subject names the type, the person and the intent, and every fact sits in a box
date: 2026-12-02
status: active
area: [forms, content]
source: "Devagya, 1 and 2 Dec 2026 (\"think about the arrangement of this information and make it extremely easy for the internal team to ingest (across all email formats)\"; \"the collapsible box is out but we can still segregate the info into boxes or groups\"; \"'Open in the CMS' is a useless button honestly except for Jatin\"; actions \"Sales -> Open in Hubspot, Reply to NAME. Careers -> View Portfolio, Reply to NAME. Privacy -> Reply to NAME\"; \"I like the subject\"; \"mockups should only reflect things that we collect or plan to collect\"; \"'fixed-price quote' as the eyebrow is useless. it needs to be part of the card body. eyebrow could be the neutral colored one\"; \"for careers, add a 'View CV/Resume' button. like above, the role should be part of the card not eyebrow\"; \"can remove 'for marketing' from the text\"; \"page applied from for careers should also be tracked so we know where they filled the form\"); Round 3 locked, 2 Dec 2026"
supersedes: []
dbf: []
dbf_status: none
enforced_by: review
---

A team email opens on the type as a grey mono eyebrow ("Enquiry", "Application", "Privacy request"), the
person's name and their email, and nothing else above their message. Their message sits in a grey box.
The facts sit in one box below it: intent ("Interested in") or role, phone, website, portfolio, CV, or for
privacy, Received and Reply by. Only fields the form collects appear, and an empty one is left out. Then
come the actions, the first one solid:

- sales: Reply to NAME, Open in HubSpot;
- careers: Reply to NAME, View portfolio, View CV;
- privacy: Reply to NAME, Find in HubSpot.

Last, "How they found us": the page they arrived on and the page and button they sent from. For careers,
that is the page they applied from. The subject reads "Enquiry · Maya Chen · Quote", "Application · Arjun
Mehta · Senior Product Designer" or "Privacy request · Sam Ortiz".

**Why.** The team decides from the subject and the first screen: who, what they want, how to reach them.
Marketing's facts matter, but last.

**The mistake it prevents.** The 26 Nov careers email ("New client inquiry", client labels, the portfolio
twice, three "Not provided" rows), an "Open in the CMS" button, a blue intent eyebrow, a collapsible
marketing box, and invented Needs and Stage rows no form asks for.

**How to apply.** CMS `client-contact-emails.ts`, one builder per type, Reply-To set to the sender.

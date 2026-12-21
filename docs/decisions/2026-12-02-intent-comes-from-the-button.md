---
title: An enquiry records its intent, taken from the button pressed; the intent picks the next steps and the page picks "While you wait"
date: 2026-12-02
status: superseded
area: [forms]
source: "Devagya, 2 Dec 2026, after Rakesh's review of the forms (Granola, 1 Dec 2026): \"we'll have to engineer a dynamic section that renders content based on which of the three buttons was clicked\"; \"there's 2 things -> which of the three engagement buttons was clicked + which page were they on. which button was clicked is crucial for the 'next steps' copy. which page is crucial for sending the relevant content\"; \"the extra selectors should only live on the contact page and nowhere else\"; to Claude's points 10 to 12 (HubSpot gets intent and phone, F.11 records intent, the website sends role and intent as fields), \"yes\"; on the form section's copy, \"we'll make sure the section copy is relevant in our first pass and then we'll ask Jatin to update it as needed\""
supersedes: [2026-11-27-enquiries-carry-no-intent]
dbf: []
dbf_status: none
enforced_by: review
---

Every sales enquiry records its intent: `review`, `capacity`, `quote` or `unsure`. Outside Contact it is
never asked. It comes from the button pressed: "Book a free product review" is review, "Add design
capacity" is capacity, "Ask for a quote" is quote. On Contact the reader chooses it
(2026-12-02-contact-is-a-sales-form). Two signals travel with every submission and do different jobs:

- **the intent** picks the acknowledgement's "What happens next" and the form section's heading, lead and
  button, which change with the button pressed;
- **the page** it was sent from picks the acknowledgement's "While you wait" items.

The intent is a proper field on the submission, a HubSpot property and part of the F.11 analytics events,
as are role and phone. Nothing reaches the CMS as text in the message ("Role:", "Proof of work:").

What 2026-11-27 ruled still holds apart from recording intent: there is no intent dropdown on any form, no
`intent_change`, and no field that asks the reader what the page or the button already said.

**Why.** "Which button was clicked is crucial for the next steps copy": a quote request and a free review
need different next steps, and the form's own copy must match the offer the reader chose. Rakesh found the
"Ask for a quote" and design capacity buttons opening a form that still said "Book a free product review".

**The mistake it prevents.** One acknowledgement for every sales enquiry, and a form whose button
contradicts the button that opened it. The 27 Nov removal took the record of intent away with the
dropdown.

**How to apply.** `EnquiryLinks` passes the intent from the button with `cta_id`; `EnquiryForm` swaps the
section's copy without changing its height and moves focus to its heading; the CMS stores `intent` and
sends it to HubSpot. The section's first copy is written to be relevant, and Jatin edits it in the CMS.

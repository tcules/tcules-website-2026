---
title: Contact is a sales form that asks which engagement to explore, with a route to Careers and an email line for anything else
date: 2026-12-02
status: proposed
area: [forms]
source: "Devagya, 2 Dec 2026, after Rakesh's review (\"Contact Page is a hard case. It has to cater to sales, careers, and general enquiries ... i'm planning on adding the selectors for selecting which of the three engagement options they want to explore\"; \"I will go with 'A' and accept any ignorant people who still fill out the form. the main purpose of the form is to bring in sales leads so we'll let it do that on the contact page\"; \"we can still have a fourth 'not sure yet' selector to catch edge cases and have a generic template for that. we can make it required with one option pre-selected\"; \"the extra selectors should only live on the contact page and nowhere else\"; \"no one can reach the Contact page from a button\")"
supersedes: []
dbf: []
dbf_status: none
enforced_by: review
---

Proposed until it is designed and seen (the Contact page is F.8). Contact's form is a sales form. Its first
question is which engagement the reader wants to explore: a free product review, design capacity, a
fixed-price quote, or "Not sure yet". The question is required and opens with one option selected. Beside
the form, Careers has its own route, and a plain line covers everything else: "Something else? Write to
hello@tcules.com". There is no general enquiry form. Anyone who still sends a non-sales message through
the sales form is accepted.

These selectors exist only on Contact. Everywhere else the button pressed sets the intent
(2026-12-02-intent-comes-from-the-button). "Not sure yet" gets its own generic acknowledgement.

**Why.** "The main purpose of the form is to bring in sales leads." General enquiries are few and rarely
work; an email line reaches a person without cluttering the pipeline. Contact has no button leading to it,
so it is the one place the intent must be asked.

**The mistake it prevents.** A Contact form with no idea what the reader wants, which can only send the
vaguest acknowledgement, and a "General" branch that fills HubSpot with vendor pitches.

**How to apply.** F.8 (worktree tcules-contact-page) builds it with chips (2026-10-19-form-choices-are-chips),
using the same intent values as the CMS. Open: which option starts selected. Claude recommended "Not sure
yet", so a reader who skips the question gets the generic email and every other choice is deliberate;
Devagya has not confirmed it.

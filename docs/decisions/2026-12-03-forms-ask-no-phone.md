---
title: The forms ask for no phone number; no company field; any email address is accepted
date: 2026-12-03
status: active
area: [forms]
source: "Jatin, relayed by Devagya, 3 Dec 2026 (\"Jatin said no Phone field on the form. keep the \"phone\" field interaction that we built but remove it from the form.\"); the company and email rules carried over from Devagya, 2 Dec 2026, on Rakesh's review"
supersedes: [2026-12-02-sales-and-careers-form-fields]
dbf: []
dbf_status: none
enforced_by: review
---

No form asks for a phone number: not the sales form, not the careers application, not the privacy
request. The phone field stays built, with its country code and formatting
(2026-12-02-phone-field-reads-like-the-country), behind `EnquiryForm`'s `asksPhone` switch, which is off
by default and shown on /design/enquiry-form. If it is turned back on, it is optional on sales and
required on careers, as Rakesh asked on 2 Dec.

Unchanged from the entry this replaces: the sales form asks for no company name, and any valid email
address is accepted, Gmail and other personal addresses included. The field keeps its "Work email"
label, and nothing is blocked or flagged by domain.

**Why.** Jatin's call; no reason was given with it. Turning
away a personal address loses the early-stage founders a studio wants; a company field adds a row most
people fill with what their email already says.

**The mistake it prevents.** A phone row on /contact, a service page's close or the careers application;
deleting the phone field's code and its tests along with the row; a company name field returning; domain
checks that block or label Gmail senders.

**How to apply.** `EnquiryForm` (`asksPhone`, off). The team email shows the phone in its facts box only
when one was sent, so it no longer appears (2026-12-02-team-email-reads-at-a-glance), and HubSpot gets
intent without a phone (2026-12-02-intent-comes-from-the-button). The kit's five-field contact set, which
no live page uses, keeps its own phone.

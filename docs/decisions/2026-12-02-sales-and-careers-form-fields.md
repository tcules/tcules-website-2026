---
title: No company field; phone is optional on sales, required on careers and absent on privacy; any email address is accepted
date: 2026-12-02
status: superseded
area: [forms]
source: "Devagya, 2 Dec 2026, on Rakesh's review (\"Company Name is a no\"; \"we can add an optional Phone number\"; \"optional phone on sales, required phone on careers, no phone on privacy request\"; on Gmail and other personal addresses, after Claude recommended accepting them, \"i think we can simplify it and show name + email for info. no need to show domain separately\")"
supersedes: []
dbf: []
dbf_status: none
enforced_by: review
---

The sales form asks for no company name. It takes an optional phone number; careers requires one; the
privacy request has none. Any valid email address is accepted, Gmail and other personal addresses
included. The field keeps its "Work email" label, and nothing is blocked or flagged by domain.

**Why.** Rakesh called phone critical for sales and wanted it on every application. A company field adds
a row most people fill with what their email already says. Turning away a personal address loses the
early-stage founders a studio wants.

**The mistake it prevents.** A company name field returning to the sales form, and domain checks that
block or label Gmail senders.

**How to apply.** `EnquiryForm` field specs per type, and the CMS validation. The team email shows the
name and email only, with no company or domain line (2026-12-02-team-email-reads-at-a-glance). CV upload
on careers waits on private storage (F.10).

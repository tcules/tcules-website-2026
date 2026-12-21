---
title: The form store, with one exception, a sent sales record keeps the name and email it was sent from
date: 2026-12-02
status: superseded
area: [forms]
source: "Devagya, 30 Nov 2026 (\"what happens if someone presses send another and then refreshes the page? anyway, i think it's okay to remember the name and email\"); the form store as ruled 26 and 27 Nov 2026 (2026-11-27-form-store-sent-and-drafts)"
supersedes: [2026-11-27-form-store-sent-and-drafts]
dbf: []
dbf_status: none
enforced_by: "code (src/lib/form-sent.ts SentContact, lib/storage storageAllowed; tests/form-sent.test.mjs)"
---

The 27 Nov form store stands, with one change. A sent form is remembered in the browser per type: sales
until the end of the next business day in the visitor's own time (Monday to Friday, no holidays), careers
for 30 days, privacy not at all. What a reader types lives in memory on the page only, shared by every
placement of the form, and is never written to browser storage, except that a sent sales record now also
keeps the name and email it was sent from, so "Send another" opens with them filled. Every browser
storage read and write goes through the one consent gate (`storageAllowed`), and each submission is
counted once across placements.

**Why.** Someone sending a second enquiry is the same person; asking for their name and email again after
a refresh is friction for nothing.

**The mistake it prevents.** "Send another" opening blank after a refresh, so a returning reader types
their details twice.

**How to apply.** `lib/form-sent` keeps only `name` and `email`, trimmed and length-capped, on the sales
record. Nothing else typed is ever stored.

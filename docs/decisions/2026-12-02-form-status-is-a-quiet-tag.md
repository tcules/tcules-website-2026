---
title: A sent form says so with a quiet tag on the form, never on a button or anywhere else on the page
date: 2026-12-02
status: superseded
area: [forms]
source: "Devagya, F.4 sent-state review, 27 Nov 2026 (\"5b is the worst option because it says something that is already done. i would actually not use the button for this at all. i'd rather have a quiet tag somewhere. the button would be for another submission\"; \"the status is only ever shown on the form in a quiet way. never on a button or anywhere else on the page\"; on the phone sheet, \"the line below the button shouldn't be used for showing status. the button already tells the state when sending\"; \"no 'cancel' button on the send again form\"); 1 Dec 2026 on the send-again form's date (\"yes remove it\")"
supersedes: []
dbf: []
dbf_status: none
enforced_by: review
---

What a form has done is said once, quietly, on the form itself: a small tag, never a button label, a
banner, a line under the button or anything elsewhere on the page. The button only ever does the next
thing: Sending while it sends, then "Send another" for a new submission. The send-again form has no
Cancel button and no longer names the date of the last enquiry.

**Why.** A button that reads "Sent" or "Already sent" "says something that is already done". The button
is for another submission; the state belongs to the form, said quietly.

**The mistake it prevents.** F.4 option 5b (a disabled "Sent" button), the phone sheet using the line
under its button for status, and the send-again form carrying a Cancel button and a "Sent on Tuesday 1
December" tag (design/bottom-sheet, 27 Nov to 1 Dec 2026).

**How to apply.** `EnquiryForm` and its phone sheet: the sending state lives in the button alone; any
note about an earlier send is a quiet tag inside the form. Never add a status line, toast or banner.

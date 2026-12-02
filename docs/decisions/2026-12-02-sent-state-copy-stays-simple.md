---
title: The Sent screen says "We'll get back to you" plainly; no "Thanks NAME", no tracker, no tick without a job
date: 2026-12-02
status: active
area: [forms, content]
source: "Devagya, F.4 sent-state review, 27 Nov 2026 (\"i don't want it to be 'Thanks NAME..' at all ... keep the copy stupid simple. 'We'll get back to you...' kind of a message\"; \"my main issue with Direction B is that it shows a timeline/tracker that isn't going to persist. the user is not gonna come back to it to see updates\"; \"i especially hate the use of blue ticks in direction D because it doesn't serve any purpose\"; \"a horrible attempt at showing the exact form in its exact state just the boxes removed\"; \"the one goal for the success state is a really delightful success state\"; the heard-about chips \"aren't generic like 'Search Engine'\"; \"yes those chips should be in the end state\"); 30 Nov 2026 type sizes (\"'It reaches us as a new enquiry.' is 16px incorrect. should be 14px like the 'optional, pick any'\")"
supersedes: []
dbf: []
dbf_status: none
enforced_by: review
---

The Sent screen's one goal is to be "a really delightful success state", and its words stay plain: a
"We'll get back to you" message, never "Thanks NAME". It shows no timeline or tracker of what happens
next, no blue tick that does no job, and never the sent form itself with its boxes taken away. The
optional "How did you hear about us?" chips sit in the end state, using the studio's own list, never
generic options such as "Search Engine". Helper lines in the form are 14px.

**Why.** A tracker promises updates the reader will never come back to see, so "it feels stupid and
useless". Greeting by name reads as cringe. Delight comes from the moment of sending, not from more
words.

**The mistake it prevents.** F.4 Directions B (a next-steps tracker) and D (the form echoed with ticks),
"Thanks Maya" headings, and generic heard-about chips (27 Nov 2026).

**How to apply.** `EnquiryForm`'s sent view and the phone sheet's. The greeting by name in an email
acknowledgement is a letter's convention and does not break this rule (2026-12-02-acknowledgements-name-no-person).

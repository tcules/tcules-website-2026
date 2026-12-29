---
title: An NDA request still needs a message
date: 2026-12-24
status: active
area: [forms, content]
source: "Jatin, enquiry form review, 24 Dec 2026: \"don't make it optional\", for the NDA too. Devagya, 24 Dec 2026, on a hint that keeps confidential details out: \"sure\""
supersedes: []
dbf: []
dbf_status: none
enforced_by: "the enquiry form and its API route both refuse an empty message"
---

Ticking "Need an NDA first?" does not make the message optional. The hint under the message then reads
"One line is enough, nothing confidential."

This changes one line of 2026-12-21-commercial-enquiry-follows-jatins-spec, which let the message stay
empty. The rest of that ruling stands.

**Why.** Every enquiry then says something, so our reply can quote it and remind the reader what they asked.

**The mistake it prevents.** An NDA request that arrives blank, and a reply with nothing to refer back to.
Asking for a message beside "Keep details private for now." with no word on what is safe to write.

**How to apply.** `EnquiryForm` keeps the message required in every state of a sales form; the hint is
`nda.hint` in the enquiry copy.

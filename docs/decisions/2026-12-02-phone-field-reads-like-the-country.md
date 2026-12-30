---
title: The phone is one field, its country code a segment, and it reads and writes numbers as that country does
date: 2026-12-02
status: active
area: [forms, components]
source: "Devagya, F.8 review of /contact, 2 Dec 2026 (\"better design for the phone input\"; \"can we place the most popular countries at the top\"; \"tabbing into the country code selector should automatically open it\"; \"when i use the mouse to open the dropdown and select a code, the field loses the bg color and vanishes. focus is also lost\"; \"phone should only allow 10 digits to be typed in at most?\"; \"region based number formatting possible?\"; \"is it possible to identify the country code as soon as it gets completed, then update the dropdown and remove it from the text input?\")"
supersedes: []
dbf: []
dbf_status: none
enforced_by: review
---

The phone field is one box. The country code is the start segment of that box, as `https://` is in the
link field. Its list opens under the whole field when Tab reaches it, starts with the most-used codes and
a rule, and searches by name or code. A pick, even of the code already chosen, moves focus into the
number, and the field keeps its focus ring the whole time.

The number formats as the chosen country writes it ("(415) 555-0123", "07826 136879"), including a number
typed without its trunk prefix ("7826 136879"). It takes no more digits than that country's longest
number, plus the trunk prefix when the number starts with it. A flat 10 was weighed and refused: it
turns away real numbers in China, Germany and India. A calling code typed, pasted or filled in with `+`
or `00` moves into the segment the moment it is whole, and a whole number corrects a shared code's
country (+1 613 is Canada). What is sent is one international number ("+44 7826 136879").

The most-used codes are ASSUMED from the studio's client markets (US, UK, India, Canada, Australia,
Germany, Netherlands, Ireland, UAE, Singapore) until the submissions can be counted.

**Why.** Two boxes read as two questions. A number in its country's shape is easier to check by eye, and
a cap or a code the field works out for itself saves the visitor from fixing what the form could have
known.

**The mistake it prevents.** A code box beside a number box; a list that must be scrolled for the US or
the UK; a field that loses its ground and focus after a pointer pick; a flat digit cap; a pasted "+44"
number misread as national.

**How to apply.** `Input` `lead` with a select in `appearance="segment"` and `openOnFocus`;
`lib/phone.ts` (`format`, `maxDigits`, `matchCode`, `countryOf`, the popular list). Tested by the phone
entry suite (133 cases, F.8). 2026-12-02-input-affix-is-a-segment and 2026-11-27-smarter-form-fields still
hold.

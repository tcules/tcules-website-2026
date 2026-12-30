---
component: Checkbox
tier: 1 · control
status: approved
owner: Devagya
date: 2026-12-21
---

# Checkbox

## 0 · Front matter
Asked for on 21 Dec 2026 (owner): the enquiry form's "Need an NDA first?" was drawn as a Chip, and a chip
is one choice in a set. A single yes-or-no answer is a different control, so it is its own primitive rather
than a look of Chip.

## 1 · Identity
One yes-or-no question, answered by ticking a box and sent with its form. Not Chip (a set of answers,
drawn as pills) and not a switch (a switch acts at once, as a setting does).

## 2 · Anatomy
Box (the control: an edge at rest, filled with a tick when checked) · label (the question, beside the box,
wrapping beside it) · description (optional, always shown, starting under the label).

## 3 · Props / API
Every `<input>` attribute except `type`, `className`, `size`, `style`; `name` (required); `children`, the
label, a string in sentence case; `description?`, the line under it, joined to the control's
`aria-describedby` with any the caller passes. Uncontrolled (`defaultChecked`) or controlled (`checked`,
`onChange`).

## 4 · Variants × sizes
One. The box is 18 beside a body-sm label.

## 5 · States
Rest · hover (a pale ground and a firmer edge on the box) · checked (filled, tick) · focus (the ring round
the box) · disabled and disabled-checked (label and description dimmed). Checking moves nothing.

## 6 · Per-surface colour
`tokens/components/checkbox.css`, every token on every surface. The box edge clears 3:1 against the ground
everywhere (paper 3.16, tint 4.39, ink 5.41, blue 3.78); the checked box too (ink fills brandeis-300, as the
accent's 500 is 2.77:1 there). Description ink clears 4.5:1.

## 7 · Geometry & spacing
Box to label: `tight`. Label to description: `inline`, the description being the label's. The control owns
no distance outside itself.

## 8 · Typography
Label `--text-body-sm`; description `--text-caption`. Sans, the author's case.

## 9 · Responsive
None of its own: the label and description wrap in whatever column holds it.

## 10 · Composition
Placed by the caller's Layout or Cluster. Used by EnquiryForm for the NDA question.

## 11 · Accessibility
A real checkbox in its label: name from the label, Space toggles, posts with the form. The description is
`aria-describedby`. Box and checked box at 3:1 or more (SC 1.4.11); text at 4.5:1 or more.

## 12 · Content edge cases
A long label wraps beside the box, which stays on the first line; a long description wraps under the label.

## 13 · Motion
The hover ground and edge ease on the medium beat; checking swaps at once. Reduced motion: instant.

## 14 · Do's and Don'ts
Do use it for one answer that stands alone. Don't use it for a set of answers (Chip), a setting that acts
at once, or a question that needs its own explanation to make sense (write a better label).

## 15 · Specimen plan
`/design/checkbox`: a long label and description in a narrow column; rest, checked, with and without a
description, disabled and disabled-checked, on all four surfaces.

## 16 · New token requests
`--chk-*`, in `tokens/components/checkbox.css`.

## 17 · Open questions
None.

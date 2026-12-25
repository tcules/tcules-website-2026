---
component: Tooltip
tier: 1 · control
status: draft
owner: Devagya
date: 2026-12-22
---

# Tooltip

## 0 · Front matter
Asked for on 22 Dec 2026 (owner): the enquiry receipt's "Replace link", "Remove link" and "Change" become
icon buttons with tooltips. The name of an icon-only control had no component.

## 1 · Identity
The name of one icon-only control, in a word or two. Not a hint: nothing may be said only here, because a
touch screen never shows it.

## 2 · Anatomy
Anchor (wraps the control) · tip (the label on a ground that reverses its surface, above the control).

## 3 · Props / API
`label` (required), the same words as the control's `aria-label`. `children`, the one icon-only Button.

## 4 · Variants × sizes
One.

## 5 · States
Hidden at rest. Shown on hover after a short delay, and on keyboard focus. It stays while the pointer is on
the tip. Reduced motion shows it without the fade.

## 6 · Per-surface colour
`tokens/components/tooltip.css`, every token on every surface: ink ground on paper and tint, white ground on
ink and blue.

## 7 · Accessibility
The tip is `aria-hidden`; a screen reader hears the control's `aria-label`. It covers no text the reader is
using, so it needs no dismissal of its own (WCAG 1.4.13).

## 8 · Where it is used
`SalesReceipt` (the saved start date and brief link). Specimen: `/design/tooltip`.

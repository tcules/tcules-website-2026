# Forms review with Rakesh, 1 December 2026, and Devagya's decisions

Rakesh reviewed the enquiry forms and the F.9 email drafts with Devagya on 1 December 2026 (Granola, "Inquiry
form email design and response messaging"). The recording has one microphone track, so which points were
Rakesh's was worked out from the conversation. Most of the second half of the transcript is garbled, so the
form-field points are less certain than the email points.

Devagya decided each point on 2 December 2026. The rulings are logged in `docs/decisions/` (dated 2026-12-02);
this note keeps what was asked and what was decided side by side.

## What Rakesh asked, and what was decided

| # | Rakesh asked | Devagya decided | Ruling |
| --- | --- | --- | --- |
| 1 | Warmer wording: drop "enquiry", say "Thanks for getting in touch", use their name. | Yes. Sales heading "Thanks for getting in touch"; every acknowledgement opens "Hi Maya, …". | acknowledgement-copy-follows-the-button |
| 2 | No named person: whoever is named becomes the person the lead expects. "One of our design consultants" instead, but keep it human. | No named person, but a receiving party: "Tcules", "Digital Product Studio", black-on-white logomark. "Tcules design consultants" was rejected as horrible. Letter look. Undoes round 2's Anshu Jain signature. | acknowledgements-name-no-person |
| 3 | Separate sales emails per intent: review, capacity, quote, and a generic one for Contact. | Yes, four: review, capacity, quote, "Not sure yet". First-draft next steps, editable in the CMS, revised after Jatin's review. | acknowledgement-copy-follows-the-button |
| 4 | No calendar link yet; a generic "we'll get in touch to set up a meeting". | Agreed. Booking links come later. | (no ruling) |
| 5 | "While you wait" links matched to the person, even to what they wrote; what does someone from Home or the nav see? | Build it, "as customized as possible", labelled only "While you wait". The page picks the items; a CMS default set covers pages that say nothing. Matching to what they wrote goes to Jatin. | while-you-wait-is-personal |
| 6 | Careers links: About, How we work, Future Interfaces Lab. | Yes. | while-you-wait-is-personal |
| 7 | Privacy kept generic, with their name. | Yes. No links on privacy. | while-you-wait-is-personal |
| 8 | Sales fields: company name, optional website, work email (how to check it is one?), phone (critical for sales). | No company name. Optional phone. Any email accepted, Gmail included; the team email shows name and email only. | sales-and-careers-form-fields |
| 9 | Careers: phone, CV upload, portfolio with a View portfolio button. | Phone required on careers (none on privacy). View portfolio and View CV buttons. CV upload waits on private storage (F.10). | sales-and-careers-form-fields, team-email-reads-at-a-glance |
| 10 | The "Ask for a quote" and capacity buttons open a form whose copy still says "Book a free product review". | A dynamic form section whose copy follows the button pressed, relevant in the first pass, edited by Jatin later. The button's intent is recorded. | intent-comes-from-the-button |
| 11 | Contact's form says "Book a free product review", but people contact for many reasons. | Contact is a sales form with four engagement choices (review, capacity, quote, Not sure yet), required, one pre-selected; Careers has its route; "Something else? Write to hello@tcules.com"; no general form. | contact-is-a-sales-form (proposed) |

## Other decisions in the same session

- **Recipients per form type** (sales six people, careers three, privacy two): form-email-recipients-by-type.
- **Reply times:** one business day for sales and privacy, no promise for careers: replies-within-one-business-day.
- **Team email layout and subject** ("Enquiry · Maya Chen · Quote"): team-email-reads-at-a-glance.
- **The email look:** a paper card on the tint, an explicit radius, centred openings, light only (dark mode
  dropped after testing): form-emails-boxed-and-light.
- **Dates** read "Wednesday 2 December 2026": dates-weekday-day-month-year (logged on design/bottom-sheet with F.4).

## Still open

- **Which Contact option starts selected.** Devagya asked for one pre-selected; Claude recommended "Not sure
  yet". Not yet confirmed.
- **"No one can reach the Contact page from a button."** Devagya said this on 2 Dec. The proposed ruling
  2026-11-25-asks-go-to-the-page-form still sends a button on a page with no form of its own to `/contact`.
  One of the two needs to give.
- **CVs** (F.10). The site's only storage bucket is public, so CVs need a private bucket or an email attachment.
  Retention and the privacy policy are Jatin's call.

## For Jatin's review

1. The next steps for each of the four sales emails, and careers.
2. Choosing "While you wait" items from what the person wrote.
3. The form section's copy for each button, and Contact's copy.
4. CV storage and retention.

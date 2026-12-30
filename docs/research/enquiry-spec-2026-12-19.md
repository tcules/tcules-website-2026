<!--
Jatin's commercial enquiry specification, shared in #tcules-website on 19 Dec 2026
(Tcules-Enquiry-Spec.md, v1.0), kept here verbatim so every session builds from the same text.
Devagya, 21 Dec 2026: it supersedes earlier rulings where they differ; calendar booking comes later
(the release goes live on manual follow-up); the "a person already replied" suppression is parked;
Devagya is the backend owner. How it maps onto the site: docs/specs/EnquiryForms.md and docs/TRACKER.md.
-->

# Tcules.com · Commercial enquiry specification

**For Devagya and the implementation team · 19 December 2026 · v1.0**

Use this document for the build. It supersedes earlier commercial form and email drafts, including Tcules-Enquiry-Copy.md. Keep the existing careers, legal, general and partner journeys separate.

## 1. Build at a glance

| Visitor chooses | Form purpose | One optional action after receipt | Acknowledgement starts a conversation about |
| --- | --- | --- | --- |
| Book a free product review | Get a senior designer’s opinion | Choose a meeting time | The one thing they would change |
| Add design capacity | Find someone to join the team | Indicate a start window | The first piece of work to hand over |
| Ask for a quote | Define and price a project | Share an existing brief | The milestone that matters |
| Not sure yet · Contact only | Find a starting point | None | What prompted the enquiry |

**The enquiry is complete as soon as the server saves it.** Scheduling, answering an extra question and sharing a brief are optional. Closing the page immediately must still result in an assigned enquiry, a team notification and one acknowledgement, unless the owner has already replied personally.

### Locked interaction matrix

| Interaction | Desktop | Mobile |
| --- | --- | --- |
| Book a free product review | Scroll to exposed review form | Bottom sheet |
| Add design capacity | Contextual popup | Bottom sheet |
| Ask for a quote | Contextual popup | Bottom sheet |
| Discover exposed form by scrolling | Free product review | Free product review |
| Commercial CTA on page without form | Contextual popup | Bottom sheet |
| Job application | Dedicated application experience | Dedicated application experience |
| Legal, general and partnerships | Respective contact routes | Respective contact routes |

- Use the site’s existing mobile breakpoint. A pricing card, header or article CTA passes an explicit intent. Never derive intent from the button wording or the last CTA clicked.
- The exposed form always offers a review, including on Insights. A secondary CTA never changes its heading, copy, button or destination. Scrolling and changing pages never carry a secondary choice forward.
- On Contact, retain the explicit commercial choice including “Not sure yet”. A review CTA targets the review option if an inline review is available. Otherwise apply the no-form rule. Keep a dedicated Contact selector separate from any permanent review section.
- One component with separate drafts per intent. Inline and sheet share one review draft. Keep unsent edits in memory during the current tab’s client-side navigation. Reopen the same intent to resume. No personal data in URLs, persistent browser storage or analytics. Clear only the submitted draft. A full reload can clear unsent drafts.
- After success, reopening the same intent on the page shows its receipt, with “Start another enquiry” as a quiet reset. A different intent still opens its own form. Never auto-open on load, scroll or return.

## 2. Form content

Use the current site type, spacing, colours, buttons and focus treatment. On desktop place the proposition and proof beside the fields. On mobile keep them short, above the fields. Use a single column, permanent labels and the same field order throughout. No extra step before submission.

### Free product review

> **Work with us before you hire us.**
>
> Get a free product review with the senior designer who would lead your project. Take away a written recommendation, even if you decide to do the work yourself.
>
> **90+ projects · 19 countries · [4.8 on Clutch](https://clutch.co/profile/tcules-saas-product-design-studio)**

**Compact sheet copy** · “Get a senior designer’s opinion and a written recommendation you can take back to your team.” Keep the headline, proof line and price clarity in the button.

### Other commercial forms

| Intent | Heading | Supporting line |
| --- | --- | --- |
| Capacity | What would you like a designer to take off your plate? | We’ll suggest who could join your team, how much of their time you’d need and when they could start. |
| Quote | What would you like us to price? | Tell us what needs to be ready. We’ll clarify the scope, cost and dates with you before work begins. |
| Unsure | What prompted you to get in touch? | Tell us what’s happening. We’ll suggest where to start. |

Use the same compact proof line across commercial forms. Keep the review promise exclusive to review requests. Link only the Clutch rating. Store proof values once in the CMS.

### Fields, in order

| Field | Required | Implementation and inline error |
| --- | --- | --- |
| Name | Yes | Autofill name. Accept a single name and all scripts. “Enter your name.” |
| Work email | Yes | Email keyboard and autofill. Accept valid personal addresses too. “Enter an email address we can reply to.” |
| Product or company website (optional) | No | URL keyboard. Accept a bare domain or HTTP(S) link. Normalise a missing scheme to HTTPS. Reject embedded credentials. “Enter a website such as example.com, or leave this blank.” |
| Message · label below | Yes | Multiline. A single meaningful line is enough. Reject whitespace-only. “Tell us a little about what you need.” |

| Intent key | Message label | Hint | Submit button |
| --- | --- | --- | --- |
| review | What are you working on? | A sentence or two is enough. | Book a free product review |
| capacity | Where could your team use some help? | A project, a deadline or a gap in the team is enough. | Discuss design capacity |
| quote | What should we include in the quote? | A rough outline is fine. | Request a project quote |
| unsure | What are you trying to work out? | One line is enough. | Send enquiry |

Below the button, show “We’ll reply within one business day.” Keep the existing privacy link. Add a quiet **Need an NDA first?** control. Selecting it sets an explicit flag and displays “We’ll arrange an NDA first. Keep details private for now.” Allow an empty message and website in this mode. Make the selection reversible. In private mode retain the selected intent and change the form submit label to “Request an NDA”. Never request passwords, product logins, phone numbers, WhatsApp details or referral attribution.

### Interaction details

- Give CTAs real Contact destinations as a fallback, passing only an allowed intent. With JavaScript active use the locked matrix. For an inline jump, account for the sticky header, focus the form heading and respect reduced motion.
- Move focus to an overlay heading, keep focus and background scrolling inside the active surface, provide a labelled Close button and support Escape. Return focus and scroll position to the opener. The first Back action from a sheet should close it. Preserve the draft when dismissed.
- Let the sheet grow to the available viewport with one scrollable content area. Respect safe areas. Ensure keyboard, browser bars and zoom never hide the focused field, error or submit button. Keep a visible way out. No forced keyboard on open or nested popups. Preserve state on rotation or resizing.
- Validate on the client and server. Keep values, associate errors with fields and focus the first invalid field. During submission show “Sending…” and prevent a second submit. Announce success by focusing the receipt heading. No automatic redirect.

## 3. Thank-you states

Replace the form in its current location. Show the receipt before loading anything else. Display the submitted address as escaped text. The visitor can always leave. On dismissing an optional step, keep the receipt in place or return to the originating page if in an overlay.

### Review

> **We’ve received your review request.**
>
> Would you like to choose a time with a senior designer now? If you leave it with us, we’ll email you at {{email}} within one business day.
>
> **Choose a time** · I’ll leave it to you

Open live availability only on demand. Reuse the visitor’s name and email. Display date, duration and editable local time zone before confirmation. Keep the calendar within the same experience where possible. If a hosted booking page is required, provide a return to the receipt.

| State | Show |
| --- | --- |
| Confirmed by the booking service | “Your review is booked for {{local_date_time}} {{zone}}.” Show the confirmed host when known, plus “Manage booking”. |
| Slot taken | “That time has just gone. Choose another time or leave it with us.” Refresh slots. |
| Empty, unavailable or blocked | “We have your request. We’ll email you within one business day to arrange a time.” |
| Confirmation uncertain | “We’re checking your booking. We have your enquiry and will email you shortly.” Reconcile status before offering another booking. |

### Capacity

> **We’ve received your request for design support.**
>
> We’ll email you at {{email}} within one business day about availability.
>
> When would you ideally like someone to start?
>
> **As soon as possible** · **Within a month** · **Later** · **Skip**

Save one choice on tap, show “Thanks, we’ve added that to your enquiry.” and offer “Change”. Do not require a second submit. Skip leaves the date unset. If a start window is already known from a structured source, show it with Change instead.

### Quote

> **We’ve received your quote request.**
>
> We’ll email you at {{email}} within one business day to clarify the scope. Already have a brief?
>
> **Share a brief** · I’ll send it later

Expand one field labelled “Link to your brief” with **Add link**. Accept a shareable HTTPS URL. Show “Only share a link you’re comfortable giving Tcules. You can also reply to our email.” On save, show “We’ve added the link to your request.” Offer Replace or Remove. Do not fetch the link automatically or ask the buyer to make it public. No upload system in this release.

### Unsure, NDA and failures

- **Unsure** · “Thanks for getting in touch. We’ll email you at {{email}} within one business day with a suggested next step.” Stop there.
- **NDA first** · Overrides all optional steps. “We’ve received your request. We’ll email you within one business day to arrange the NDA. Please keep product details private until it’s in place.”
- **Confidentiality mentioned in the message** · Use the neutral response from section 4 on screen and in email. Suppress extra steps until a person has checked.
- **Optional update failed** · “Your enquiry is safe. We couldn’t save that extra detail. Try again or reply to our email.” Retry only the update.
- **Initial save failed** · Keep the full draft. “We couldn’t send your enquiry. Please try again or email hello@tcules.com.” If the result is uncertain, retry using the original request key. Never display success on a timeout alone.

## 4. Acknowledgement emails

**Goal** · Start a useful conversation. Make booking convenient and support the promise with one relevant example. Use a short, personal email with a monitored Reply-To, an accessible HTML version and a plain-text equivalent. No banner, link list, marketing opt-in or internal colour band. Never imply a person has reviewed the submission yet.

**Assembly** · Send from Tcules. Start with “Hi {{first_name}},” or “Hi,” when a preferred name is unavailable. Insert the selected body, the matching scheduling line, then the sign-off “The Tcules team”. Add at most one relevant P.S. after the signature. Omit empty blocks and unfilled tokens. Keep confidential details, URLs supplied by visitors and free text out of the receipt.

### Review

**Subject** · A question before your free product review

> Thanks for inviting us to take a look.
>
> **If you could change one thing about your product tomorrow, what would it be?**
>
> It might be something customers keep asking for, a decision your team keeps revisiting or simply something that’s never felt quite right. A line or two in reply would give us a place to start.
>
> We’ll talk through what we’d change, what we’d protect and why. Afterwards, you’ll have our recommendation in writing.

### Capacity

**Subject** · Finding the right designer for your team

> Thanks for getting in touch.
>
> **What’s the first piece of work you’d hand over to a designer?**
>
> A feature that’s still taking shape calls for different support from a release that’s waiting on the last few interactions. A line about the work is enough. No job description needed.
>
> We’ll use that to suggest who could help, how much time they’d need and when they could start.

### Quote

**Subject** · What should your Tcules quote cover?

> Thanks for asking us to price your project.
>
> **Is there a milestone you’re working towards?**
>
> For a customer demo, a working prototype might be enough. For a launch, we’d also need to understand what has to work with live data on day one.
>
> If there’s a date or a commitment behind this project, reply with it. It’ll help us separate what needs pricing now from what can wait.

### Unsure · Contact only

**Subject** · Your enquiry with Tcules

> Thanks for writing. You can leave the choice of service open.
>
> If there’s a decision or deadline behind your enquiry, you’re welcome to reply with it. We’ll email you within one business day with where we’d start and why.

### NDA override · Complete body

**Subject** · Your NDA request with Tcules

> We’ve received your request and will be in touch within one business day. Would you like to use your agreement or ours?
>
> Please keep product details and access information private until the agreement is in place.

Wrap this body with the normal greeting and sign-off only. Suppress scheduling, proof and other questions. If an NDA is requested in free text, route it for human handling. As a precaution use a neutral receipt for clear mentions of “NDA”, “non-disclosure” or “confidentiality agreement” without the explicit flag. “We’ve received your enquiry and will email you within one business day. There’s no need to share anything further for now.”

### Choose the right version at send time

Apply these rules in order. Acknowledgement delivery must survive the tab closing.

1. **Save and notify immediately.** Queue one acknowledgement for 90 seconds after acceptance. Do not wait for a booking or any further action. At dispatch, read the latest saved state. If a human has already sent a substantive response, suppress the automated duplicate.
2. **Apply confidentiality rules first.** Otherwise choose the body by the submitted intent. Use the following short alternatives in place of the entire standard body for a detailed enquiry, a shared brief or an already answered question. Use the short version for a multi-line message, 160+ characters, any embedded link, or an explicit answer captured elsewhere. For other short enquiries use the standard version. Introduce the question with “If you haven’t already covered this, a quick question.” when the answer might already be in the message. These cues cannot establish meaning. Do not add AI classification as a dependency.
3. **Use known details once.** If a website was supplied, add “Thanks for including the website.” If a start window was saved, add “We’ve noted your preferred start window.” If a brief was added, use the brief variant below. Never ask twice for a structured detail. If a later update arrives after sending, update the team record only.
4. **Select one scheduling line** from the table. If a meeting is already booked, suppress any invitation to choose another time. The optional question never gates the meeting. Do not send another acknowledgement when a booking arrives later.
5. **Select proof** using a curated CMS mapping of intent and page topic. Leave it out if the match is weak. No generic resource list.

| Short variant | Replacement body |
| --- | --- |
| Review | Thanks for the context. We’ll use what you sent as our starting point. If there’s anything you’d like us to pay particular attention to, you can reply here. We’ll send our recommendation in writing after the review. |
| Capacity | Thanks for describing the work. We’ll use it to assess the right mix of experience, availability and weekly commitment. You can add anything else by replying here. |
| Quote | Thanks for the detail. We’ll check what’s included, flag any assumptions that affect the price and come back with the next step. You can reply here with any changes. |
| Quote with brief | Thanks for sharing the link to your brief. We’ll start there and come back with any questions that could affect scope, price or timing. |
| Unsure | Thanks for the background. We’ll email you within one business day with a suggested next step. |

Use the neutral subject “Your free product review with Tcules” with the short review body and “Your project quote request with Tcules” with the short quote body.

| Booking status | Exact scheduling line |
| --- | --- |
| Review, no booking | If you’d like to get a time in the diary, [choose a time for your review]. We’ll also reply personally within one business day. |
| Capacity, no booking | Prefer to talk it through? [Find a time to discuss your team]. We’ll reply within one business day. |
| Quote, no booking | You can also [choose a time to discuss the scope]. We’ll reply within one business day. |
| Confirmed, any commercial meeting | We’re meeting on {{local_date_time}} {{zone}}. [Manage your booking]. |
| Failed, cancelled, no calendar or no slots | We’ll email you within one business day to arrange the next step. |
| Pending confirmation | We’re checking your booking and will email you shortly. |
| Unsure or NDA | Omit this block. |

Bracketed phrases are inline links. Only show real, configured routes. If host assignment is confirmed, add “You’ll be speaking with {{host_name}}.” The calendar service owns the invitation and subsequent schedule changes.

**Approved proof examples** · Use only for the indicated context. Link the descriptive words.

- Review, scheduling or general B2B workflow · P.S. [One interview changed how we approached scheduling for Doodle.](https://www.tcules.com/case-studies/doodle-case-study-automating-enterprise-meeting-scheduling)
- Capacity, ongoing embedded support · P.S. [Primelis’ CPO describes three years of working with our designers.](https://www.tcules.com/how-we-work)
- Quote, mature software redesign · P.S. [See what we kept and what we changed in Benchmark Gensuite.](https://www.tcules.com/case-studies/legacy-saas-modernisation-information-architecture)

## 5. Implementation contract

### Front end and service

Use the existing stack and submission route. The following names describe the contract and can be mapped to existing fields.

| Operation | Input or source | Required result |
| --- | --- | --- |
| Create enquiry | Unique request key, intent, name, email, optional website, message, NDA flag and source context | Validate, persist and enqueue jobs durably. Return an opaque receipt reference. Same key and payload return the prior receipt. Never deduplicate by email alone. |
| Update optional detail | Authorised receipt, capacity start window or quote brief link | Update the original record and notify its owner. Allow only the field for that intent. Repeating the same update has no extra effect. |
| Schedule | Short-lived link for the enquiry and correct meeting type | Resolve booking state on open. If already booked, show the current booking or its management route. Opening a link alone must never book or change anything. |
| Booking update | Verified provider event, external booking reference, status, host and time | Reconcile on the server. Deduplicate events, ignore stale changes, update the same enquiry and notify its owner. |
| Send acknowledgement | Enquiry ID and latest state | Exactly one logical send per enquiry. Record provider status and retry transient failure safely. Alert the owner on a bounce or permanent failure. |

- Keep the enquiry, booking and mail states separate. Calendar or email outages never undo acceptance. A click or a browser return alone cannot confirm a booking. When state is ambiguous, check the provider before offering another slot. A cancellation releases the old booking. Rescheduling updates it without creating another lead.
- Treat all supplied text and links as untrusted. Validate and escape server-side. Restrict access to private records, use the existing anti-spam controls, throttle abuse and never expose edit permission through a guessable identifier. Use an authorised session or a scoped expiring token for changes. Keep calendar secrets server-side.
- In Strapi, maintain the form strings by intent, shared proof values, optional page-to-proof mapping and email content. Keep routing, recipient allowlists, calendar configuration and state rules in controlled application settings. Missing CMS proof means omit it. Missing calendar means manual follow-up.
- Use the monitored sales inbox and existing lead store. Sync the CRM if connected. Set customer Reply-To to that monitored route. Keep replies associated with the original enquiry. Internal alerts use the existing blue Sales band plus a text label for intent. Show source, message, website, NDA status, optional detail, booking status, owner and follow-up due time only to authorised staff. Update the same record when extra details arrive.
- The assigned owner replies personally within one business day even if a calendar invitation has gone out. Answer direct questions first. For reviews, ask one question grounded in the submission or share an observation. Suggest times only if needed. After the review send a short written recommendation, what to leave alone and what could change the advice.

### Attribution

Capture the CTA ID, placement, originating page, entry surface, intent and page where the enquiry is submitted. Label passive discovery as “inline discovery” with no CTA. Preserve first entry and latest explicit CTA for each draft independently. Example · A visitor opens Quote in pricing, closes it and scrolls to Review. The resulting review is inline discovery. The earlier quote click is a separate event.

| Event | Trigger |
| --- | --- |
| cta_click | Explicit CTA activation |
| form_view | First real visibility per surface opening or inline page view |
| form_start | First user edit per draft |
| enquiry_accepted | Server-confirmed unique enquiry, once per ID |
| optional_detail_saved | Successful save of a start window or brief, type only |
| booking_opened | Scheduler opened, distinguish email from website |
| meeting_booked | First confirmed booking per enquiry |
| meeting_rescheduled / meeting_cancelled | Verified provider change |
| meeting_held / opportunity_qualified | Actual outcomes recorded by the team |

Respect consent settings. Use controlled labels and anonymous event keys for analytics. Never send names, addresses, message text, website or brief URLs, access tokens or raw query strings. Mask all form fields in replay tools. Keep CRM delivery independent of analytics. Report by intent and surface. Compare enquiries per form start, booked and held meetings per accepted enquiry, and qualified opportunities per accepted enquiry. Exclude non-commercial routes and test traffic.

## 6. Acceptance checklist

Run against staging with test recipients and a test calendar. These are tests for the team to execute before release.

| ID | Action | Pass condition |
| --- | --- | --- |
| 01 | Activate all three pricing CTAs on desktop, then mobile | Desktop review reaches the exposed form. The other two open the correct popup. Mobile opens each in its own sheet. |
| 02 | Open capacity, type, close, scroll past the exposed form twice, open quote and return | Exposed form stays Review. Drafts remain separate. A new page opens in its normal state. |
| 03 | Start a mobile review inline, open a review CTA, rotate, close, then submit inline | The same review draft survives. Only one request is stored. Focus and scroll return correctly. |
| 04 | Use all three CTAs on a page with no exposed form | Correct popup or sheet. Fallback link preserves the intent when scripting is unavailable. |
| 05 | Reach the form by scrolling after a quote click | Review is attributed to inline discovery. Quote click remains a separate event. |
| 06 | Test a single name, a personal email, a bare domain, blank optional URL, whitespace and a bad email | Valid inputs pass. Errors are readable and associated with the right fields. Invalid attempts preserve the draft. |
| 07 | Double-tap submit, lose the connection after the write, retry, then reload | One record, one acknowledgement, one accepted conversion. No false success. |
| 08 | Close immediately after acceptance | Sales still receives the enquiry. The queued acknowledgement goes out without requiring another click. |
| 09 | Book before acknowledgement, then repeat after acknowledgement using a second test enquiry | First email reflects confirmation. In the second case the old email link resolves to the existing booking. No duplicate invitation or enquiry. |
| 10 | Test a taken slot, blocked scheduler, missing configuration, delayed confirmation, changed time zone, reschedule and cancel | Correct fallback, local times and latest confirmed state. The enquiry survives every branch. |
| 11 | Change a capacity start window, skip it, and simulate a failed optional update | Only the original enquiry changes. No second submit. Failure offers recovery. |
| 12 | Add, replace and remove a quote link. Test an invalid link | Only an authorised quote can change its link. Email reflects the saved state at dispatch. No raw link leaks to analytics. |
| 13 | Preview review, capacity, quote and unsure emails with short and detailed messages, no preferred name and no proof | Correct subject, one suitable body, no unfilled tokens, no empty proof block. A reply reaches the assigned team. |
| 14 | Submit NDA-only and free-text confidentiality requests | Correct private or neutral response. No request for further details, access, proof or scheduling. |
| 15 | Block mail delivery and analytics separately | Saved enquiry remains visible to Sales. Mail error is actionable. Analytics failure has no impact on the visitor. |
| 16 | Exercise keyboard-only navigation, screen reader, reduced motion, 200% zoom and mobile keyboard | Focus, dismissal, errors, controls and success announcements work. No covered controls or background scroll. |
| 17 | Submit a test job application, legal, general and partnership enquiry through their own routes | No commercial receipt, scheduling automation or sales conversion fires. |
| 18 | Open the same CTA after success, then choose Start another enquiry | Receipt first. Explicit reset creates a blank draft with a fresh key. |

**Device coverage** · Include real iOS Safari and Android Chrome, a narrow 320 CSS pixel viewport, landscape, desktop Chrome, Safari and Firefox. Test both sides of the existing breakpoint.

### Release checks

- **Devagya** · Verify the matrix, CMS defaults, form state, responsive layout, confirmations and analytics with staging evidence.
- **Backend owner** · Check storage, mail delivery, monitored replies, booking callbacks, duplicate prevention, permissions and backup handling. Configure meeting types, host availability and booking links for each supported intent. Leave unconfigured calendars on manual follow-up.
- **Sales and design** · Assign a named owner and backup, define the business-day calendar, ensure senior designer availability and reserve time for the promised written recommendation. Check live proof and client links before publishing.

**Implementation defaults chosen for v1** · 90-second acknowledgement delay, one optional action per journey, a shareable brief link instead of file upload, manual scheduling fallback and short email variants for detailed messages. The delay and message-length rule are configurable. No conversion uplift is assumed.

**Reference pages** · [Why Tcules](https://www.tcules.com/why-tcules) · [Contact](https://www.tcules.com/contact) · [How we work](https://www.tcules.com/how-we-work) · [Clutch](https://clutch.co/profile/tcules-saas-product-design-studio)

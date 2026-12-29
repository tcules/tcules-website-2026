# Tag Manager and GA4 setup for the forms

The changes the Tag Manager owners make for the form system (docs/TRACKER.md F.17). It is written for
someone with edit access to the container who has not seen the website's code. What each event means is
in docs/specs/EnquiryForms.md § 6.

- **Tag Manager container:** `GTM-KMJSP983` (tagmanager.google.com)
- **GA4 property:** the one with web stream measurement ID `G-LVLFBKRT38` (analytics.google.com)
- **Google Ads conversion:** ID `11278509028`, label `Y7YOCKfittwYEOTHgYIq`

The steps are in three groups, by when they can be done. Tag Manager loads on the live site only, and the
live site sends the new form events only once F.17 ships, so the first group can go in today without
changing anything visitors or reports see.

| Group | When | Sections |
| --- | --- | --- |
| A | **Now**, before F.17 | 1 to 5 |
| B | **On the day F.17 goes live** | 6 and 7 |
| C | **After the check in section 7 passes.** Never before F.17 | 8 |

Names below such as `DLV - cta_id` and `GA4 - Form events` are suggestions; any name works, as long as the
values match. To undo a publish, open **Versions** and publish an earlier one: version 18 before F.17, but
from F.17 on always `Forms: F.17 preparation (group A)`. Version 18 does not hear `enquiry_accepted`, so
going back to it after F.17 would stop leads counting. Menu names are as of December 2026; if Google has moved one, the search box at the top of
GA4 and of Tag Manager finds the page by name.

---

## Group A · do now

Do sections 1 to 5 in one Tag Manager workspace and publish once at the end of section 5.

### 1 · GA4: register the custom dimensions

GA4 only shows a parameter in reports once it is registered, and only from that day on, so this goes
first.

1. Open analytics.google.com and pick the property with `G-LVLFBKRT38`.
2. Click **Admin** (the gear, bottom left).
3. Under **Property settings**, open **Data display**, then **Custom definitions**.
4. On the **Custom dimensions** tab, look through the list. `origin_route` and `placement` may already
   be there, since the existing lead tag sends them. Skip any row below whose event parameter is already
   listed.
5. For each row below: click **Create custom dimension**, fill in the four fields, click **Save**.

| Dimension name | Scope | Description | Event parameter |
| --- | --- | --- | --- |
| CTA ID | Event | The enquiry button pressed: page and position | `cta_id` |
| Placement | Event | Where the button or form sits on the page | `placement` |
| CTA destination | Event | Where the button led: inline, contact, sheet or popup | `destination` |
| Form type | Event | sales, careers or privacy | `form_type` |
| Form view trigger | Event | How the form was reached: cta or scroll | `trigger` |
| Form surface | Event | Where the form was drawn: inline, sheet or popup | `surface` |
| Enquiry entry | Event | How a sent enquiry began: cta or inline_discovery | `entry` |
| Optional detail | Event | What was added after sending: start_window or brief_link | `detail_type` |
| Enquiry intent | Event | review, capacity, quote or unsure | `intent` |
| Fields with errors | Event | Fields to fix when send was pressed, comma-separated | `field_names` |
| Send error reason | Event | Why a send failed: verification, server or network | `reason` |
| Sent from page | Event | The page an enquiry or application was sent from | `origin_route` |

The **Event parameter** must be typed exactly as shown, lower case with underscores. GA4 may say it has
not seen the parameter yet; that is expected before F.17, and it can still be saved.

### 2 · Tag Manager: the variables

The tags read each value from the website's data layer through a Data Layer Variable.

1. Open tagmanager.google.com, then the container `GTM-KMJSP983`.
2. First find the two variables that already exist. Click **Tags**, open the **GA4 Event** tag whose
   **Event Name** is `form_submission`, and note the variables in its **Event Parameters**: one for
   `origin_route` and one for `placement`. Reuse those two below rather than making copies. Close the tag
   without saving.
3. Click **Variables** in the left menu. Under **User-Defined Variables**, click **New**.
4. Click **Variable Configuration** and choose **Data Layer Variable**.
5. **Data Layer Variable Name:** the name from the table below, exactly. **Data Layer Version:**
   Version 2. Leave **Set Default Value** unticked.
6. Name the variable (top left) as in the table, and click **Save**.
7. Repeat for each row.

| Variable name | Data Layer Variable Name |
| --- | --- |
| DLV - cta_id | `cta_id` |
| DLV - destination | `destination` |
| DLV - form_type | `form_type` |
| DLV - trigger | `trigger` |
| DLV - intent | `intent` |
| DLV - field_names | `field_names` |
| DLV - reason | `reason` |
| DLV - surface | `surface` |
| DLV - entry | `entry` |
| DLV - detail_type | `detail_type` |

Leaving the default value empty matters: an event that does not carry a value then sends nothing for it,
rather than a placeholder that would show up in reports.

### 3 · Tag Manager: one tag for the eight new events

**The trigger**

1. Click **Triggers**, then **New**.
2. Click **Trigger Configuration** and choose **Custom Event**.
3. **Event name:** `^(cta_click|form_view|form_start|form_validation_error|form_send_error|application_submitted|optional_detail_saved|newsletter_signup)$`
4. Tick **Use regex matching**.
5. **This trigger fires on:** All Custom Events.
6. Name it `CE - Form events` and click **Save**.

**The tag**

1. Click **Tags**, then **New**.
2. Click **Tag Configuration** and choose **Google Analytics**, then **Google Analytics: GA4 Event**.
3. **Measurement ID:** `G-LVLFBKRT38`.
4. **Event Name:** `{{Event}}` (type it, or pick the built-in variable **Event** with the brick icon).
   This sends each event under its own name.
5. Open **Event Parameters** and click **Add parameter** once per row below. Pick the value with the brick
   icon next to the box.

| Event Parameter | Value |
| --- | --- |
| `cta_id` | `{{DLV - cta_id}}` |
| `placement` | the existing placement variable from section 2, step 2 |
| `destination` | `{{DLV - destination}}` |
| `form_type` | `{{DLV - form_type}}` |
| `trigger` | `{{DLV - trigger}}` |
| `intent` | `{{DLV - intent}}` |
| `field_names` | `{{DLV - field_names}}` |
| `reason` | `{{DLV - reason}}` |
| `surface` | `{{DLV - surface}}` |
| `detail_type` | `{{DLV - detail_type}}` |
| `origin_route` | the existing origin_route variable from section 2, step 2 |

6. Click **Triggering** and choose `CE - Form events`.
7. Name the tag `GA4 - Form events` and click **Save**.

Each event only uses some of these parameters. Tag Manager remembers a value until the page reloads, so
the website clears every parameter an event does not use as it sends that event (`track()` in
`src/lib/analytics.ts`). The rest are therefore empty for that event and are not sent.
`newsletter_signup`, the footer newsletter's sign-up, uses none of them.

### 4 · Tag Manager: the lead's new name, and three more parameters on the lead tag

The website now names a lead `enquiry_accepted` (Jatin's enquiry spec, 19 Dec 2026): the server has
accepted a new enquiry, counted once per enquiry. Until the new website reaches production, production
still sends `generate_lead`, so the lead trigger hears both names.

1. Click **Triggers** and open the Custom Event trigger whose **Event name** is `generate_lead`. Change
   the **Event name** to `^(generate_lead|enquiry_accepted)$`, tick **Use regex matching**, rename it
   `CE - Lead` and click **Save**. Both the GA4 lead tag and the Google Ads conversion use this trigger,
   so both now count either name. A lead is never counted twice: a page sends one name or the other.
2. Click **Tags** and open the **GA4 Event** tag whose **Event Name** is `form_submission`. Its trigger is
   `CE - Lead`.
3. Leave the **Event Name** as `form_submission`. Reports stay comparable with past months (Devagya,
   3 Dec 2026).
4. Under **Event Parameters**, keep the two rows already there (`origin_route` and `placement`) and click
   **Add parameter** four times:

| Event Parameter | Value |
| --- | --- |
| `cta_id` | `{{DLV - cta_id}}` |
| `intent` | `{{DLV - intent}}` |
| `surface` | `{{DLV - surface}}` |
| `entry` | `{{DLV - entry}}` |

5. Click **Save**.

The Google Ads conversion tag, which fires on the same `CE - Lead` trigger, stays as it is.

### 5 · Tag Manager: remove Hotjar and Factors.ai, fire the Google tag once per page, and remove the old site's leftovers

Jatin decided on 17 Nov 2026 to remove Hotjar and Factors.ai and keep Microsoft Clarity
(docs/decisions/2026-11-17-tracking-loads-after-the-page.md). Both were still in the published container
(version 18) on 24 Dec 2026. Clarity is loaded by the website's own code, not by Tag Manager, so there is
nothing to do for it here. The Google tag stays, but fires on many more triggers than it needs, several of
them left from the old website.

**5a · Note GA4's page views now.** In GA4, **Admin**, then **Data display**, then **DebugView**, keep the
page open. In Tag Manager, click **Preview** (top right), enter `https://www.tcules.com/`, and click
**Connect**. On the site that opens, load one page and scroll a little. Back in GA4 DebugView, count the
`page_view` events for that one load. Write the number down, then close the preview.

**5b · Remove two tags and trim one.**

1. **Delete Hotjar:** click **Tags** and open the tag of type Hotjar Tracking Code, site ID 1250205. Click
   the three dots (top right), then **Delete**.
2. **Delete Factors.ai:** do the same for the Custom HTML tag whose code contains `faitracker`.
3. **Trim the Google tag:** open the Google tag with Tag ID `G-LVLFBKRT38` and click **Triggering**. Keep
   only **Initialization - All Pages**. Remove each of these with the **minus** button on its right, then
   click **Save**:
   - Consent Initialization - All Pages
   - All Pages (Page View)
   - the Page View trigger whose condition is Page Path contains `/blogs-new`
   - the Form Submission trigger whose condition is Form ID contains `form_general`
   - the Custom Event trigger `ajaxComplete`

**5c · Delete the old site's leftovers.** None of them can fire on the current website.

1. **Tags:** open the Custom HTML tag whose code starts `<script id="gtm-jq-ajax-listen"` (it listens for
   jQuery requests, and the current site has no jQuery). Click the three dots (top right), then
   **Delete**.
2. **Triggers:** delete, the same way, the Custom Event trigger `ajaxComplete`, the Form Submission trigger
   for `form_general`, and the Page View trigger for `/blogs-new`. Tag Manager warns if a trigger is still
   used by a tag; if it does, go back to 5b.
3. **Variables:** delete the Data Layer Variable named for `attributes.response.msg`, which only the
   `ajaxComplete` trigger read.

Do **not** touch the lead trigger (`CE - Lead`, from section 4), the Custom HTML tag that listens for
`tcules:client-contact-success` (that is section 8, much later), the Conversion Linker, or the Google tag
`AW-11278509028`.

**5d · Check page views again.** Repeat 5a with the workspace changes (Preview uses them before they are
published). One page load should now show exactly one `page_view`. In the Tag Assistant tab, check that
Hotjar and Factors.ai are not listed under **Tags Fired** or **Tags Not Fired**.

- **No `page_view`:** add **Initialization - All Pages** back to the Google tag, then preview again.
- **More than one:** remove every other trigger from the Google tag, then preview again. If only that
  trigger is left and the count is no higher than in 5a, carry on. If it is higher, find the other tag that
  sends `page_view` in Tag Assistant and undo your change to it.
- **Hotjar or Factors.ai still listed:** delete it as in 5b, then start a new preview.

**5e · Check what will be published.** On the workspace's **Overview** page, read the **Workspace
Changes** list. It should hold only the changes from sections 2 to 5, because publishing sends every change
in the workspace live. Remove anything else first:

- **A change you made by mistake:** open its three-dot menu and choose **Abandon changes**.
- **Someone else's change** (**Activity History** shows who), such as Audit Tool tracking: take a screenshot,
  ask them to redo it in their own workspace, then abandon it here.

**5f · Publish.** Click **Submit** (top right). **Version Name:** `Forms: F.17 preparation (group A)`.
**Version Description:** `Custom dimensions' tags for the form events; cta_id and intent on the lead tag;
Hotjar and Factors.ai removed; Google tag fires once per page; old-site leftovers removed.` Click **Publish**.

Before F.17 the new tag and parameters stay silent, because the live site does not send those events yet.
Leads keep counting exactly as before.

---

## Group B · on the day F.17 goes live

Do these the same day the form system reaches production (the new-cms release of F.17), not before.

### 6 · GA4: switch off the built-in form tracking

GA4 has its own automatic form events, and they count a send even when the form refused it for missing
fields. From F.17 the site's own events replace them, the footer newsletter's included
(`newsletter_signup`).

1. **First check it is safe.** In GA4: **Admin**, then **Data display**, then **Key events**. If
   `form_submit` is not listed there, carry on. If it is, it stops counting once this section is done, so
   move its job to `form_submission`, our own lead event: mark `form_submission` as a key event if it is
   not one, and unmark `form_submit`. Then in Google Ads, open **Goals**, **Conversions**, **Summary**. If
   a conversion there comes from GA4's `form_submit`, set it to **Secondary**, and keep the website
   conversion with label `Y7YOCKfittwYEOTHgYIq` as **Primary**. Then carry on.
2. **Admin**, then **Data collection and modification**, then **Data streams**. Click the web stream with
   `G-LVLFBKRT38`.
3. Under **Enhanced measurement**, click the **gear** icon.
4. Switch off **Form interactions**. Leave every other switch as it is.
5. Click **Save**.

### 7 · Check that one real enquiry counts once

**Before you start:** this sends a real enquiry. The sales team gets its email, HubSpot gets a contact, and
Google Ads counts one conversion. Tell the team first, write "Test, please ignore" in the message, and
afterwards delete the contact in HubSpot and the entry in the CMS. Note the time of the test so the Ads
conversion can be discounted.

1. In GA4, open **Admin**, then **Data display**, then **DebugView**, and keep it open.
2. In Tag Manager, click **Preview**, enter `https://www.tcules.com/services/product-design`, and click
   **Connect**.
3. On the site that opens, press the first enquiry button near the top of the page (it scrolls down to
   the form at the end of the page), fill in the form, and send it. Wait for "We've received your
   review request."
4. In the Tag Assistant tab, the event list on the left should read, in order: `cta_click`, `form_view`,
   `form_start`, `enquiry_accepted` (among Tag Manager's own events). Click `enquiry_accepted` and check
   **Tags Fired**:
   - the GA4 Event tag sending `form_submission`, **once**;
   - the Google Ads Conversion Tracking tag, **once**;
   - `enquiry_accepted` appears **once** in the list, and `generate_lead` not at all.
5. Click `cta_click`, `form_view` and `form_start` in turn: each should show `GA4 - Form events` under
   **Tags Fired**.
6. In GA4 DebugView, click the `form_submission` event and check its parameters: `origin_route`
   `/services/product-design`, `placement` `enquiry`, and `cta_id` `/services/product-design_hero` (the
   top button; another button gives another ending).
7. If everything matches, go on to section 8. If not, use this table:

| What you see | What to do |
| --- | --- |
| No events at all | Turn off any ad blocker, reload, scroll once, wait five seconds, try again. |
| `generate_lead` and no `enquiry_accepted` | The old forms are still live and leads still count. Change nothing; repeat once the release is up. |
| Both `generate_lead` and `enquiry_accepted` | Leads count twice. Do section 8 now, then repeat this test. |
| A form event appears, but no tag fires | Match the `CE - Form events` trigger to section 3, and check that `GA4 - Form events` uses it. |
| `enquiry_accepted` appears, but a tag does not fire | Match the `CE - Lead` trigger to section 4, and check that both lead tags use it. |
| An event appears once, but its tag fires twice | Remove any extra trigger from that tag. |
| An event appears twice | Expected if you pressed twice. If not, a website problem. |
| A value is empty or wrong | Click the event in Tag Assistant and open **Data Layer**. Right there: correct the variable (section 2) or parameter (sections 3 and 4). Wrong there too: a website problem. |
| Tag Assistant is right, DebugView is empty | Wait a few minutes and refresh. |
| One event is missing, or the form will not send | A website problem. |

**After a Tag Manager fix,** preview it, repeat the test and publish it as `Forms: fix`.

**A website problem** cannot be fixed in Tag Manager. Send Devagya the event name, what was wrong and a
screenshot of Tag Assistant. Devagya gives those to Claude Code in this repo and asks it to find and fix the
cause. If the form will not send or `enquiry_accepted` is missing, enquiries or leads are being lost: if it
cannot be fixed the same day, undo the forms release on `new-cms` with a PR. Repeat this section once the fix
is live.

---

## Group C · after section 7 passes

### 8 · Tag Manager: delete the old lead listener

Until F.17 this tag is what counts the live site's leads, so it must not be deleted earlier. From F.17
the website no longer sends the event it listens for, so it does nothing.

1. Click **Tags** and find the **Custom HTML** tag whose code contains `tcules:client-contact-success`
   and `__tcLeadListener`. It fires on All Pages.
2. Open it, click the three dots (top right), then **Delete**.
3. Keep the lead trigger `CE - Lead`: the GA4 lead tag and the Google Ads conversion both use it.
4. Click **Submit**. **Version Name:** `Forms: remove the old lead listener (group C)`. Click **Publish**.

Then send a second test enquiry only if Devagya asks for one; section 7 has already shown the lead counts
without this tag's help.

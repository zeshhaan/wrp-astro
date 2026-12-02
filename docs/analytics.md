# WRP measurement

The goal is to learn which sources and pages produce enquiries, then compare
those enquiries with actual bookings. A click is not a conversation; an enquiry
is not a booking. GA4 cannot identify someone who reads Google reviews and walks
into the studio without leaving a linked enquiry or booking record.

## Events owned by this site

| Event | Trigger | method | form_id |
| --- | --- | --- | --- |
| phone_click | Dial link activated | phone | unset |
| whatsapp_click | WhatsApp link activated after any form validation | whatsapp | unset |
| email_click | WRP email link activated | email | unset |
| maps_click | WRP Google Maps listing link activated | maps | unset |
| instagram_click | WRP Instagram profile link activated | instagram | unset |
| ask_wrp_open | Ask WRP launcher opens the chat panel | chat_button | unset |
| generate_lead | Saved enquiry from the Ask WRP review form | contact_form | ask_wrp |
| generate_lead | Saved Studio hero action response | contact_form | hero |
| generate_lead | Successful existing homepage contact API response | contact_form | homepage |
| generate_lead | Successful existing or Studio contact-page API response | contact_form | contact_page |
| generate_lead | Saved Studio configurator action response | contact_form | configurator |
| generate_lead | Customer-confirmed WebMCP enquiry saved by the quote action | contact_form | webmcp |
| generate_lead | WRP Tally form submission from tally.so | tally_popup | tally_popup |

Only event, method and the allowlisted form_id are pushed. Native `wrp:lead`
events must specify one of `hero`, `homepage`, `contact_page`, `configurator` `webmcp` or `ask_wrp`
in `detail.form`; unknown values are ignored. Tally always uses the literal
`tally_popup` after verifying the message origin and configured form ID. Do not
send names, phone numbers, email, messages, Tally answers or prefilled WhatsApp
text to GA4. Contact clicks set form_id to null, clearing GTM's retained value
from any preceding lead. These changes preserve existing event names and methods.

The one-page configurator and the Studio homepage form send to the same
`quote` Astro Action as the hero form, and generate a lead event only when the
action answers `saved: true`. Worker Previews and Design Lab pages answer
`saved: false` (the form shows its preview note), so they never count. Rejected
requests, missing results, honeypot responses and WhatsApp handoffs never
generate the event either. The `homepage` value identifies both the existing
homepage forms and the Studio homepage form.

A popup appearing or opening the contact options is not a lead. Tally's browser
event confirms a Tally submission, not successful delivery of its webhook/email.
D1 is the operational lead record; browser analytics can miss submissions due to
blockers or departure. Native forms reject repeated submits while a request is
pending. The shared analytics listener is installed once across client-side
navigation. No additional form-submit or server-side GA4 event is added: do not
map GA4's automatic `form_submit` to `generate_lead`, as that can double-count and
include rejected forms. Browser events are not an exactly-once lead ledger;
repeated Tally messages or subsequent accepted submissions may count separately.

## Reporting configuration verified December 2, 2026

WRP has one web stream, ID `15730942506`, measurement ID `G-DJ561RSC78`.
It uses UAE time and AED. GTM container `GTM-WCQ2VMWM` version 4 runs the
Google tag on initialization. One GA4 event tag forwards the seven event names
in the table with event name, method and form ID. The event-scoped dimensions
**Enquiry method** and **WRP form** are registered. The site's hostname allowlist
keeps local and Workers preview tests out of the property.

Automatic measurement includes page views, scrolling, outbound clicks, site
search, video engagement, downloads and form interactions. Use the named
contact events for counts. Adding the automatic outbound `click` would count
some interactions twice. The web stream redacts email and the `text` URL
parameter, including on `link_url`, so WhatsApp prefill values are redacted.
Chat open contains no customer-entered fields. A keyboard search, a launcher
appearing on scroll and moving between chat views do not increment it.

### Monthly owner report

The existing **WRP owner monthly performance** PDF is scheduled monthly for
two recipients through October 4, 2027. Use these breakdowns when preparing
the owner's commentary or exploring a change in results. With an authenticated
read-only `gog` account, run `node scripts/ga4-monthly-report.mjs YYYY-MM` to
generate the monthly Markdown tables. Set `GOG_ACCOUNT` if several Google
accounts are configured.

| Question | GA4 dimensions / metrics |
| --- | --- |
| Which sources brought leads? | Traffic acquisition, Session default channel group or Session source / medium, Sessions, Key events filtered to generate_lead |
| Which service pages led to enquiries? | Event name = generate_lead, Page path for the action, Landing page for the session entry, WRP form, Event count |
| Which contact channels did visitors choose? | Filter Events to phone_click, whatsapp_click, email_click, maps_click and instagram_click. Report each event count and total users separately. |
| Does Ask WRP assist enquiries? | Explore a same-session sequence from ask_wrp_open to generate_lead with WRP form = ask_wrp. Use page paths starting /ar/ for Arabic pages and other site paths for English. Begin the comparison when the site feature goes live. |
| Which enquiries became bookings? | Use the confirmed outcomes in the studio's lead records. |

Event and user data retention are both fourteen months. Event retention was
increased from two months on December 2, 2026.

The **Internal Traffic** filter is in **Testing** and matches
`traffic_type=internal`. On December 2, 2026, an exact IPv4 rule was added
for the website operator's connection. The studio Wi-Fi address is still
unconfirmed. The filter continues to include matching events in reports
while tagging them for comparison. From September 1 through December 1,
all 6,000 events on the WRP stream had `(not set)` for **Test data filter name**.

A production page view from the matching connection on December 2 used
`/privacy/?wrp_ga_check=20261202-1704`. The GA4 endpoint accepted it.
To verify classification after processing, look up its **Page path + query string** and **Test data filter name**. The expected label is **Internal Traffic**. A visit from a different network serves as a control. Keep the
filter in Testing during verification.

The WRP Clarity project has an IPv4 exclusion for the operator's connection.
Direct visits and reloads do not create Google Search Console or Bing search
clicks. A click from a search result can count. Neither webmaster tool
documents a visitor-IP filter for its search performance report.

Search Console and Google Business Profile are linked. Google Ads
and BigQuery are unlinked. Reporting identity is Blended, the primary channel
group is Google's Default Channel Group. Attribution is data-driven across paid
and organic channels, with 30 days for acquisition and 90 days for other key
events. Google signals collection is off,
and Analytics showed inactive behavioral and advertising consent signals.
Only `generate_lead` recorded key events in the November baseline. The
configured `qualify_lead`, `close_convert_lead` and `purchase` key events
showed no stream data in the preceding 28 days.

Use one page-view implementation across navigation. Keep the existing Clarity
loader in the site. After a production rollout, verify that real launcher
opens appear in Events and that confirmed Ask WRP leads have the expected
form breakdown. Event parameters apply from collection onward.

## Google Business Profile and bookings

Use this URL for the profile's website link:

https://wrpdetailing.ae/?utm_source=google&utm_medium=organic&utm_campaign=google_business_profile&utm_content=website

If adding a separate appointment link to the contact page, use the same source,
medium and campaign with utm_content=appointment. Do not add UTMs to internal
website links. GA4 already understands campaign parameters; no custom attribution
cookie or source guessing is needed for GA4 source-to-enquiry reports. Do not
push the preserved operational fields back into GA4 as campaign parameters;
that can replace Analytics' own source classification.

WRP's linked Google Business Profile supplies aggregate profile metrics. A call count is a call-button
click, and a directions request is not proof of a visit. Bookings in GBP require
a supported booking provider; adding GA4 does not create a booking integration.

Start with acquisition by campaign, landing page and generate_lead, with phone
and WhatsApp clicks as separate intent measures. Each lead notification now
contains signed `Booked` and `Lost` links. Opening one only shows a confirmation
page; the confirming POST records the first outcome and timestamp in D1. Repeat
clicks and the opposite action cannot overwrite it.

The site preserves a versioned attribution record for 90 days in first-party
browser storage and attaches it to both website contact submissions and Tally
quote requests. It contains:

- first touch: the first landing source, medium, campaign, page and external
  referring hostname;
- latest source: the most recent campaign or external referral before the lead;
- no names, contact details, full referring URLs or advertising click IDs.

Direct returns do not erase a known latest source. Values are parsed, bounded and
normalized again at the API boundary before D1 storage. This record belongs to
the operational lead and can later be copied or linked to a booking. It must not
be treated as proof that a review, direction request or untracked conversation
caused the sale.

Apply `migrations/0004_add_lead_attribution.sql` before deploying the matching
application code. The Tally form must contain its conventional `originPage`
hidden field and a custom field named `attribution`. Tally fills `originPage`
from the host page automatically; the widget passes only the versioned
attribution record through `Tally.openPopup()`. The form ID is read from the
shared `TALLY_FORM_ID` configuration, which can be overridden with
`PUBLIC_TALLY_FORM_ID` for preview builds.

Apply `migrations/0005_add_lead_outcomes.sql` and configure the Worker secret
`LEAD_OUTCOME_SIGNING_SECRET` before deploying outcome links. Tokens contain
only the lead table, numeric id, outcome and a 90-day expiry; they contain no
customer fields. The action route is standalone, sends nothing to GA4, is not
an admin dashboard, and returns `no-store`/`noindex` headers.

Run the aggregate-only operational report without exporting customer data:

```bash
CLOUDFLARE_ACCOUNT_ID=<account-id> npx wrangler d1 execute wrp-contact-forms \
  --remote --file=reports/queries/booked-leads-by-attribution.sql
```

The result groups booked leads separately by first-touch and latest-touch
source/medium. `unknown` means that lead had no accepted attribution record.

Clarity can be connected to GA4 for recordings and behavioral investigation.
Do not use Clarity identifiers to join anonymous sessions to lead PII; D1 is the
durable lead record and GA4/Clarity remain aggregate analytics tools.

Astro 6.4.8 supports the lifecycle and inline-script behavior used here. Astro 7
is available, but its Vite 8/compiler and official-integration changes make it a
separate framework upgrade rather than a dependency of attribution preservation.

## References

- [GA4 data redaction and supported URL fields](https://support.google.com/analytics/answer/13544947)
- [GA4 retention and aggregate reports](https://support.google.com/analytics/answer/7667196)
- [Campaign URL parameters](https://support.google.com/analytics/answer/10917952)
- [Business Profile in GA4](https://support.google.com/analytics/answer/16930347)
- [Business Profile performance metric definitions](https://support.google.com/business/answer/9918094)
- [Single-page application measurement](https://developers.google.com/analytics/devguides/collection/ga4/single-page-applications)
- [Tally event contract](https://developers.tally.so/widgets/events)
- [Tally popup API](https://developers.tally.so/widgets/popups)
- [GA4 traffic-source scopes](https://support.google.com/analytics/answer/11080067)
- [GTM data-layer persistence](https://developers.google.com/tag-platform/tag-manager/datalayer)
- [Clarity client API](https://learn.microsoft.com/en-us/clarity/setup-and-installation/clarity-api)
- [Astro client-router script behavior](https://docs.astro.build/en/guides/view-transitions/#script-behavior-with-view-transitions)
- [Astro 7 upgrade guide](https://docs.astro.build/en/guides/upgrade-to/v7/)

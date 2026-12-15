# Bug report

## Bug ID

BUG_007

## Title

Invoice: the More button is 42 px wide, below the 44 px minimum for tap targets

## Linked Test Case

TC_102

## Steps to Reproduce

1. Log in as the test landlord at a width of 375 px, with a tenant who has an invoice
2. Open the invoice
3. Measure the More button ("⋯", next to PDF and Image)

## Expected Result

Every button is at least 44 x 44 px.

Source: qa/context.md, limits: tap target 44 px on the web

## Actual Result

The More button is 42 x 44 px in Chromium and 42.5 x 44 px in Firefox.

## Severity

Low

## Priority

Low

## Status

New

## Environment / Build / Device

- Environment: QA email (local app + QA Supabase), http://localhost:5199
- Build: -
- Device or browser: Chromium and Firefox, as bundled with Playwright 1.65.1
- OS: Windows 11 Home
- Screen: 375 x 812, default font size

## Evidence

- Screenshot: invoice-more-button-375.png (the invoice at 375 px; More is the grey button next to Image)
- Video: Not available: the screenshot and the steps show it
- Step trace: Not available: a trace holds the sign-in of the test account
- Logs: Not available: the app writes nothing about it
- API details: Not applicable: a size, no network involved

## Reported by / Date

Shreeya, 2026-12-10

## Assigned to

TO CONFIRM: which developer?

## Remarks

- Impact: the button is a little harder to hit, most of all for older landlords. It works when it is tapped.
- Reproduced: 6 of 6 attempts (Chromium 3, Firefox 3)
- Compared with: PDF is 55 x 44 px and Image 70 x 44 px on the same page
- The app's design (docs/design.md) asks for tap targets "at least 44px tall", which this button is; the width is the limit in qa/context.md
- Regression: Not known: first time the size was measured on this page
- Code version: repo commit ea078a5 (2026-12-04)
- Suspected, not confirmed: .small-btn in src/ui/theme.css line 66 sets a minimum height of 44 px but no minimum width, so a button with one short sign is narrower.
- Triage: 20261210-1755 F06

---

## Filing checks

- Filing: Filed
- File in: the Excel bug report (qa/defects/Bug Report.xlsx), kept there by Shreeya, 2026-12-11
- Triage: product bug, confirmed by Shreeya (2026-12-11)
- Severity reason: the button is 2 px too narrow and works as normal
- Severity confirmed by: Shreeya, 2026-12-11
- Priority confirmed by: Shreeya, 2026-12-11
- Duplicate check: None found
- Duplicate search: Linear (private), incl. archived: "tenant", "rent", "invoice"; local qa/defects (every report); 2026-12-10
- Evidence masked: Yes, the screenshot shows made-up test data only, looked at
- Tracker link: qa/defects/Bug Report.xlsx, row 12

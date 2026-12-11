# Bug report

## Bug ID

BUG_002

## Title

Accessibility: grey secondary text is below the 4.5:1 contrast minimum on 8 pages

## Linked Test Case

TC_016, TC_034, TC_054, TC_066, TC_086, TC_102, TC_118

## Steps to Reproduce

1. Open the app at width 375 as a logged-in landlord
2. Open /buildings/new (Add building)
3. Look at the subtitle "Step 1 of 2" and the unselected option "Whole building"
4. Measure their contrast (for example with the axe browser extension, or the colours below)

## Expected Result

Normal-size text has a contrast ratio of at least 4.5:1 with its background.

Source: WCAG 2 AA (4.5:1 for normal text), confirmed by Shreeya on 2026-12-01 as the project's accessibility standard; accessibility is in scope (qa/context.md, Test types)

## Actual Result

Text colour #64748b (--ink-2) is 4.39:1 on the page background #f4f6fa, and 3.94:1 on the unselected option background #e6eaf2, at 15 px normal weight. Flagged as "color-contrast (serious)":

- Log in and Sign up: "Already have an account? / Don't have an account?" line (.auth-switch)
- Home: #home-subtitle
- Add building: #add-building-subtitle, #add-building-rent-type-whole (unselected option)
- Add tenant: #add-tenant-subtitle, #add-tenant-rent-timing-before (unselected option)
- Invoice: #invoice-subtitle
- Record payment: #record-payment-who-paid-subtitle, #record-payment-subtitle
- Account: #account-subtitle

## Severity

Medium

## Priority

Medium

## Status

New

## Environment / Build / Device

- Environment: QA email (local app + QA Supabase), http://localhost:5199
- Build: -
- Device or browser: Chromium and Firefox desktop, and phone (375 px), as bundled with Playwright 1.64.1
- OS: Windows 11 Home
- Screen: desktop and 375 px phone, default font size

## Evidence

- Screenshot: add-building-375.png (Add building at 375 px: "Step 1 of 2" and "Whole building" are the flagged text)
- Video: Not available: kept in e2e/test-results, not attached until a person has watched it
- Step trace: Not available: kept in e2e/test-results, not attached until a person has looked at it
- Logs: run-results-masked.txt (accessibility results of the page checks, 2026-12-01 15:43)
- API details: Not applicable: a colour problem, no network involved

## Reported by / Date

Shreeya, 2026-12-01

## Assigned to

TO CONFIRM: which developer?

## Remarks

- Impact: people with low vision, or anyone outdoors on a phone, may find page subtitles and unselected options hard to read. All tasks can still be done.
- Reproduced: 2 of 2 attempts on each of 19 page and browser combinations
- Verified: 2026-12-10, worked out from the colours without the accessibility tool: 4.40:1 on Sign up, Log in and Account
- Seen again: 2026-12-10 on Add building, Add tenant, Invoice and Record payment, 2 of 2 attempts in each of Chromium, Firefox and phone size; Invoice is new in this report
- Regression: Not known: first time contrast was checked
- Code version: repo commit a89a4e0 with local changes (2026-12-01)
- Suspected, not confirmed: one colour token, --ink-2 (#64748b) in src/ui/theme.css:7, is used for all of these; a darker value would fix every page at once.
- Triage: 20261208-1701 F03, 20261210-1755 F06

---

## Filing checks

- Filing: Filed
- File in: Linear (private)
- Triage: product bug, confirmed by Shreeya (triage 20261201-1026 F01, 2026-12-01)
- Severity reason: text on 8 pages is hard to read for some users, a reasonable workaround (zoom, brightness) exists, and every task still works
- Severity confirmed by: Shreeya, 2026-12-01
- Priority confirmed by: Shreeya (QA and sign-off owner), 2026-12-01
- Duplicate check: None found
- Duplicate search: Linear (private), all teams incl. archived: "rent manage", "log out", "sign in", "contrast", "tap target"; local qa/defects; 2026-12-01
- Evidence masked: Yes, run-results-masked.txt through defect.mjs mask (nothing found to mask); add-building-375.png looked at, no personal data
- Tracker link: qa/defects/Bug Report.xlsx, row 7

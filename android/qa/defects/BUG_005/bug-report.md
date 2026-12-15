# Bug report

## Bug ID

BUG_005

## Title

Accessibility: Sign out has no label for screen readers and is only 32 x 32 dp

## Linked Test Case

TC_011

## Steps to Reproduce

1. Open the app signed out
2. Sign in as the test account (tenant role): tenant@rentdesk.test
3. On Invoices, look at the Sign out icon at the top right with TalkBack, or run the screen check

## Expected Result

Sign out has a label for screen readers.

Sign out is at least 48 x 48 dp.

Source: S1 docs/prd.md §1.4 (R_006); TC_011

## Actual Result

Sign out has no label, so a screen reader cannot say what it is.

Sign out is 32 x 32 dp.

## Severity

Medium

## Priority

Medium

## Status

New

## Environment / Build / Device

- Environment: Test, Android emulator on the QA computer
- Build: app/rentdesk.apk, version 1.0.0
- Device or browser: Android emulator RentDesk Pixel 6 Pro
- OS: Android 16 (API 36)
- Screen: 411 x 891 dp upright and landscape, 100% and 130% text; 360 x 640 dp

## Evidence

- Screenshot: invoices-sign-out.png (Sign out at the top right of Invoices)
- Video: Not available: the test run keeps no video
- Step trace: screen-check-invoices-upright.json (the size and the missing label)
- Logs: Not applicable: no error in the device log
- API details: Not applicable: no network call involved

## Reported by / Date

Shreeya, 2026-12-09

## Assigned to

TO CONFIRM: which developer?

## Remarks

- Impact: a tenant who uses a screen reader does not hear what the icon does, and a small icon is hard to hit. Workaround: none in the app
- Reproduced: every screen check of Invoices, Invoice 101, Profile and Help on 2026-12-15 (20 of 20 checks)
- Regression: No: seen since the first build tested (2026-11-27)
- Related to BUG_003 (the same icon sits under the status bar)

---

## Filing checks

- Filing: Filed
- File in: the Excel bug report only (qa/defects/Bug Report.xlsx), as Shreeya chose on 2026-12-09
- Triage: product bug, confirmed by Shreeya (2026-12-09)
- Severity reason: a control cannot be understood with a screen reader and is under the agreed size; other tenants can still use it
- Severity confirmed by: Shreeya, 2026-12-09
- Priority confirmed by: Shreeya, 2026-12-09
- Duplicate check: None found
- Duplicate search: every report in qa/defects and qa/defects/Bug Report.xlsx; no tracker in use, 2026-12-09
- Evidence masked: Yes, every screenshot looked at: the test account's email only, no password
- Tracker link: qa/defects/Bug Report.xlsx, row 10

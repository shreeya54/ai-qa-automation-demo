# Bug report

## Bug ID

BUG_003

## Title

Sign out: tapping the middle of the icon does nothing, because it sits under the status bar

## Linked Test Case

TC_008

## Steps to Reproduce

1. Open the app signed out
2. Sign in as the test account (tenant role): tenant@rentdesk.test
3. On Invoices, hold the phone upright
4. Tap the middle of the Sign out icon at the top right

## Expected Result

Sign in is shown, and Invoices is no longer shown.

Source: S1 docs/prd.md §1.4 (R_005); TC_008

## Actual Result

Invoices stays on the screen.

The screen check measured that 54% of the icon lies under the status bar of the phone, which takes the tap.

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
- Screen: 411 x 891 dp, upright, 100% text

## Evidence

- Screenshot: still-on-invoices-after-sign-out.png (Invoices after tapping Sign out)
- Video: Not available: the test run keeps no video
- Step trace: screen-check-invoices-upright.json (the place of the icon and the status bar)
- Logs: Not applicable: no error in the device log
- API details: Not applicable: no network call involved

## Reported by / Date

Shreeya, 2026-12-09

## Assigned to

TO CONFIRM: which developer?

## Remarks

- Impact: a tenant can miss Sign out and stay signed in. Workaround: tap the lower edge of the icon, or turn the phone to landscape
- Reproduced: 6 of 6 runs of TC_008 on 2026-12-15 (1 in the full run, 5 on its own)
- Regression: No: seen since the first build tested (2026-11-27)
- Sign out works in landscape, where the icon is not under the status bar: TC_014 passes in every run
- The same on Invoice 101, Profile and Help
- Corrected on 2026-12-15: the first report also said that the titles are covered or hidden. The screenshots show that every title can be read, so that part is removed
- Suspected, not confirmed: the screens are drawn up to the top edge without leaving room for the status bar
- Related to BUG_005 (the same icon has no label and is too small)

---

## Filing checks

- Filing: Filed
- File in: the Excel bug report only (qa/defects/Bug Report.xlsx), as Shreeya chose on 2026-12-09
- Triage: product bug, confirmed by Shreeya (2026-12-09)
- Severity reason: a main control does not work where people tap it; a workaround exists
- Severity confirmed by: Shreeya, 2026-12-09
- Priority confirmed by: Shreeya, 2026-12-09
- Duplicate check: None found
- Duplicate search: every report in qa/defects and qa/defects/Bug Report.xlsx; no tracker in use, 2026-12-09
- Evidence masked: Yes, every screenshot looked at: the test account's email only, no password
- Tracker link: qa/defects/Bug Report.xlsx, row 8

# Bug report

## Bug ID

BUG_008

## Title

Sign in: the password can be read on the screen while it is typed

## Linked Test Case

TC_013

## Steps to Reproduce

1. Open the app signed out
2. Enter tenant@rentdesk.test (test account, tenant role)
3. Enter the test account's password
4. Look at the Password field

## Expected Result

The password is not readable on the screen.

Source: S2 decision of the Product Owner (Shreeya), 2026-12-09 (R_004); TC_013

## Actual Result

The Password field shows the password as plain text.

## Severity

High

## Priority

High

## Status

New

## Environment / Build / Device

- Environment: Test, Android emulator on the QA computer
- Build: app/rentdesk.apk, version 1.0.0
- Device or browser: Android emulator RentDesk Pixel 6 Pro
- OS: Android 16 (API 36)
- Screen: 411 x 891 dp, upright, 100% text

## Evidence

- Screenshot: password-readable-covered.png (the typed password was readable in the covered place)
- Video: Not attached: it would show the password
- Step trace: Not attached: it would show the password
- Logs: Not applicable: no error in the device log
- API details: Not applicable: no network call involved

## Reported by / Date

Shreeya, 2026-12-09

## Assigned to

TO CONFIRM: which developer?

## Remarks

- Impact: anyone who sees the screen, or a recording of it, can read the password. Workaround: none in the app
- Reproduced: 6 of 6 runs of TC_013 on 2026-12-15 (1 in the full run, 5 on its own)
- Regression: No: seen since the first build tested (2026-11-27)
- Suspected, not confirmed: the field is made as a password field and then set to a single line, which removes the dots

---

## Filing checks

- Filing: Filed
- File in: the Excel bug report only (qa/defects/Bug Report.xlsx), as Shreeya chose on 2026-12-09
- Triage: product bug, confirmed by Shreeya (2026-12-09)
- Severity reason: a password can be read by anyone who sees the screen; no leak outside the phone was seen
- Severity confirmed by: Shreeya, 2026-12-09
- Priority confirmed by: Shreeya, 2026-12-09
- Duplicate check: None found
- Duplicate search: every report in qa/defects and qa/defects/Bug Report.xlsx; no tracker in use, 2026-12-09
- Evidence masked: Yes, every screenshot looked at: the test account's email only, no password
- Tracker link: qa/defects/Bug Report.xlsx, row 13

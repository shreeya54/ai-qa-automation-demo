# Bug report

## Bug ID

BUG_001

## Title

Invoices: after paying, the message reads "Payment recieved" instead of "Payment received"

## Linked Test Case

TC_017

## Steps to Reproduce

1. Open the app signed out
2. Sign in as the test account (tenant role): tenant@rentdesk.test
3. On Invoices, tap January rent (€850.00, Unpaid)
4. Tap Pay now

## Expected Result

"Payment received" is shown.

The status is Paid, and Pay now is no longer shown.

Source: S1 docs/prd.md §2.2 (R_008); TC_017

## Actual Result

The message reads "Payment recieved".

The status is Paid and Pay now is gone, as expected.

## Severity

Low

## Priority

Low

## Status

New

## Environment / Build / Device

- Environment: Test, Android emulator on the QA computer
- Build: app/rentdesk.apk, version 1.0.0
- Device or browser: Android emulator RentDesk Pixel 6 Pro
- OS: Android 16 (API 36)
- Screen: 411 x 891 dp, upright, 100% text

## Evidence

- Screenshot: payment-recieved.png (Invoice 101 after Pay now)
- Video: Not available: the test run keeps no video
- Step trace: Not attached: the steps are in the test of the linked test case
- Logs: Not applicable: no error in the device log
- API details: Not applicable: no network call involved

## Reported by / Date

Shreeya, 2026-12-09

## Assigned to

TO CONFIRM: which developer?

## Remarks

- Impact: every tenant who pays sees a misspelled confirmation; the payment itself is shown as Paid. No workaround needed
- Reproduced: 6 of 6 runs of TC_017 on 2026-12-15 (1 in the full run, 5 on its own)
- Regression: No: seen since the first build tested (2026-11-27)
- The rest of paying works: TC_018 (the list shows Paid) passes in every run

---

## Filing checks

- Filing: Filed
- File in: the Excel bug report only (qa/defects/Bug Report.xlsx), as Shreeya chose on 2026-12-09
- Triage: product bug, confirmed by Shreeya (2026-12-09)
- Severity reason: a spelling mistake in a confirmation; the payment works and nothing is lost
- Severity confirmed by: Shreeya, 2026-12-09
- Priority confirmed by: Shreeya, 2026-12-09
- Duplicate check: None found
- Duplicate search: every report in qa/defects and qa/defects/Bug Report.xlsx; no tracker in use, 2026-12-09
- Evidence masked: Yes, every screenshot looked at: the test account's email only, no password
- Tracker link: qa/defects/Bug Report.xlsx, row 6

# Bug report

## Bug ID

BUG_009

## Title

Invoices: a paid invoice is Unpaid again after the app is closed and opened, and the saved phone number is gone

## Linked Test Case

TC_020, TC_028

## Steps to Reproduce

1. Open the app signed out
2. Sign in as the test account (tenant role): tenant@rentdesk.test
3. Tap January rent (€850.00, Unpaid), tap Pay now, and see the status Paid
4. Close the app
5. Open the app and sign in
6. Read January rent in Invoices

## Expected Result

January rent is shown as Paid.

A phone number saved in Profile is still there.

Source: S1 docs/prd.md §2.1, §2.2 and §3.2 (R_007, R_008, R_010); TC_020, TC_028

## Actual Result

January rent is shown as Unpaid, and can be paid again.

The phone number saved in Profile is empty.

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

- Screenshot: unpaid-again-after-reopening.png (Invoices after paying, closing and opening the app); phone-number-empty-after-reopening.png (Profile after the same)
- Video: Not available: the test run keeps no video
- Step trace: Not attached: the steps are in the test of the linked test case
- Logs: Not applicable: no error in the device log
- API details: Not applicable: no network call involved

## Reported by / Date

Shreeya, 2026-12-15

## Assigned to

TO CONFIRM: which developer?

## Remarks

- Impact: a tenant who paid sees the rent as unpaid the next time they open the app, and may pay twice. Workaround: none in the app
- Reproduced: 6 of 6 runs of TC_020 on 2026-12-15 (1 in the full run, 5 on its own); 6 of 6 runs of TC_028 on 2026-12-15 (1 in the full run, 5 on its own)
- Regression: Not known: not tested before this run
- While the app stays open, both are kept: TC_018 and TC_026 pass in every run
- Not known: this practice build has no server, so a build with a real payment has to be checked again
- Related to BUG_002 (the phone number is also lost when the phone is turned)
- Suspected, not confirmed: both are kept in memory only and are never stored

---

## Filing checks

- Filing: Draft
- File in: the Excel bug report only (qa/defects/Bug Report.xlsx), as Shreeya chose on 2026-12-09
- Triage: TO CONFIRM: is this a product bug?
- Severity reason: the status of a payment is wrong for every tenant who reopens the app, with no workaround; not Critical, because no real money is taken in this build
- Severity confirmed by: TO CONFIRM
- Priority confirmed by: TO CONFIRM
- Duplicate check: Related to BUG_002: the phone number is also lost when the phone is turned, at another step
- Duplicate search: every report in qa/defects and qa/defects/Bug Report.xlsx; no tracker in use, 2026-12-15
- Evidence masked: Yes, every screenshot looked at: the test account's email only, no password
- Tracker link: TO CONFIRM

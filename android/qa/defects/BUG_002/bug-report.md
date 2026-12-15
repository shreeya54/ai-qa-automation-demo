# Bug report

## Bug ID

BUG_002

## Title

Profile: turning the phone loses the saved phone number and opens Invoices

## Linked Test Case

TC_027

## Steps to Reproduce

1. Open the app signed out
2. Sign in as the test account (tenant role): tenant@rentdesk.test
3. Tap Profile
4. Enter the phone number in the test data of TC_027 and tap Save ("Saved" is shown)
5. Turn the phone to landscape, then upright again
6. Tap Profile

## Expected Result

The saved phone number is still shown.

Source: S1 docs/prd.md §3.2 (R_010); TC_027

## Actual Result

After turning the phone, the app shows Invoices instead of Profile.

After opening Profile again, the phone number is empty.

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
- Screen: 411 x 891 dp, upright and landscape, 100% text

## Evidence

- Screenshot: phone-number-empty-after-turning.png (Profile after turning the phone: the number is gone)
- Video: Not available: the test run keeps no video
- Step trace: Not attached: the steps are in the test of the linked test case
- Logs: Not applicable: no error in the device log
- API details: Not applicable: no network call involved

## Reported by / Date

Shreeya, 2026-12-09

## Assigned to

TO CONFIRM: which developer?

## Remarks

- Impact: a tenant who turns the phone lands on Invoices and has to enter the phone number again. Workaround: keep the phone upright
- Reproduced: 6 of 6 runs of TC_027 on 2026-12-15 (1 in the full run, 5 on its own)
- Regression: No: seen since the first build tested (2026-11-27)
- Invoice 101 and Help also go back to Invoices when the phone is turned
- Putting the app in the background or switching airplane mode on changes nothing on Profile
- Without turning the phone the number stays: TC_026 passes in every run
- Suspected, not confirmed: the screen is built again when the phone turns, and the number is kept only in that screen

---

## Filing checks

- Filing: Filed
- File in: the Excel bug report only (qa/defects/Bug Report.xlsx), as Shreeya chose on 2026-12-09
- Triage: product bug, confirmed by Shreeya (2026-12-09)
- Severity reason: a saved value is lost on a common action; a workaround exists and the number can be entered again
- Severity confirmed by: Shreeya, 2026-12-09
- Priority confirmed by: Shreeya, 2026-12-09
- Duplicate check: None found
- Duplicate search: every report in qa/defects and qa/defects/Bug Report.xlsx; no tracker in use, 2026-12-09
- Evidence masked: Yes, every screenshot looked at: the test account's email only, no password
- Tracker link: qa/defects/Bug Report.xlsx, row 7

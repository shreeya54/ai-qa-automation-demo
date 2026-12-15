# Bug report

## Bug ID

BUG_010

## Title

Help: the question field and Send question are less than 48 dp high

## Linked Test Case

TC_036

## Steps to Reproduce

1. Open the app signed out
2. Sign in as the test account (tenant role): tenant@rentdesk.test
3. Tap Help
4. Measure the question field and Send question with the screen check

## Expected Result

The question field, Send question and Back to invoices are each at least 48 x 48 dp.

Source: S3 qa/context.md (R_016); TC_036

## Actual Result

The question field is 333 x 45 dp.

Send question is 333 x 40 dp.

Back to invoices is big enough.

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
- Screen: 411 x 891 dp, upright, 100% text; also landscape and 360 x 640 dp

## Evidence

- Screenshot: help-small-controls.png (Help)
- Video: Not available: the test run keeps no video
- Step trace: screen-check-help-upright.json (the measured sizes)
- Logs: Not applicable: no error in the device log
- API details: Not applicable: no network call involved

## Reported by / Date

Shreeya, 2026-12-15

## Assigned to

TO CONFIRM: which developer?

## Remarks

- Impact: the field and the button are a little harder to hit for people with limited dexterity. No workaround needed
- Reproduced: 5 of 5 checks of Help on 2026-12-15
- Regression: Not known: not tested before this run
- The buttons of the other screens are 52 dp high and big enough

---

## Filing checks

- Filing: Draft
- File in: the Excel bug report only (qa/defects/Bug Report.xlsx), as Shreeya chose on 2026-12-09
- Triage: TO CONFIRM: is this a product bug?
- Severity reason: a few dp under the agreed size; both can be used
- Severity confirmed by: TO CONFIRM
- Priority confirmed by: TO CONFIRM
- Duplicate check: None found
- Duplicate search: every report in qa/defects and qa/defects/Bug Report.xlsx; no tracker in use, 2026-12-15
- Evidence masked: Yes, every screenshot looked at: the test account's email only, no password
- Tracker link: TO CONFIRM

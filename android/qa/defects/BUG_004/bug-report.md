# Bug report

## Bug ID

BUG_004

## Title

Help: an empty question is accepted and the thank-you message is shown

## Linked Test Case

TC_033

## Steps to Reproduce

1. Open the app signed out
2. Sign in as the test account (tenant role): tenant@rentdesk.test
3. Tap Help
4. Leave the question empty
5. Tap Send question

## Expected Result

"Enter your question" is shown.

The thank-you message is not shown.

Source: S1 docs/prd.md §5.2 (R_012); TC_033

## Actual Result

"Thanks, we will answer within 2 working days" is shown, the same as after a real question.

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

- Screenshot: help-empty-question.png (Help after Send question with an empty question)
- Video: Not available: the test run keeps no video
- Step trace: Not attached: the steps are in the test of the linked test case
- Logs: appium-junit-masked.xml (the failed test, with the text it expected and the text it saw)
- API details: Not applicable: no network call involved

## Reported by / Date

Shreeya, 2026-12-09

## Assigned to

TO CONFIRM: which developer?

## Remarks

- Impact: a tenant who taps Send question by mistake is told that the team will answer. No workaround needed
- Reproduced: 5 of 5 runs of TC_033 on 2026-12-15
- Regression: No: seen since the first build tested (2026-11-27)
- A real question works: TC_032 passes

---

## Filing checks

- Filing: Filed
- File in: the Excel bug report only (qa/defects/Bug Report.xlsx), as Shreeya chose on 2026-12-09
- Triage: product bug, confirmed by Shreeya (2026-12-09)
- Severity reason: a missing check on a form; the main flow works and nothing is lost
- Severity confirmed by: Shreeya, 2026-12-09
- Priority confirmed by: Shreeya, 2026-12-09
- Duplicate check: None found
- Duplicate search: every report in qa/defects and qa/defects/Bug Report.xlsx; no tracker in use, 2026-12-09
- Evidence masked: Yes, every screenshot looked at: the test account's email only, no password
- Tracker link: qa/defects/Bug Report.xlsx, row 9

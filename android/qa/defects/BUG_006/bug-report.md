# Bug report

## Bug ID

BUG_006

## Title

Performance: the app takes 3.4 seconds to open, the limit is 2 seconds

## Linked Test Case

TC_037

## Steps to Reproduce

1. Install app/rentdesk.apk
2. Close the app
3. Open it and measure the time until the first screen is shown
4. Do this 5 times and take the middle value

## Expected Result

The middle value of the 5 starts is at most 2000 ms.

Source: S1 docs/prd.md §4.1 (R_013); TC_037

## Actual Result

The middle value is 3410 ms.

The 5 starts took 3490, 3410, 3259, 3314, 3452 ms.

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

- Screenshot: Not applicable: a time, not a screen
- Video: cold-start.mp4 (one start on 2026-12-09)
- Step trace: Not attached: the steps are in the test of the linked test case
- Logs: startup.json (the 5 starts and the limit)
- API details: Not applicable: no network call involved

## Reported by / Date

Shreeya, 2026-12-09

## Assigned to

TO CONFIRM: which developer?

## Remarks

- Impact: every tenant waits about 1.4 seconds longer than agreed each time the app opens. Workaround: none
- Reproduced: 5 of 5 starts over the limit on 2026-12-15, and 5 of 5 on 2026-12-09
- Regression: No: seen since the first build tested (2026-11-27)
- Measured on the emulator, not on the reference phone named in the requirements: a run on that phone decides the final number

---

## Filing checks

- Filing: Filed
- File in: the Excel bug report only (qa/defects/Bug Report.xlsx), as Shreeya chose on 2026-12-09
- Triage: product bug, confirmed by Shreeya (2026-12-09)
- Severity reason: slower than the agreed limit on every start; the app still works
- Severity confirmed by: Shreeya, 2026-12-09
- Priority confirmed by: Shreeya, 2026-12-09
- Duplicate check: None found
- Duplicate search: every report in qa/defects and qa/defects/Bug Report.xlsx; no tracker in use, 2026-12-09
- Evidence masked: Yes, every screenshot looked at: the test account's email only, no password
- Tracker link: qa/defects/Bug Report.xlsx, row 11

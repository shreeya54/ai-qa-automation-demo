# Bug report

## Bug ID

BUG_007

## Title

Security: the app allows device backups of its data and plain http traffic

## Linked Test Case

TC_038, TC_039

## Steps to Reproduce

1. Take app/rentdesk.apk (version 1.0.0)
2. Read the settings of the app package (its manifest)
3. Look at allowBackup and usesCleartextTraffic

## Expected Result

Backups of the app data are off.

Plain http traffic is off.

Source: S1 docs/prd.md §4.3 (R_015); TC_038, TC_039

## Actual Result

Backups of the app data are on (allowBackup).

Plain http traffic is allowed (usesCleartextTraffic).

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
- Screen: Not applicable: the app package is read, not a screen

## Evidence

- Screenshot: Not applicable: the app package is read, not a screen
- Video: Not available: the test run keeps no video
- Step trace: manifest-dump.txt (allowBackup on line 17, usesCleartextTraffic on line 18)
- Logs: security.json (the check of the package)
- API details: Not applicable: no network call involved

## Reported by / Date

Shreeya, 2026-12-09

## Assigned to

TO CONFIRM: which developer?

## Remarks

- Impact: a backup of the phone can hold the tenant's app data, and http traffic could be read on the network. No leak was seen
- Reproduced: 1 of 1 reads of the app package on 2026-12-15, the same on 2026-12-09
- Regression: No: seen since the first build tested (2026-11-27)
- Only the package settings were read; a full security scan also looks at the code and the stored data

---

## Filing checks

- Filing: Filed
- File in: the Excel bug report only (qa/defects/Bug Report.xlsx), as Shreeya chose on 2026-12-09
- Triage: product bug, confirmed by Shreeya (2026-12-09)
- Severity reason: two settings differ from the requirement; no leak was seen, which keeps it below High
- Severity confirmed by: Shreeya, 2026-12-09
- Priority confirmed by: Shreeya, 2026-12-09
- Duplicate check: None found
- Duplicate search: every report in qa/defects and qa/defects/Bug Report.xlsx; no tracker in use, 2026-12-09
- Evidence masked: Yes, every screenshot looked at: the test account's email only, no password
- Tracker link: qa/defects/Bug Report.xlsx, row 12

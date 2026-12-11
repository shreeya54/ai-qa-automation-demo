# Bug report

## Bug ID

BUG_001

## Title

Log out: logging out on one device also logs the landlord out on their other devices

## Linked Test Case

TC_051

## Steps to Reproduce

1. Take two devices, A and B (two browsers on one computer also count, as in this test)
2. On device B, open https://rent-manage-ochre.vercel.app/, log in as the test account (landlord role) and stay on Home
3. On device A, log in as the same test account
4. On device A, open /account and select Log out
5. On device B, wait 61 minutes, so that its login has to renew (it lasts 1 hour; the automated test moves device B's clock forward instead)
6. On device B, reload the page

## Expected Result

Device A shows /login.

Device B still shows Home and is still logged in.

Source: TC_051, R_022; QA answer to Q_014 (Shreeya, 2026-11-30): "Log out on one device: logs out that device only."

## Actual Result

Device A shows /login, as expected.

Device B is logged out too: it shows the log in page ("Welcome back").

Control run: the same steps without step 4 (no log out on device A) keep device B on Home, 1 of 1.

## Severity

Medium

## Priority

Medium

## Status

New

## Environment / Build / Device

- Environment: QA / staging (https://rent-manage-ochre.vercel.app/, which is also production)
- Build: -
- Device or browser: Chromium, Firefox and WebKit as bundled with Playwright 1.64.1, at widths 375, 768 and 1440 (failed on 8 of 8 that ran); WebKit at 375 did not start
- OS: Windows 11 Home
- Screen: 375 x 812, 768 x 1024 and 1440 x 900, portrait, default font size

## Evidence

- Screenshot: Not available: this test types the test account's password, so it saves no screenshots; a rerun with a screenshot of browser B can be added
- Video: Not available: off in this test for the same reason
- Step trace: Not available: off in this test, because a trace records the typed password
- Logs: run-results-masked.txt (Playwright results of the 8 failed runs, 2026-11-30)
- API details: POST /auth/v1/logout?scope=global returns 204 (2026-12-10): the app asks the server to end every session

## Reported by / Date

Shreeya, 2026-12-01

## Assigned to

TO CONFIRM: which developer?

## Remarks

- Impact: a landlord who logs out on one phone or computer is logged out everywhere within about an hour and has to log in again on every device. Nothing is lost; workaround: log in again.
- Reproduced: 9 of 9 attempts on 30 Nov (1 on Chromium 1440, then 8 combinations); the control run without log out passed 1 of 1
- Reproduced again: 2026-12-09 on the local app with the QA database, 6 of 6 (Chromium, Firefox and phone size, twice each)
- Verified: 2026-12-10, Chromium, 1 of 1; without the log out on device A, device B still shows Home (1 of 1), so the log out is the cause
- Regression: TO CONFIRM: has log out ever kept other devices logged in?
- Code version: repo main at a89a4e0 (2026-11-30)
- Suspected, not confirmed: src/screens/Account.tsx:70 calls supabase.auth.signOut() with no scope; Supabase's default scope ends every session of the user. signOut({ scope: 'local' }) ends only this device.
- Triage: 20261208-1701 F09, 20261210-1755 F04

---

## Filing checks

- Filing: Draft
- File in: the Excel bug report only (qa/defects/Bug Report.xlsx), as Shreeya chose on 2026-12-09
- Triage: product bug, confirmed by Shreeya (triage 20261201-1050 F01, 2026-12-01)
- Severity reason: log out works but goes further than asked; a reasonable workaround exists (log in again), and no data is lost
- Severity confirmed by: Shreeya, 2026-12-09
- Priority confirmed by: Shreeya, 2026-12-09
- Duplicate check: None found
- Duplicate search: Linear (private), all teams incl. archived: "rent manage", "log out", "sign in", "contrast", "tap target"; local qa/defects; 2026-12-01
- Evidence masked: Yes, run-results-masked.txt through defect.mjs mask (nothing found to mask) and read
- Tracker link: TO CONFIRM

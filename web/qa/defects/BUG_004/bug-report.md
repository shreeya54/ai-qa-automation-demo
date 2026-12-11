# Bug report

## Bug ID

BUG_004

## Title

Log out: nothing happens and no message is shown when the server answers with an error, and the landlord stays logged in

## Linked Test Case

TC_050

## Steps to Reproduce

1. Log in as the test landlord and open /account
2. Make the log out request fail: let POST /auth/v1/logout answer 503 (done here with a Playwright route; a proxy or a response override in the browser's developer tools does the same)
3. Select Log out
4. Wait 10 seconds
5. Let the request through again and open /

## Expected Result

The landlord is logged out on this device anyway, and /login is shown.

Opening / goes to /login.

Source: R_005 (after log out, opening / goes to /login). When the server gives an error: Shreeya (QA), 2026-12-10: "Log out anyway".

## Actual Result

The page stays on /account. No message is shown and the Log out button looks as before.

Opening / shows Home: the landlord is still logged in.

Without internet it also stays on /account, but then the app's banner "You need internet to use Rent Manage." is shown.

## Severity

Low

## Priority

Low

## Status

New

## Environment / Build / Device

- Environment: QA email (local app + QA Supabase), http://localhost:5199
- Build: -
- Device or browser: Chromium and Firefox, as bundled with Playwright 1.65.1, desktop; Chromium at phone size, not a real phone
- OS: Windows 11 Home
- Screen: 1440 x 900 and 375 x 812, default font size

## Evidence

- Screenshot: log-out-server-error-desktop.png and log-out-server-error-phone.png (10 s after Log out, the server answered 503: still on Account, no message); log-out-no-internet-desktop.png (without internet: still on Account, with the banner)
- Video: Not available: the test types the test account's password, so nothing is recorded
- Step trace: Not available: the test types the test account's password, so nothing is recorded
- Logs: Not available: the app writes nothing about it
- API details: POST /auth/v1/logout?scope=global returns 503 (made to fail on purpose); when it is let through it returns 204 and /login is shown

## Reported by / Date

Shreeya, 2026-12-09

## Assigned to

TO CONFIRM: which developer?

## Remarks

- Impact: a landlord who logs out while the server has a problem stays logged in and is not told, which matters most on a shared phone or computer. Workaround: select Log out again when the server answers.
- Reproduced: with the server answering 503: 5 of 5 attempts (Firefox 2, Chromium 2, phone size 1), the last on 2026-12-10; without internet: 3 of 3
- Slow server: when the answer takes 12 s, the page shows no sign that it is working; after that /login opens (2026-12-10, 1 of 1)
- Normal log out works: 16 of 16 on 2026-12-10 (Firefox 8, Chromium 8)
- Regression: Not known: log out with a failing server was not tested before
- Code version: repo commit ea078a5 (2026-12-04)
- Suspected, not confirmed: src/screens/Account.tsx line 70 does not look at the error that supabase.auth.signOut() returns; with scope "global" the library keeps the session when the request fails. Scope "local" logs out this device without the server, and is also what BUG_001 asks for.

---

## Filing checks

- Filing: Filed
- File in: the Excel bug report (qa/defects/Bug Report.xlsx), kept there by Shreeya, 2026-12-10
- Triage: product bug, confirmed by Shreeya (2026-12-10)
- Severity reason: it happens only while the server has a problem, seen only when the server was made to fail on purpose; trying again later works
- Severity confirmed by: Shreeya, 2026-12-10
- Priority confirmed by: TO CONFIRM
- Duplicate check: Related to BUG_001 (log out also ends the session on other devices): the same line of code, another symptom
- Duplicate search: Linear (private), incl. archived: "log out"; local qa/defects (every report at that time); 2026-12-09
- Evidence masked: Yes, name, phone and email are covered in all three screenshots, looked at
- Tracker link: qa/defects/Bug Report.xlsx, row 9

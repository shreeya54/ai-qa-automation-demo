# Bug report

## Bug ID

BUG_003

## Title

Sign up: fails with "Error sending confirmation email" (500) when the confirmation email cannot be sent

## Linked Test Case

TC_003, TC_010

## Steps to Reproduce

1. Open /signup signed out, on the QA app at a time when the confirmation email cannot be sent (on 2026-12-08 the test inbox was refusing emails)
2. Enter Name "QA Test Landlord", a made-up 10-digit phone, a new email on example.com (for example qa-fa0e83c5@example.com) and a password of 6 or more characters
3. Select Sign up
4. Select Sign up again after 15 s, and once more after another 15 s

## Expected Result

"Check your email" is shown with the address entered, and a confirmation email arrives in the inbox. When the email cannot be sent, the app shows a plain message such as "We couldn't send the email. Try again in a few minutes." and the landlord can try again.

Source: TC_003 (and TC_010: with a 6-character password "Check your email" is shown). What the app shows when the email cannot be sent: Shreeya (QA), 2026-12-08: a clear message to try again, and the landlord can try again.

## Actual Result

The Sign up form stays open ("Create your account") with the error "Error sending confirmation email" under Password. "Check your email" is not shown. Each Sign up sends POST /auth/v1/signup, which returns 500; the same in all 3 tries over about 80 s, in both tests.

## Severity

High

## Priority

Medium

## Status

New

## Environment / Build / Device

- Environment: QA email (local app + QA Supabase), http://localhost:5199
- Build: -
- Device or browser: Chromium, as bundled with Playwright 1.65.1, desktop
- OS: Windows 11 Home
- Screen: 1440 x 900, default font size

## Evidence

- Screenshot: sign-up-email-error-TC_003.png (TC_003: the form with "Error sending confirmation email" under Password); sign-up-email-error-TC_010.png (TC_010: the third try, still "Please wait…"; the page notes of that run show the same error text)
- Video: Not attached: e2e/test-results/login-email-journey-Verify-e68f6-and-password-reset-by-email-chromium/video.webm, until a person has watched it
- Step trace: Not attached: e2e/test-results/login-email-journey-Verify-e68f6-and-password-reset-by-email-chromium/trace.zip, until a person has looked at it
- Logs: Not available: the browser log only says "Failed to load resource: the server responded with a status of 500"
- API details: POST /auth/v1/signup?redirect_to=http://localhost:5199/ returns 500 (3 times in TC_003; 2 times in TC_010, the third did not finish before the test ended)

## Reported by / Date

Shreeya, 2026-12-08

## Assigned to

TO CONFIRM: which developer?

## Remarks

- Impact: while the confirmation email cannot be sent, no new landlord can finish signing up, and the message does not say what to do next. Existing landlords can still log in. TO CONFIRM: is the account created anyway (so that a later try says the email is already registered)?
- Reproduced: TC_003 2 of 2 attempts, TC_010 2 of 2 attempts (Chromium, 2026-12-08 22:10 to 22:30 local time); the same message also stopped the run's sign-up setup earlier on 2026-12-08, until the test inbox account was changed
- Verified: 2026-12-10, Chromium, 1 of 1, with the same server answer made on purpose: the app shows "Error sending confirmation email"; Sign up can be selected again
- Regression: Not known: sign up worked in this environment earlier on 2026-12-08, while the test inbox still accepted emails
- Code version: repo commit ea078a5 with local changes (2026-12-04)
- Suspected, not confirmed: the auth server could not hand the email to the test inbox (Mailtrap free sandbox), which refuses emails past its allowance; the 500 and the message come from the auth server's email step
- Triage: 20261208-1701 F06, 20261208-1701 F10

---

## Filing checks

- Filing: Filed
- File in: the Excel bug report only (qa/defects/Bug Report.xlsx); not in Linear, Shreeya, 2026-12-08
- Triage: product bug, confirmed by Shreeya (triage 20261208-1701 F06 and F10, 2026-12-08)
- Severity reason: sign up, a main flow, fails for every new landlord while email sending fails, with no workaround in the app; Medium if email failures are rare in production and a later try works
- Severity confirmed by: Shreeya, 2026-12-08
- Priority confirmed by: Shreeya (QA and sign-off owner), 2026-12-08
- Duplicate check: None found
- Duplicate search: Linear (private), incl. archived: "confirmation email", "sign up"; local qa/defects (every report at that time); 2026-12-08
- Evidence masked: Yes, both screenshots looked at: they show a made-up example.com address and the test name and phone only, the password is hidden
- Tracker link: qa/defects/Bug Report.xlsx, row 8

# Bug report

## Bug ID

BUG_005

## Title

Add building: no message is shown for a rent that is not a usable amount, and Next: charges stays off without a reason

## Linked Test Case

TC_061

## Steps to Reproduce

1. Log in as the test landlord and open /buildings/new
2. Enter the building name "Lotus House" and the unit name "Ground floor"
3. Enter the rent "abc" and leave the field
4. Repeat with the rents "0", "-5" and "12.345"

## Expected Result

A message says that the rent is not a usable amount.

Next: charges cannot be selected.

Source: R_027 ("abc", "0", "-5" and "12.345" show a plain message and are not saved)

## Actual Result

No message is shown for any of the four rents, and the field is not marked.

Next: charges is off, but nothing says why.

## Severity

Medium

## Priority

Medium

## Status

New

## Environment / Build / Device

- Environment: QA email (local app + QA Supabase), http://localhost:5199
- Build: -
- Device or browser: Chromium and Firefox, as bundled with Playwright 1.65.1
- OS: Windows 11 Home
- Screen: 1440 x 900, default font size

## Evidence

- Screenshot: add-building-wrong-rent.png (the rent is "abc": no message, and Next: charges is off)
- Video: Not available: the screenshot and the steps show it
- Step trace: Not available: a trace holds the sign-in of the test account
- Logs: Not available: the app writes nothing about it
- API details: Not applicable: nothing is sent

## Reported by / Date

Shreeya, 2026-12-10

## Assigned to

TO CONFIRM: which developer?

## Remarks

- Impact: a landlord who mistypes a rent cannot go on and is not told which field is wrong, which is harder to find with many units. Workaround: check each rent and correct it.
- Reproduced: 6 of 6 attempts (Chromium 3, Firefox 3), each with all four rents; it also failed at phone size in the test run
- Compared with: the rent "20000" turns Next: charges on; "abc" as the deposit on Add tenant shows "The deposit isn't a usable amount." and as the amount on Record payment shows "Enter an amount like 62,000"
- Regression: Not known: Add building was not tested with wrong rents before
- Code version: repo commit ea078a5 (2026-12-04)
- Suspected, not confirmed: src/screens/AddBuilding.tsx line 36 only turns the button off when a rent cannot be read; there is no message, as Add tenant has for the deposit (src/screens/AddTenant.tsx line 120).
- Triage: 20261210-1755 F07, 20261210-1755 F08

---

## Filing checks

- Filing: Filed
- File in: the Excel bug report (qa/defects/Bug Report.xlsx), kept there by Shreeya, 2026-12-11
- Triage: product bug, confirmed by Shreeya (2026-12-11)
- Severity reason: a required message is missing on a main form and the landlord is stopped without a reason; correcting the rent works, and nothing wrong is saved
- Severity confirmed by: Shreeya, 2026-12-11
- Priority confirmed by: Shreeya, 2026-12-11
- Duplicate check: None found
- Duplicate search: Linear (private), incl. archived: "tenant", "rent", "invoice"; local qa/defects (every report); 2026-12-10
- Evidence masked: Yes, the screenshot shows made-up test data only, looked at
- Tracker link: qa/defects/Bug Report.xlsx, row 10

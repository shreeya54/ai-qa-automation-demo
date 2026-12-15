# Bug report

## Bug ID

BUG_006

## Title

Add tenant: on a wide screen, a new tenant opened right after saving closes again and the app goes back to the list

## Linked Test Case

TC_077

## Steps to Reproduce

1. Log in as the test landlord on a screen of 1440 x 900 px, with a building that has one vacant unit
2. Open /tenants/new and choose the building
3. Enter a name and tick the unit
4. Select Save tenant
5. As soon as the new tenant is in the list on the left, select it
6. Wait 5 seconds

## Expected Result

The page of the new tenant opens, with its name, and stays open.

Source: TC_077, for R_031 (a landlord adds a tenant, who is then in Tenants)

## Actual Result

The page of the tenant opens, and within about 1 second the app goes back to /tenants.

The right side shows "Pick one from the list to see it here."

## Severity

Low

## Priority

Low

## Status

New

## Environment / Build / Device

- Environment: QA email (local app + QA Supabase), http://localhost:5199
- Build: -
- Device or browser: Chromium and Firefox, as bundled with Playwright 1.65.1
- OS: Windows 11 Home
- Screen: 1440 x 900, default font size

## Evidence

- Screenshot: new-tenant-sent-back.png (after selecting the new tenant: the app is back on the list and no tenant is open)
- Video: Not available: the screenshot and the steps show it
- Step trace: Not available: a trace holds the sign-in of the test account
- Logs: Not available: the app writes nothing about it
- API details: Not applicable: every request is answered, and the tenant is saved

## Reported by / Date

Shreeya, 2026-12-10

## Assigned to

TO CONFIRM: which developer?

## Remarks

- Impact: a landlord on a computer or tablet who opens the new tenant quickly is sent away from the page. Nothing is lost. Workaround: select the tenant again.
- Reproduced: 8 of 9 attempts (Firefox 3 of 3, Chromium 2 of 3, Chromium on a slow connection 3 of 3); back on the list after 0.1 to 1.1 seconds
- Compared with: when the tenant is selected after the form has closed, the page stays open, 9 of 9
- Not on a phone: there the list is not beside the form
- Regression: Not known: first time this was tested
- Code version: repo commit ea078a5 (2026-12-04)
- Suspected, not confirmed: in src/screens/AddTenant.tsx, save() refreshes the list first and calls navigate('/tenants') last (line 83), so the new tenant can be selected before that last step sends the landlord to the list.
- Triage: 20261210-1755 F09, 20261210-1755 F10

---

## Filing checks

- Filing: Filed
- File in: the Excel bug report (qa/defects/Bug Report.xlsx), kept there by Shreeya, 2026-12-11
- Triage: product bug, confirmed by Shreeya (2026-12-11)
- Severity reason: it happens only when the tenant is opened within about a second after saving on a wide screen; selecting it again works and the tenant is saved
- Severity confirmed by: Shreeya, 2026-12-11
- Priority confirmed by: Shreeya, 2026-12-11
- Duplicate check: None found
- Duplicate search: Linear (private), incl. archived: "tenant", "rent", "invoice"; local qa/defects (every report); 2026-12-10
- Evidence masked: Yes, the screenshot shows made-up test data only, looked at
- Tracker link: qa/defects/Bug Report.xlsx, row 11

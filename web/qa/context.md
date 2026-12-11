# QA context

- Status: Confirmed
- Confirmed by: Shreeya
- Confirmed on: 2026-11-30
- Last updated: 2026-11-30
- Input used: source code, commit a89a4e0 (branch qa/setup); QA URL https://rent-manage-ochre.vercel.app/ (HTTP 200)

## Stack

| App | Stack | Evidence (file:line) | Confidence |
|---|---|---|---|
| . (rent-manage) | Web (react, Vite PWA) + Supabase backend | package.json:19 (react); docs/tech-stack.md §1; supabase/migrations | High |

## Tools

| Purpose | Tool | Fallback | Why |
|---|---|---|---|
| Web tests | Playwright (already in project, playwright.config.ts) | Real Chrome, Edge and Safari, run locally | Web stack, framework §7 |
| Unit / domain tests (dev-owned) | Vitest (already in project) | - | Existing money-rule tests in tests/domain |
| Performance (web) | Lighthouse CI | - | Framework §5 |
| Security (web) | OWASP ZAP + role and permission tests (two-landlord isolation) | - | Framework §5; RLS isolation is a key requirement |
| Accessibility (web) | axe-core inside Playwright; human screen-reader pass | - | Framework §5 |
| Email flows | Mailtrap Email Testing API (sandbox inbox) | Mailpit with local Supabase | Confirmation and reset links; free plan has few emails, so the suite sends 2 per run |
| UI / UX and Usability | Playwright layout checks + screenshot baselines; human usability session | - | Framework §5 |

## Tailoring form



| # | Item | Value | Source |
|---|---|---|---|
| 01 | Project name | Rent Manage | package.json, docs/requirements.md |
| 02 | Client or internal | Internal | QA (Shreeya), 2026-11-30 |
| 03 | Platforms | Web app (installable PWA), responsive on phone, tablet and desktop | docs/requirements.md:53, docs/tech-stack.md |
| 04 | Browsers and devices to cover | See Device matrix | Framework §6 |
| 05 | Environments | See Environments | Framework §6 |
| 06 | Bug tracking tool | Linear | QA (Shreeya), 2026-11-30 |
| 07 | Test types in scope | See Test types |  |
| 08 | Test case management tool | Excel | QA (Shreeya), 2026-11-30 |
| 09 | Automation tools (web / mobile / API) | See Tools | Framework §5, §7 |
| 10 | Repository (code, test cases, automation scripts) | the app repository (private) (test cases in qa/test-design/, e2e in tests/e2e) | git remote |
| 11 | Release frequency | On demand | QA (Shreeya), 2026-11-30 |
| 12 | QA team members and roles | Shreeya (QA) | QA (Shreeya), 2026-11-30 |
| 13 | Final sign-off owner | Shreeya | QA (Shreeya), 2026-11-30 |
| 14 | Exceptions to this SOP (with approval) | Tests run against the production Vercel site and the production Supabase project (no separate QA environment), against framework §11. Approved by Shreeya until 2026-12-31; test data must be cleaned up after each run | QA (Shreeya), 2026-11-30 |

## Test types

| Type | In scope | Reason |
|---|---|---|
| Functional | Yes | Required |
| Smoke | Yes | Required |
| Regression | Yes | Required |
| UI / UX and Usability | Yes | Required (non-functional) |
| Compatibility | Yes | Required (non-functional) |
| Acceptance | Yes | Required, QA decision 2026-11-23; covers the basic flows in the requirements, and the Product Owner or client accepts |
| Performance (Load, Stress, Volume) | Yes | Required (non-functional), QA decision 2026-11-23; runs when the test plan says |
| Security | Yes | Required (non-functional), QA decision 2026-11-23; runs when the test plan says |
| Accessibility | Yes | Required (non-functional), QA decision 2026-11-23; also during development |
| Retesting | TO CONFIRM | Used when in scope |
| API | No (for now) | Out of scope for now, QA (Shreeya) 2026-11-30; backend is Supabase REST + Postgres functions |
| Exploratory | TO CONFIRM | Used when in scope |
| Mobile-specific | Not applicable | No native mobile app; phone layouts are covered by Compatibility / responsive web |
| Integration and System | TO CONFIRM | Used when in scope |

## Device matrix

| Platform | Device or browser | Version | Screen / orientation / text size | Run on |
|---|---|---|---|---|
| Web | Chromium | Latest | Widths 375, 768, 1440 | Playwright |
| Web | Firefox | Latest | Widths 375, 768, 1440 | Playwright |
| Web | WebKit | Latest | Widths 375, 768, 1440 | Playwright |
| Web | Real Chrome and Edge on Windows | Latest stable | Widths 375, 768, 1440 | Local |
| Web | Real Safari on Mac | Not applicable: QA has no Mac, so real Safari is not tested (WebKit only) | - | - |

## Environments

| Environment | URL or build source | Used for | Access (secret name only) |
|---|---|---|---|
| Preview | TO CONFIRM | Tests before merge | TO CONFIRM |
| QA / staging | Same as production: https://rent-manage-ochre.vercel.app/ with the production Supabase project | Smoke, nightly regression, release candidate | E2E_EMAIL, E2E_PASSWORD (planned names; not yet used in code, current e2e signs up new accounts) |
| Production | https://rent-manage-ochre.vercel.app/ (Vercel; docs/tech-stack.md still says Cloudflare Pages) | Read-only smoke with test accounts | E2E_EMAIL, E2E_PASSWORD (planned names) |
| QA email (local app + QA Supabase) | http://localhost:5199, started with `npx vite --mode qa --port 5199`; separate QA Supabase project (ref starts dlmc…, not production); emails caught by a Mailtrap sandbox inbox | Email flows: sign-up confirmation and password reset (tests/e2e/qa/email) | MAILTRAP_API_TOKEN, MAILTRAP_ACCOUNT_ID, MAILTRAP_INBOX_ID in .env.e2e; QA Supabase keys in .env.qa.local |

## Thresholds

| Item | Value | Source |
|---|---|---|
| Entry criteria | Requirements are clear and signed off; test cases are reviewed and approved; the environment, test data and accounts are ready; the build passes the smoke test |  |
| Planned test cases run | 100% |  |
| Pass rate | at least 95% | framework §11 |
| Open Critical or High bugs | Target 0. List every open one with its user impact; normally do not release, above all when users are affected. A release with one open needs a recorded team decision and Product Owner acceptance | QA decision 2026-11-23 |
| Medium and Low bugs | triaged, with an agreed fix plan |  |
| Regression | passed |  |
| Acceptance testing | completed and accepted |  |
| Test summary report and sign-off | shared and given |  |
| Run confidence | at least 90% | framework §10, §11 |
| Reruns before a new test joins regression | 5 passes in a row | framework §11 |
| Tap target | 44 px web, 44 pt mobile | framework §8 |
| CI evidence kept | 90 days, login needed | framework §11 |
| Mobile release candidate | Not applicable: no mobile app |  |
| Performance limits | Page load under 3 s on mobile; Lighthouse performance score at least 80 (performance testing is a later round) | QA (Shreeya), 2026-11-30 |

## Test IDs

- Convention: data-testid
- Found: 376 data-testid (src/invoice/InvoiceSheet.tsx:16 first); coverage of main flows not confirmed

## Data rules

- Synthetic or anonymised data only; no production data or real customer accounts (framework §11)
- Mask sensitive fields in screenshots; remove tokens, passwords, emails, phone and card numbers from logs (framework §11)
- Agents use QA/staging with test accounts; production is read-only (framework §11)
- No secrets or confidential client documents in prompts (framework §11)
- A client rule that is stricter wins. Client rules: TO CONFIRM

## Readiness

| Need | Status | Evidence | Owner | To-do |
|---|---|---|---|---|
| Stable test IDs | Partly | 376 data-testid found, first src/invoice/InvoiceSheet.tsx:16 | Developers | Confirm the main flows have test IDs |
| Test data through an API or seed script | Partly | tests/domain/fixtures.ts; e2e signs up live accounts (playwright.config.ts) | Developers | Show how QA can create and clean its own data on the QA URL |
| Preview environment per PR, or a stable QA environment | Partly | A separate QA Supabase project with Mailtrap exists, used by the local app (2026-11-30); the deployed QA URL is still production | DevOps | Deploy a QA site (e.g. Vercel preview) that uses the QA Supabase project |
| Up-to-date OpenAPI spec | Not applicable: API testing out of scope for now | - | - | - |
| CI builds of the Android APK and iOS simulator app on every merge | Not applicable: web-only PWA, no native app | - | - | - |

## Open questions

1. Developers: confirm or rename the test account secrets E2E_EMAIL / E2E_PASSWORD, and add a cleanup for test data on production. (affects: automated runs)
2. Before 2026-12-31: set up a separate QA environment or renew the item 14 exception. (affects: Environments)

## Change log

| Date | Change | By |
|---|---|---|
| 2026-11-30 | First draft | qa-context |
| 2026-11-30 | Filled in QA answers; confirmed | Shreeya |
| 2026-11-30 | Exception approved to 2026-12-31, secret names, Chrome/Edge versions, performance limits; back to Draft | qa-context |
| 2026-11-30 | Reconfirmed | Shreeya |
| 2026-11-30 | Added QA email environment (local app + QA Supabase + Mailtrap), Mailtrap tool, readiness Partly; back to Draft | qa-context |
| 2026-11-30 | Reconfirmed | Shreeya |

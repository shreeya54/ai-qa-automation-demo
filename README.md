<p align="center">
  <img src="assets/logo.svg" width="96" alt="">
</p>

<h1 align="center">AI QA Automation Demo</h1>

<p align="center">
  <em>A demo project: AI agents test Rent Manage, a web app, and Rent Desk, an Android app, from the requirements to the release report.</em><br>
  <sub>Twelve QA skills for web apps, mobile apps, APIs and load. They test like a QA engineer, and stop where a person decides.</sub>
</p>

<p align="center">
  <img src="https://img.shields.io/badge/web-Playwright-2DA44E?style=flat-square" alt="Web: Playwright">
  <img src="https://img.shields.io/badge/mobile-Maestro%20%C2%B7%20Appium-FB8500?style=flat-square" alt="Mobile: Maestro and Appium">
  <img src="https://img.shields.io/badge/API-OpenAPI%20%C2%B7%20Postman-0E8A8A?style=flat-square" alt="API: OpenAPI and Postman">
  <img src="https://img.shields.io/badge/load-k6-7D64FF?style=flat-square" alt="Load: k6">
  <img src="https://img.shields.io/badge/CI-GitHub%20Actions-1F6FEB?style=flat-square" alt="CI: GitHub Actions">
  <img src="https://img.shields.io/badge/a11y-axe--core-8957E5?style=flat-square" alt="Accessibility: axe-core">
</p>

<p align="center">
  <a href="https://rent-manage-ochre.vercel.app/"><img src="https://img.shields.io/badge/open%20the%20web%20app-rent--manage--ochre.vercel.app-0969DA?style=for-the-badge" alt="Open the web app: rent-manage-ochre.vercel.app"></a>
</p>

<p align="center">
  <img src="assets/hero.svg" width="880" alt="From the requirements to the release report: 160 test cases written, 411 test runs, 17 bugs found, 101 tests proven to fail on a broken app, 271 API checks on 60 endpoints, 552 answers timed in performance tests with up to 10 people.">
</p>

<p align="center">
  <sub>December 2026. Every number comes from the files in this repo. <a href="#the-numbers">Details</a>.</sub>
</p>

---

You know the job. A PRD, a build and a deadline. Somebody reads the requirements and finds what they forgot to say. Somebody writes the test cases, automates them and runs them in Chromium, Firefox and on a phone. Somebody decides whether a red run is a bug or a broken test, writes the bug so a developer can repeat it, and tells the client whether it can ship.

These skills do that work inside an AI agent. The agent writes and runs. A person still approves the test cases, decides what is a bug and signs off the release.

They test web apps with Playwright, and mobile apps (Android and iOS) with Maestro, using Appium for screens inside a web view and for real iPhones. They test the API behind the app too, from its Swagger file or Postman collection, with k6 how it does when many people use it at the same time, and with Lighthouse how fast each page opens. This showcase has one of each: Rent Manage, a web app, and Rent Desk, a small Android practice app with bugs planted in it on purpose. Everything below was made by running the skills on them. The skills themselves are private; this repo holds what they made.

## See it run

https://github.com/user-attachments/assets/28696cfb-1c73-4b89-8c27-0b418afdf4f5

**Web.** The whole web app, run and recorded by Playwright, fast forwarded to 1 minute. It shows 49 test cases, each with its number on top: sign up, log in, buildings, tenants, billing and invoices, payments, the data of another landlord refused, the main pages on a phone and a tablet, log out and a forgotten password.

https://github.com/user-attachments/assets/5ea8015b-a4c7-4798-9795-4ed767da0768

**Android.** The whole Android app, run by Maestro on an emulator, fast forwarded to 42 seconds. It shows 24 test cases, each with its number on top: sign in, invoices and a payment, profile, help, sign out, and every screen at large text and on a small phone. The password field is covered: the app shows the password as plain text, which is one of the bugs found.

## The twelve skills

<p align="center">
  <img src="assets/skills-flow.svg" width="880" alt="The eleven testing skills in order, and where a person decides">
</p>

| # | Skill | What it does | What it made |
|---|---|---|---|
| 1 | `qa-context` | Detects the stack and sets the test tools, devices, environments and thresholds | Web: [context](web/qa/context.md)<br>Android: [context](android/qa/context.md) |
| 2 | `spec-to-tests` | Reviews the requirements against the build, raises gaps, writes the test plan and test cases | Web: [test plan](web/qa/test-design/login/Test%20Plan.xlsx) · [test cases](web/qa/test-design/login/Test%20Cases.xlsx)<br>Android: [test plan](android/qa/test-design/rent-desk-mobile/Test%20Plan.xlsx) · [test cases](android/qa/test-design/rent-desk-mobile/Test%20Cases.xlsx) |
| 3 | `web-e2e-author` | Automates the test cases in Playwright across browsers and widths, with accessibility checks | Web: [tests](web/e2e/) · [run report](https://shreeya54.github.io/ai-qa-automation-demo/web/reports/playwright-report.html) · [recording](web/recordings/whole-flow.webm) |
| 4 | `mobile-flow-author` | Automates the test cases of a mobile app in Maestro, and in Appium for web views and real iPhones; checks every screen at large text and in landscape, start time, package security and crashes | Android: [Maestro flows](android/mobile/flows/) · [Appium tests](android/mobile/appium/) · [run report](https://shreeya54.github.io/ai-qa-automation-demo/android/reports/mobile-run-report.html) · [recording](android/recordings/whole-flow.webm) |
| 5 | `api-spec-to-tests` | Tests every endpoint of an API from its Swagger file or Postman collection: right answers, wrong input, sign-in, other people's data and the money rules | Web: [API report](https://shreeya54.github.io/ai-qa-automation-demo/web/reports/api-report.html) · [tests](web/e2e/tests/api/) · [spec](web/qa/api/openapi.draft.yaml) · [Postman](web/qa/api/postman_collection.json) |
| 6 | `perf-baseline` | Tests with k6 how the app does with many people: smoke, load, stress, spike, soak, breakpoint and volume. More than 1 person only after somebody agrees to the number. With Lighthouse it measures how fast each page opens on a phone, also behind the login | Web: [performance report](https://shreeya54.github.io/ai-qa-automation-demo/web/reports/performance-report.html) · [tests](web/performance/) |
| 7 | `test-quality-gate` | Proves each test fails when the app is broken, runs it 5 times, blocks weak tests | Web: [gate](https://shreeya54.github.io/ai-qa-automation-demo/web/reports/test-quality-gate.html)<br>Android: [gate](https://shreeya54.github.io/ai-qa-automation-demo/android/reports/test-quality-gate.html) |
| 8 | `failure-triage` | Sorts each failure into product bug, test problem or environment, with its evidence | Web: [triage](https://shreeya54.github.io/ai-qa-automation-demo/web/qa/defects/triage.html)<br>Android: [triage](https://shreeya54.github.io/ai-qa-automation-demo/android/qa/defects/triage.html) |
| 9 | `defect-reporter` | Writes each bug with steps, expected vs actual, severity and evidence, and keeps the Excel bug report | Web: [bug report](web/qa/defects/Bug%20Report.xlsx) · [each bug](web/qa/defects/)<br>Android: [bug report](android/qa/defects/Bug%20Report.xlsx) · [each bug](android/qa/defects/) |
| 10 | `ci-pipeline` | Runs the tests on every pull request, after a deploy, nightly and at release, each with a gate | Web: [workflows](web/.github/workflows/) · [CI/CD report](https://shreeya54.github.io/ai-qa-automation-demo/web/reports/ci-cd-report.html)<br>Android: [workflows](android/.github/workflows/) · [CI/CD report](https://shreeya54.github.io/ai-qa-automation-demo/android/reports/ci-cd-report.html) |
| 11 | `qa-run-report` | Collects the plan, cases, results and bugs into one workbook for the client | Web: [QA Report.xlsx](web/qa/report/QA%20Report.xlsx)<br>Android: [QA Report.xlsx](android/qa/report/QA%20Report.xlsx) |
| 12 | `qa-dashboard` | Shows on one page the latest result of every test, what changed since the run before, the test cases, bugs and reports | Web: [dashboard](https://shreeya54.github.io/ai-qa-automation-demo/web/dashboard.html), a read-only copy |

## Why each test failed

<p align="center">
  <img src="assets/triage.png" width="880" alt="The triage page: 10 causes, 47 failed test runs, each with a suggested cause, a confidence and QA's decision">
</p>

44 failed and 3 flaky test runs became 10 causes. Each has a suggested cause, its confidence, the screenshot it was judged on, and QA's decision. Six are product bugs, one is the environment (the test inbox refused an email), and three wait for QA.

**Android.** 7 of the 23 tests fail, and every one is a bug in the app, not a broken test. They come from 6 bugs: two of the tests fail for the same one, and that one waits for QA's decision. The other 4 bugs were found by the screen checks, the start time and the package check.

## Every test has to catch a broken app

<p align="center">
  <img src="assets/gate.png" width="880" alt="The quality gate's page: 86 of 101 tests notice a broken app, each test case by name">
</p>

The gate breaks the app on purpose: nothing the user taps works, the server saves nothing, the page is empty. A good test fails. 86 of 101 tests did, and then passed 5 runs in a row. 10 fail every run because they catch confirmed bugs. 3 flaky and 2 weak tests are named, to fix.

**Android.** Every Maestro test ran 5 more times, and once with its check broken on purpose. 15 of 21 tests passed every time and caught the broken check. 6 fail every time because they catch bugs in the app. The two Appium tests were checked the same way: one passed 5 of 5 times and caught the broken check, the other fails every time because of a bug in the app.

## Every endpoint of the API

<p align="center">
  <img src="assets/api.png" width="880" alt="The API report at a glance: what was checked on 60 endpoints, and how many checks passed">
</p>

271 checks on 60 endpoints: 245 passed, 9 failed and wait for triage, 2 were flaky, and 15 were not checked, each with the reason. Every endpoint gets a right request, wrong input, values on the limit and a request from somebody who is not signed in. 51 checks try to read, change, remove or add to the data of another landlord, and 14 check invoices, payments and deposits.

Playwright sends the requests and Ajv compares each answer with the spec. The app had no API spec, so the skill wrote a draft for a developer to confirm. The Postman collection is for trying the API by hand.

## Performance

<p align="center">
  <img src="assets/performance.png" width="880" alt="The performance report: a ring for the smoke, load and stress test, the key metrics, and how long people waited">
</p>

Three tests with k6: a smoke test with 1 person, a load test with 5 and a stress test with up to 10. They do what a landlord does: open the home page, the buildings and a tenant, read the bill, and sometimes save a payment, with the pauses a person makes. Each page sends the same requests as in the real app: the home page sends 75.

Half of the answers came within 0.49 seconds, and 95 of 100 within 1.4 seconds. The slowest took 30 seconds. The load test did not pass: 4 of its 149 answers were errors. The stress test passed, but 8 of its 390 answers took 9 to 19 seconds. Both wait for triage. 5 people on a normal day is a guess, and nobody has set a speed limit yet, so the speed is measured and not judged.

### How fast each page opens

<p align="center">
  <img src="assets/page-speed.png" width="880" alt="The page speed part of the performance report: the summary, the score of each page and the wait for the main content">
</p>

Lighthouse opened 17 pages 63 times, as a person on a phone with a slow connection, 14 of the pages behind the login. QA's limits are a score of at least 80 and the main content in less than 3 seconds. 16 pages are inside them, 14 with a score of 97 or more, and one is too slow.

Each page is opened at least 3 times, and the middle value counts. When the computer was busy, the run was done again, whatever its result was. The phone and the connection are simulated, so the seconds are an estimate.

## CI/CD

<p align="center">
  <img src="assets/ci-cd.png" width="880" alt="The CI/CD report: QA local run NOT PASSED, why, the results and what failed">
</p>

7 GitHub Actions workflows, written from one settings file: every pull request, a deploy to QA, nightly, a release candidate, on demand and a weekly health check. Every run ends in PASSED or NOT PASSED with the reason. The run in the picture is red mostly because the tests caught the confirmed bugs; 1 test was blocked by the test inbox and 3 were flaky. It counts 382 test runs: the Playwright report shows 388 because it also counts the 6 sign-in setups. CI never tests against production, and secrets are set by a person in GitHub, never in a file.

**Android.** The same 7 workflows, with an Android emulator in GitHub Actions. They have not run on GitHub yet: the CI/CD report of Android shows the results of a run on a computer.

## Dashboard

<p align="center">
  <img src="assets/dashboard.png" width="880" alt="The dashboard: 33 of 428 tests fail, 380 passed, 15 not run, and 7 tests fixed since the run before, none regressed">
</p>

One page with the latest result of every test, web and API, and what changed since the run before: which tests were fixed and which regressed. A bug whose tests pass again is marked as ready for QA to retest. It also shows the test cases, the bugs, the speed report, every run and every report. [Open the dashboard](https://shreeya54.github.io/ai-qa-automation-demo/web/dashboard.html) and click through it. It is a read-only copy, so it cannot start a test.

<p align="center">
  <img src="assets/dashboard-areas.png" width="880" alt="Results by area: each area with its number of tests, a bar of passed and failed tests, and the pass rate">
</p>

This copy only shows the results. On a tester's own computer, the same dashboard can also run the tests.

Its numbers differ from the table below: the dashboard counts each test once with its newest result, and the table counts one full test run.

## The numbers

| | Rent Manage, web | Rent Desk, Android |
|---|---|---|
| Test cases written from the requirements | **121** | **39** |
| Requirement gaps and conflicts raised | **21**, 15 answered | **9, all open** |
| Tests in the full run | **388** in Chromium, Firefox and a phone width, 6 of them sign-in setups | **23** on one Android emulator, and **25** screen checks: upright and sideways, large text, a small phone |
| Test cases passed, failed, blocked | 110, 10, 1 (the free test inbox took no more emails) | 27, 12, 0 |
| Bugs, each with steps and evidence | **7** | **10** |
| Tests proven to fail on a broken app | **86** | **15** |
| CI workflows | **7** | **7** |

And for the API and the speed of Rent Manage:

| | |
|---|---|
| **271** API checks on 60 endpoints | **51** of them on the private data of a landlord |
| **3** performance tests with up to 10 people | **552** answers timed |
| **17** pages measured with Lighthouse | **63** times opened, as on a phone |

Modules tested on the web: accounts (sign up, log in, password reset, log out), buildings, tenants, billing and invoices, and payments. On Android: sign in and sign out, invoices and payment, profile, help, and the app itself (start time and package security). Six of the ten Android bugs were planted in the practice app; the other four were not. Not tested: iOS and real phones.

## What is in this repo

```
ai-qa-automation-demo/
├── README.md
├── assets/                      the pictures in this README
├── web/                         Rent Manage, the web app for landlords
│   ├── dashboard.html           the dashboard, a read-only copy
│   ├── qa/
│   │   ├── context.md           the project file: stack, browsers, sizes, environments, roles
│   │   ├── test-design/login/   Test Plan.xlsx and Test Cases.xlsx
│   │   ├── defects/             Bug Report.xlsx, triage.html, and BUG_001 to BUG_007 with their evidence
│   │   ├── api/                 the API spec (draft) and the Postman collection
│   │   ├── ci/                  ci.json, the settings the workflows are written from
│   │   └── report/              QA Report.xlsx, the summary for the client
│   ├── e2e/                     the Playwright tests
│   │   ├── tests/login/         accounts, buildings, tenants, billing, payments, and the acceptance tests
│   │   ├── tests/every-page/    every page on every size: opens, fits, accessible, refused to others
│   │   ├── tests/every-endpoint/ every endpoint: right answers, wrong input, limits, not signed in
│   │   ├── tests/api/           private data, invoices, payments and deposits, through the API
│   │   ├── pages/, support/     page objects, checks, test data and sign-in
│   │   ├── api/, gateway.mjs    the spec the API tests read, and one local address for the app and its API
│   │   └── playwright.config.ts browsers and sizes
│   ├── performance/             the performance tests: what people do (flows.js), how many (plan.json), the k6 runner, and the pages for Lighthouse (pages.mjs)
│   ├── .github/workflows/       the 7 CI workflows
│   ├── reports/                 playwright-report.html, api-report.html, performance-report.html, test-quality-gate.html, ci-cd-report.html
│   └── recordings/              whole-flow.webm, the whole web app in 1 minute
└── android/                     Rent Desk, the Android practice app for tenants
    ├── qa/                      the same files as for the web: context, plan and cases, bugs, CI, report
    ├── mobile/
    │   ├── flows/               one Maestro test per test case, by module
    │   ├── subflows/, screens/  shared steps, and one flow per screen for the screen checks
    │   ├── appium/              the tests of Help, a web page inside the app
    │   └── record/              the flows of the recording
    ├── .github/workflows/       the 7 CI workflows
    ├── reports/                 mobile-run-report.html, test-quality-gate.html, ci-cd-report.html
    └── recordings/              whole-flow.webm, the whole Android app in 42 seconds
```

Each HTML report opens as a web page from the links above. It is also one file: download it and open it in a browser. The Excel files open in Excel or Google Sheets.

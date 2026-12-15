<p align="center">
  <img src="assets/logo.svg" width="96" alt="">
</p>

<h1 align="center">AI QA Automation Demo</h1>

<p align="center">
  <em>A demo project: AI agents test Rent Manage, a web app, from the requirements to the release report.</em><br>
  <sub>Nine QA skills for web and mobile apps. They test like a QA engineer, and stop where a person decides.</sub>
</p>

<p align="center">
  <img src="https://img.shields.io/badge/web-Playwright-2DA44E?style=flat-square" alt="Web: Playwright">
  <img src="https://img.shields.io/badge/mobile-Maestro%20%C2%B7%20Appium-FB8500?style=flat-square" alt="Mobile: Maestro and Appium">
  <img src="https://img.shields.io/badge/CI-GitHub%20Actions-1F6FEB?style=flat-square" alt="CI: GitHub Actions">
  <img src="https://img.shields.io/badge/a11y-axe--core-8957E5?style=flat-square" alt="Accessibility: axe-core">
</p>

<p align="center">
  <a href="https://rent-manage-ochre.vercel.app/"><img src="https://img.shields.io/badge/open%20the%20web%20app-rent--manage--ochre.vercel.app-0969DA?style=for-the-badge" alt="Open the web app: rent-manage-ochre.vercel.app"></a>
</p>

<p align="center">
  <img src="assets/hero.svg" width="880" alt="From the requirements to the release report: 121 test cases written, 388 test runs, 7 bugs found, 86 tests proven to fail on a broken app.">
</p>

<p align="center">
  <sub>December 2026. Every number comes from the files in this repo. <a href="#the-numbers">Details</a>.</sub>
</p>

---

You know the job. A PRD, a build and a deadline. Somebody reads the requirements and finds what they forgot to say. Somebody writes the test cases, automates them and runs them in Chromium, Firefox and on a phone width. Somebody decides whether a red run is a bug or a broken test, writes the bug so a developer can repeat it, and tells the client whether it can ship.

These skills do that work inside an AI agent. The agent writes and runs. A person still approves the test cases, decides what is a bug and signs off the release.

They test web apps with Playwright, and mobile apps (Android and iOS) with Maestro, using Appium for screens inside a web view and for real iPhones. This showcase is the web app: everything below was made by running the skills on Rent Manage. The skills themselves are private; this repo holds what they made.

## See it run

https://github.com/user-attachments/assets/28696cfb-1c73-4b89-8c27-0b418afdf4f5

The whole web app, run and recorded by Playwright, fast forwarded to 1 minute. It shows 49 test cases, each with its number on top: sign up, log in, buildings, tenants, billing and invoices, payments, the data of another landlord refused, the main pages on a phone and a tablet, log out and a forgotten password.

## The nine skills

<p align="center">
  <img src="assets/skills-flow.svg" width="880" alt="The nine skills in order, and where a person decides">
</p>

| # | Skill | What it does | What it made |
|---|---|---|---|
| 1 | `qa-context` | Detects the stack and sets the test tools, devices, environments and thresholds | [context](web/qa/context.md) |
| 2 | `spec-to-tests` | Reviews the requirements against the build, raises gaps, writes the test plan and test cases | [test plan](web/qa/test-design/login/Test%20Plan.xlsx) · [test cases](web/qa/test-design/login/Test%20Cases.xlsx) |
| 3 | `web-e2e-author` | Automates the test cases in Playwright across browsers and widths, with accessibility checks | [tests](web/e2e/) · [run report](web/reports/playwright-report.html) · [recording](web/recordings/whole-flow.webm) |
| 4 | `mobile-flow-author` | Automates the test cases of a mobile app in Maestro, and in Appium for web views and real iPhones; checks every screen at large text and in landscape, start time, package security and crashes | not in this showcase, which is the web app |
| 5 | `test-quality-gate` | Proves each test fails when the app is broken, runs it 5 times, blocks weak tests | [gate](web/reports/test-quality-gate.html) |
| 6 | `failure-triage` | Sorts each failure into product bug, test problem or environment, with its evidence | [triage](web/qa/defects/triage.html) |
| 7 | `defect-reporter` | Writes each bug with steps, expected vs actual, severity and evidence, and keeps the Excel bug report | [bug report](web/qa/defects/Bug%20Report.xlsx) · [each bug](web/qa/defects/) |
| 8 | `ci-pipeline` | Runs the tests on every pull request, after a deploy, nightly and at release, each with a gate | [workflows](web/.github/workflows/) · [CI/CD report](web/reports/ci-cd-report.html) |
| 9 | `qa-run-report` | Collects the plan, cases, results and bugs into one workbook for the client | [QA Report.xlsx](web/qa/report/QA%20Report.xlsx) |

## Why each test failed

<p align="center">
  <img src="assets/triage.png" width="880" alt="The triage page: 10 causes, 47 failed test runs, each with a suggested cause, a confidence and QA's decision">
</p>

44 failed and 3 flaky test runs became 10 causes. Each has a suggested cause, its confidence, the screenshot it was judged on, and QA's decision. Six are product bugs, one is the environment (the test inbox refused an email), and three wait for QA.

## Every test has to catch a broken app

<p align="center">
  <img src="assets/gate.png" width="880" alt="The quality gate's page: 86 of 101 tests notice a broken app, each test case by name">
</p>

The gate breaks the app on purpose: nothing the user taps works, the server saves nothing, the page is empty. A good test fails. 86 of 101 tests did, and then passed 5 runs in a row. 10 fail every run because they catch confirmed bugs. 3 flaky and 2 weak tests are named, to fix.

## CI/CD

<p align="center">
  <img src="assets/ci-cd.png" width="880" alt="The CI/CD report: QA local run NOT PASSED, why, the results and what failed">
</p>

7 GitHub Actions workflows, written from one settings file: every pull request, a deploy to QA, nightly, a release candidate, on demand and a weekly health check. Every run ends in PASSED or NOT PASSED with the reason. The run in the picture is red mostly because the tests caught the confirmed bugs; 1 test was blocked by the test inbox and 3 were flaky. It counts 382 test runs: the Playwright report shows 388 because it also counts the 6 sign-in setups. CI never tests against production, and secrets are set by a person in GitHub, never in a file.

## The numbers

| | |
|---|---|
| **121** test cases written from the requirements | **388** test runs in Chromium, Firefox and a phone width, 6 of them sign-in setups |
| **21** requirement gaps and conflicts raised, 15 answered | **7** bugs, each with steps and evidence |
| **86** tests proven to fail on a broken app | **7** CI workflows |

Modules tested: accounts (sign up, log in, password reset, log out), buildings, tenants, billing and invoices, and payments. 110 test cases passed, 10 failed and 1 was blocked (the free test inbox took no more emails).

## What is in this repo

```
ai-qa-automation-demo/
├── README.md
├── assets/                      the pictures in this README
└── web/                         Rent Manage, the web app for landlords
    ├── qa/
    │   ├── context.md           the project file: stack, browsers, sizes, environments, roles
    │   ├── test-design/login/   Test Plan.xlsx and Test Cases.xlsx
    │   ├── defects/             Bug Report.xlsx, triage.html, and BUG_001 to BUG_007 with their evidence
    │   ├── ci/                  ci.json, the settings the workflows are written from
    │   └── report/              QA Report.xlsx, the summary for the client
    ├── e2e/                     the Playwright tests
    │   ├── tests/login/         accounts, buildings, tenants, billing, payments, and the acceptance tests
    │   ├── tests/every-page/    every page on every size: opens, fits, accessible, refused to others
    │   ├── pages/, support/     page objects, checks, test data and sign-in
    │   └── playwright.config.ts browsers and sizes
    ├── .github/workflows/       the 7 CI workflows
    ├── reports/                 playwright-report.html, test-quality-gate.html, ci-cd-report.html
    └── recordings/              whole-flow.webm, the whole web app in 1 minute
```

Each HTML report is one file: download it and open it in a browser. The Excel files open in Excel or Google Sheets.

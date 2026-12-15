import { defineConfig, devices } from '@playwright/test';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { environment, isProduction } from './support/environment.mjs';

const env = join(import.meta.dirname, '.env');
if (existsSync(env)) process.loadEnvFile(env);
// Rent Manage keeps the test inbox keys (MAILTRAP_*) in ../.env.e2e, filled in by QA.
const shared = join(import.meta.dirname, '..', '.env.e2e');
if (existsSync(shared)) process.loadEnvFile(shared);
const baseURL = process.env.BASE_URL;
const where = environment(baseURL, join(import.meta.dirname, '../qa/context.md'));
const fault = !!process.env.FAULT; // a planted fault, see support/test.ts

if (fault && isProduction(where)) throw new Error('No planted faults on production.');

// Browsers and sizes: keep what the device matrix in qa/context.md names.
const desktop = { viewport: { width: 1440, height: 900 } };
// Does not differ between browsers, so only chromium runs it. @email: the emails a case reads are the same in every
// browser, and the test inbox's free plan has few.
const once = /@performance|@coverage|@api|@email/;
// EVIDENCE=1 keeps a video and a screenshot of every test, passed or failed, for the report people look at. Files that
// type a real password set them off themselves.
const evidence = !!process.env.EVIDENCE;
const on = (name: string, use: object) => ({ name, use, dependencies: ['setup'], grep: isProduction(where) ? /@readonly/ : /./, ...(name === 'chromium' ? {} : { grepInvert: once }) });

export default defineConfig({
  testDir: 'tests',
  outputDir: 'test-results',
  snapshotPathTemplate: 'baselines/{projectName}-{platform}/{arg}{ext}',
  metadata: { where, baseURL, build: process.env.BUILD || 'not given' },
  fullyParallel: true,
  // The app's server is remote: with 4 browsers recording at once its answers sometimes missed the 7 s wait (prove, Dec 8).
  workers: 2,
  forbidOnly: true,
  retries: fault ? 0 : 1, // only to detect flakiness:
  failOnFlakyTests: true, // a flaky test is not a passed test
  timeout: fault ? 15_000 : 45_000,
  expect: { timeout: fault ? 2_000 : 7_000, toHaveScreenshot: { animations: 'disabled', maxDiffPixelRatio: 0.01 } },
  updateSnapshots: 'none',
  reporter: [['list'], ['html', { outputFolder: 'report/html', open: 'never' }], ['json', { outputFile: 'report/results.json' }]],
  use: {
    baseURL,
    actionTimeout: fault ? 2_000 : 10_000,
    locale: 'en-US',
    timezoneId: 'UTC',
    screenshot: evidence ? 'on' : 'only-on-failure',
    trace: 'retain-on-failure',
    video: evidence ? 'on' : 'retain-on-failure',
  },
  projects: [
    // Signs in with real test accounts, so it records nothing.
    { name: 'setup', testMatch: /auth\.setup\.ts/, use: { trace: 'off', video: 'off', screenshot: 'off' } },
    on('chromium', { ...devices['Desktop Chrome'], ...desktop }),
    on('firefox', { ...devices['Desktop Firefox'], ...desktop }),
    on('webkit', { ...devices['Desktop Safari'], ...desktop }),
    // on('chrome', { ...devices['Desktop Chrome'], ...desktop, channel: 'chrome' }),
    // on('edge', { ...devices['Desktop Edge'], ...desktop, channel: 'msedge' }),
    // Device matrix of qa/context.md: widths 375, 768, 1440 (1440 above); no Mac, so Safari is WebKit only.
    on('phone', { ...devices['Pixel 7'], viewport: { width: 375, height: 812 } }),
    on('tablet', { ...devices['iPad (gen 7)'], viewport: { width: 768, height: 1024 } }),
  ],
});

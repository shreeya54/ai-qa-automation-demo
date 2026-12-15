// Import test and expect from here, not from @playwright/test.
import { test as base, expect, type APIRequestContext, type Page } from '@playwright/test';
import { join } from 'node:path';
import { isProduction } from './environment.mjs';

export { expect };

// test.use({ storageState: signedIn('user') });   test.use({ storageState: signedOut });
export const signedIn = (role: string) => join(import.meta.dirname, '../.auth', `${role}.json`);
// Two tests run at the same time, each with its own landlord: the lists show every record of an account, so one test's
// clean-up would change the list that another is reading. The second one is also "another landlord" in the private cases.
// ponytail: two accounts for the 2 workers of playwright.config.ts; more workers need more accounts.
export const [landlord, otherLandlord] = Number(process.env.TEST_PARALLEL_INDEX ?? 0) % 2 ? ['landlord2', 'landlord'] : ['landlord', 'landlord2'];
export const signedOut = { cookies: [], origins: [] };

type Fixtures = {
  allow: RegExp[]; // page errors and failed requests that this test causes on purpose
  seed: APIRequestContext; // creates and removes test data; `request` is for the API that is being tested
  cleanup: (undo: () => Promise<unknown>) => void; // runs also when the test fails, last one first
  hit: () => void;
};

const FAULT = process.env.FAULT;
const READ = ['GET', 'HEAD', 'OPTIONS'];

// Production is read-only, also for calls that do not go through a page.
const guard = (api: APIRequestContext, where: string): APIRequestContext =>
  !isProduction(where)
    ? api
    : new Proxy(api, {
        get: (t: any, k: string) => {
          if (['post', 'put', 'patch', 'delete', 'fetch'].includes(k)) return () => Promise.reject(new Error(`Production is read-only: ${k} was not sent`));
          return typeof t[k] === 'function' ? t[k].bind(t) : t[k];
        },
      });

// Planted faults prove that a test can fail (e2e.mjs prove). A test that passes although the fault hit it proves nothing.
async function plant(page: Page, hit: () => void) {
  // Nothing the user selects or submits does anything.
  if (FAULT === 'frozen') {
    await page.exposeFunction('__hit', hit);
    await page.addInitScript(() => {
      for (const type of ['click', 'submit', 'change', 'keydown'])
        addEventListener(type, (e) => {
          if (e instanceof KeyboardEvent && e.key !== 'Enter') return;
          e.stopImmediatePropagation();
          e.preventDefault();
          (window as any).__hit();
        }, true);
    });
  }
  // The server saves nothing.
  if (FAULT === 'writes')
    await page.route('**/*', (r) => (READ.includes(r.request().method()) ? r.fallback() : (hit(), r.fulfill({ status: 500, body: '' }))));
  // The page is empty.
  if (FAULT === 'blank') {
    hit();
    await page.addInitScript(() => {
      const hide = () => document.documentElement?.style.setProperty('display', 'none', 'important');
      hide();
      new MutationObserver(hide).observe(document, { childList: true });
    });
  }
}

export const test = base.extend<Fixtures>({
  allow: [[], { option: true }],

  hit: async ({}, use, info) => {
    let n = 0;
    await use(() => void n++);
    if (n) info.annotations.push({ type: 'fault', description: FAULT });
  },

  // Every page is watched: an uncaught error or a failed request to the app fails the test.
  page: async ({ page, allow, baseURL, hit }, use, info) => {
    const problems: string[] = [];
    const messages: string[] = [];
    const own = new URL(baseURL!).host;
    const note = (what: string) => void (allow.some((a) => a.test(what)) || problems.push(what));
    page.on('pageerror', (e) => note(`Uncaught error: ${e.message}`));
    page.on('response', (r) => {
      const url = new URL(r.url());
      if (r.status() >= 500 && url.host === own) note(`${r.request().method()} ${url.pathname}: ${r.status()}`);
    });
    page.on('console', (m) => void (m.type() === 'error' && messages.push(m.text())));
    const { where } = info.config.metadata;
    if (isProduction(where)) {
      await page.context().route('**/*', (r) => (READ.includes(r.request().method()) ? r.fallback() : r.abort()));
      const api = guard(page.request, where);
      Object.defineProperty(page, 'request', { get: () => api });
    }
    if (FAULT) await plant(page, hit);
    await use(page);
    if (messages.length) await info.attach('console errors', { body: messages.join('\n') });
    if (!FAULT) expect(problems, 'the app has no uncaught errors and no failed requests').toEqual([]);
  },

  // The API that is being tested.
  request: async ({ request, hit }, use, info) => {
    if (FAULT !== 'writes') return use(guard(request, info.config.metadata.where));
    const calls = ['get', 'post', 'put', 'patch', 'delete', 'head', 'fetch'];
    await use(
      new Proxy(request, {
        get: (t: any, k: string) => (calls.includes(k) ? () => (hit(), t.get('/__planted-fault__')) : typeof t[k] === 'function' ? t[k].bind(t) : t[k]),
      }),
    );
  },

  seed: async ({ playwright, baseURL }, use, info) => {
    const seed = await playwright.request.newContext({ baseURL });
    await use(guard(seed, info.config.metadata.where));
    await seed.dispose();
  },

  cleanup: async ({}, use) => {
    const undo: (() => Promise<unknown>)[] = [];
    await use((f) => void undo.push(f));
    const errors: unknown[] = [];
    for (const f of undo.reverse()) await f().catch((e) => errors.push(e));
    if (errors.length) throw new Error(`Clean-up failed: ${errors.join('; ')}`);
  },
});

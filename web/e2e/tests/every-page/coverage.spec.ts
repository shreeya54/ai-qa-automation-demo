// Follows every link of the app, for each role, to find broken links and pages that have no tests.
import { test, expect, signedIn, signedOut } from '../../support/test';
import { roles, routes, doNotOpen } from '../../support/routes';

const MAX = 500; // pages for each role
const EACH = 3; // pages of one kind, such as /invoices/:id
const kind = (path: string) => path.replace(/\/(\d+|[0-9a-f-]{16,})(?=\/|$)/gi, '/:id');
const known = routes.map((r) => new RegExp(`^${r.path.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/:\w+/g, '[^/]+')}/?$`));

for (const role of ['', ...roles])
  test.describe(`Links (${role || 'signed out'})`, { tag: ['@every-page', '@coverage'] }, () => {
    test.use({ storageState: role ? signedIn(role) : signedOut, allow: [[/./], { scope: 'test' }] }); // page errors belong to the page's own test

    test('every link opens, and every page is in support/routes.ts', async ({ page, baseURL }) => {
      test.setTimeout(10 * 60_000);
      const origin = new URL(baseURL!).origin;
      const mine = routes.filter((r) => !r.at && (!r.roles.length || r.roles.includes(role)));
      const queue = [{ path: '/', from: 'the start' }, ...mine.map((r) => ({ path: r.path, from: 'routes.ts' }))];
      const seen = new Set(queue.map((q) => q.path));
      const broken: string[] = [];
      const untested = new Set<string>();
      const kinds = new Map<string, number>();
      for (let n = 0; queue.length && n < MAX; n++) {
        const { path, from } = queue.shift()!;
        // A link that downloads a file has no page; any other error fails the test.
        const response = await page.goto(path).catch((e) => { if (/Download is starting|net::ERR_ABORTED/.test(String(e))) return null; throw e; });
        if (!response) continue;
        if (response.status() >= 400) {
          // Another test may have removed the record since: is the link still there?
          await page.goto(from.startsWith('/') ? from : '/');
          const still = await page.locator('a[href]').evaluateAll((all, p) => all.some((a) => (a as HTMLAnchorElement).pathname === p), path);
          if (still || !from.startsWith('/')) broken.push(`${path} (linked from ${from}): ${response.status()}`);
          continue;
        }
        const here = new URL(page.url());
        if (here.origin !== origin) continue;
        if (!known.some((k) => k.test(here.pathname))) untested.add(kind(here.pathname));
        for (const href of await page.locator('a[href]').evaluateAll((all) => all.map((a) => (a as HTMLAnchorElement).href))) {
          const u = URL.canParse(href) ? new URL(href) : null;
          if (!u || u.origin !== origin || seen.has(u.pathname) || doNotOpen.test(u.href)) continue;
          const n = (kinds.get(kind(u.pathname)) ?? 0) + 1;
          if (n > EACH && kind(u.pathname) !== u.pathname) continue;
          kinds.set(kind(u.pathname), n);
          seen.add(u.pathname);
          queue.push({ path: u.pathname, from: here.pathname });
        }
      }
      expect.soft(broken, 'broken links').toEqual([]);
      expect.soft([...untested], 'pages without tests').toEqual([]);
      expect(queue.length, `links left after ${MAX} pages`).toBe(0);
    });
  });

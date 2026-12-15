// What the SOP and the framework ask of every page, in every browser and size.
import { existsSync } from 'node:fs';
import type { Page } from '@playwright/test';
import { test, expect, signedIn, signedOut } from '../../support/test';
import { routes, type Make, type Route } from '../../support/routes';
import { expectLayout, expectAccessible, expectFast } from '../../support/checks';

const expectOpen = async (r: Route, { page, seed, cleanup }: Omit<Make, 'me'> & { page: Page }) => {
  const response = await page.goto(r.at ? await r.at({ seed, me: page.request, cleanup }) : r.path);
  expect(response!.status(), 'the page opens').toBeLessThan(400);
  await expect(page.getByRole('heading', { name: r.heading }).first()).toBeVisible();
  await page.waitForLoadState('load');
  // The heading shows before the data does: check the page, not its loading message.
  await expect(page.getByText(/^loading(\b.*(…|\.{3}))?$/i).or(page.locator('[aria-busy=true]')).filter({ visible: true }), 'the page finishes loading').toHaveCount(0);
};

for (const r of routes)
  for (const role of r.roles.length ? r.roles : [''])
    test.describe(`${r.name} (${role || 'signed out'})`, { tag: '@every-page' }, () => {
      test.use({ storageState: role ? signedIn(role) : signedOut });

      test('opens without errors', { tag: r.at ? ['@smoke'] : ['@smoke', '@readonly'] }, async ({ page, seed, cleanup }) => {
        await expectOpen(r, { page, seed, cleanup });
      });

      // Page errors are reported once, by the test above.
      test.describe(() => {
        test.use({ allow: [[/./], { scope: 'test' }] });

        test('fits the screen', { tag: '@ui' }, async ({ page, seed, cleanup }) => {
          await expectOpen(r, { page, seed, cleanup });
          await expectLayout(page, r.allow);
        });

        test('is accessible', { tag: '@accessibility' }, async ({ page, seed, cleanup }) => {
          await expectOpen(r, { page, seed, cleanup });
          await expectAccessible(page);
        });

        test('looks like its approved baseline', { tag: ['@ui', '@visual'] }, async ({ page, seed, cleanup }, info) => {
          const file = `${r.name}-${role || 'signed-out'}`.toLowerCase().replace(/[^a-z0-9]+/g, '-') + '.png';
          test.skip(info.config.updateSnapshots === 'none' && !existsSync(info.snapshotPath(file, { kind: 'screenshot' })), 'No approved baseline for this page and size');
          await expectOpen(r, { page, seed, cleanup });
          await expect(page).toHaveScreenshot(file, { fullPage: true, mask: (r.mask ?? []).map((s) => page.locator(s)) });
        });

        test('is fast enough', { tag: '@performance' }, async ({ page, seed, cleanup }, info) => {
          await expectOpen(r, { page, seed, cleanup });
          await expectFast(page, info, r.limits);
        });
      });
    });

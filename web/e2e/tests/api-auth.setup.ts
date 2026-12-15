// For the API tests: the address of the API and the app's public key, as the app itself sends them when it logs in
// (log-in-limit.spec.ts reads them the same way). Kept in .auth/, which is never committed.
import { test as setup } from '@playwright/test';
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';

setup('find the API of the running app', async ({ page }) => {
  const asked = page.waitForRequest((r) => r.url().includes('/auth/v1/token'));
  await page.goto('/login');
  await page.getByLabel('Email').fill('nobody@example.com');
  await page.getByTestId('login-password-input').fill('not-a-password');
  await page.getByRole('button', { name: 'Log in' }).click();
  const r = await asked, { apikey } = await r.allHeaders();
  writeFileSync(join(import.meta.dirname, '../.auth/api.json'), JSON.stringify({ url: new URL(r.url()).origin, key: apikey }));
});

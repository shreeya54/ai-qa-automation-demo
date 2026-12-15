// The acceptance case of Login, as a landlord goes through it: after /login, every page is reached with a link or button
// on the screen. Whether that is easy enough is for the Product Owner; a test cannot tell.
// Types the run account's email and password, so no trace, video or screenshot is kept.
import { test, expect, signedIn, signedOut } from '../../support/test';
import { runAccount } from '../../support/run-account';
import { addBuilding, removeBuilding, unique } from '../../support/data';
import { LoginPage, homeHeading } from '../../pages/auth';

test.use({ storageState: signedOut, trace: 'off', video: 'off', screenshot: 'off' });

test('Verify a landlord can log in and reach their buildings without help', { tag: ['@TC_036', '@R_001', '@R_019', '@acceptance'] }, async ({ page, browser, baseURL, cleanup }) => {
  // Precondition: the account has a building. Made in a browser of its own, so this one is signed out.
  const before = await browser.newContext({ baseURL, storageState: signedIn('landlord') });
  cleanup(() => before.close());
  const maker = await before.newPage();
  const name = unique('QA Building');
  cleanup(() => removeBuilding(maker, name));
  const id = await addBuilding(maker, name, 'Ground floor', '20000');

  // Open /login and log in with the test account.
  const { email, password } = runAccount();
  const login = new LoginPage(page);
  await login.open();
  await login.logIn(email, password);
  await expect(homeHeading(page)).toBeVisible();

  // Open the building from Home: Buildings in the menu, then the building.
  await page.getByRole('link', { name: 'Buildings', exact: true }).filter({ visible: true }).click();
  await page.getByRole('button', { name: new RegExp(name) }).click();

  // Expected: the building is shown.
  await expect(page.getByRole('heading', { level: 1, name })).toBeVisible();
  await expect(page).toHaveURL(new RegExp(`/buildings/${id}$`));
});

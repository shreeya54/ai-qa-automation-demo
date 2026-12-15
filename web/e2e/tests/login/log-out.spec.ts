// Logs in with the run account's password, so no trace, video or screenshot is kept.
import { test, expect, signedOut, signedIn } from '../../support/test';
import { runAccount } from '../../support/run-account';
import { typeSecret } from '../../support/sign-in';
import { AccountPage, LoginPage, homeHeading, heading } from '../../pages/auth';
import { expectAccessible, expectFits, expectTapTargets } from '../../support/checks';

test.use({ storageState: signedOut, trace: 'off', video: 'off', screenshot: 'off' });

test('Verify opening / after log out goes to /login', { tag: ['@TC_050', '@R_005', '@R_017', '@functional', '@smoke'] }, async ({ page }) => {
  // Precondition: logged in. Its own log in, so that logging out does not end the session the other tests share.
  const { email, password } = runAccount();
  await page.goto('/login');
  await page.getByLabel('Email').fill(email);
  await typeSecret(page.getByTestId('login-password-input'), password);
  await page.getByRole('button', { name: 'Log in' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Home' })).toBeVisible();

  await page.goto('/account');
  await page.getByRole('button', { name: 'Log out' }).click();
  await expect(page).toHaveURL(/\/login$/);
  await page.goto('/');

  // Expected: /login is shown; the app pages are not shown.
  await expect(page).toHaveURL(/\/login$/);
  await expect(page.getByRole('heading', { level: 1, name: 'Welcome back' })).toBeVisible();
  await expect(page.getByRole('heading', { level: 1, name: 'Home' })).toHaveCount(0);
});

test('Verify log out on one device keeps the other device logged in', { tag: ['@TC_051', '@R_022', '@functional'] }, async ({ browser, page }) => {
  // Browser B: the saved session. Its clock is controlled, so that its session renewal (the access token lasts 1 hour) happens.
  const contextB = await browser.newContext({ storageState: signedIn('landlord') });
  const pageB = await contextB.newPage();
  await pageB.clock.install();
  await pageB.goto('/');
  await expect(homeHeading(pageB)).toBeVisible();

  // Browser A: its own log in, then Log out on /account.
  const { email, password } = runAccount();
  const login = new LoginPage(page);
  await login.open();
  await login.logIn(email, password);
  await expect(homeHeading(page)).toBeVisible();
  const account = new AccountPage(page);
  await account.open();
  await account.logOut.click();

  // Expected: browser A shows /login ...
  await expect(page).toHaveURL(/\/login$/);
  // ... and browser B, reloaded after its session renewal, still shows the app.
  await pageB.clock.fastForward('01:01:00');
  await pageB.reload();
  await expect(homeHeading(pageB)).toBeVisible();
  await expect(pageB).not.toHaveURL(/\/login$/);
  await contextB.close();
});

test('Verify log out returns to Log in in Chromium, Firefox and WebKit', { tag: ['@TC_053', '@R_005', '@compatibility'] }, async ({ page }) => {
  // Precondition: logged in, with its own log in, so that logging out does not end the session the other tests share.
  const { email, password } = runAccount();
  const login = new LoginPage(page);
  await login.open();
  await login.logIn(email, password);
  await expect(homeHeading(page)).toBeVisible();
  const account = new AccountPage(page);
  await account.open();
  await account.logOut.click();

  // Expected: /login is shown.
  await expect(page).toHaveURL(/\/login$/);
  await expect(login.title).toHaveText('Welcome back');
});

// The Account page shows the run account, so these record nothing either (the file's settings).
test.describe('Log out, Account at 375 px', () => {
  test.use({ storageState: signedIn('landlord'), viewport: { width: 375, height: 812 } });

  test('Verify the Account page fits a 375 px wide screen', { tag: ['@TC_052', '@R_017', '@ui', '@readonly'] }, async ({ page }) => {
    const account = new AccountPage(page);
    await account.open();
    await expect(heading(page, 'Account')).toBeVisible();
    await page.keyboard.press('End');
    await expect(account.logOut).toBeInViewport();

    // Expected: the page does not scroll sideways; every field, button and link is fully on the screen; no text overlaps other text.
    await expectFits(page);
  });

  test('Verify the Account page has no serious accessibility problems and 44 px tap targets', { tag: ['@TC_054', '@R_017', '@accessibility', '@readonly'] }, async ({ page }) => {
    const account = new AccountPage(page);
    await account.open();
    await expect(heading(page, 'Account')).toBeVisible();

    // Expected: axe-core reports no serious or critical problem; every link and button is at least 44 x 44 px, except links inside a sentence.
    await expectAccessible(page, ['serious', 'critical']);
    await expectTapTargets(page);
  });
});

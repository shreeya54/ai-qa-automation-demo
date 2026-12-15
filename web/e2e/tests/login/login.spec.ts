// Log in cases that need no real password or real email: recorded (trace, video, screenshot on failure).
// The ones that type the run account's email or password are in log-in.spec.ts, which records nothing.
import { test, expect, signedIn } from '../../support/test';
import { LoginPage, homeHeading, heading } from '../../pages/auth';
import { expectAccessible, expectFast, expectFits, expectTapTargets } from '../../support/checks';

test.describe('Login', () => {
  test('Verify a signed-out user who opens an app page directly is not shown it', { tag: ['@TC_023', '@R_006', '@functional', '@readonly'] }, async ({ page }) => {
    await page.goto('/tenants');

    // Expected: /login is shown; no tenant data is shown.
    await expect(page).toHaveURL(/\/login$/);
    await expect(new LoginPage(page).title).toBeVisible();
    await expect(new LoginPage(page).title).toHaveText('Welcome back');
    await expect(heading(page, 'Tenants')).toHaveCount(0);
  });

  test('Verify log in with an email that has no account shows the wrong-password message', { tag: ['@TC_025', '@R_008', '@functional'] }, async ({ page }) => {
    const login = new LoginPage(page);
    await login.open();
    await login.logIn('no.account.qa@example.com', 'Some-pass-1');

    // Expected: "That email or password isn't right." is shown; the user stays on /login.
    await expect(login.error).toHaveText("That email or password isn't right.");
    await expect(page).toHaveURL(/\/login$/);
    await expect(homeHeading(page)).toHaveCount(0);
  });

  test('Verify the log in fields stop at 254 email and 72 password characters', { tag: ['@TC_028', '@R_008', '@functional', '@readonly'] }, async ({ page }) => {
    const login = new LoginPage(page);
    await login.open();
    await login.email.fill('a'.repeat(243) + '@example.com');
    await login.pasteIntoPassword('a'.repeat(73));
    await login.toggle.click(); // shows the password, as a person checks what was entered

    // Expected: Email holds 254 characters and Password 72; the extra character is not entered in either.
    await expect(login.email).toHaveValue('a'.repeat(243) + '@example.co');
    await expect(login.password).toHaveAttribute('type', 'text');
    await expect(login.password).toHaveValue('a'.repeat(72));
  });
});

// Precondition "logged in": the session saved by auth.setup.ts, so no extra sign-in. The test's own page, so the
// planted faults of prove reach it.
test.describe('Login, signed in', () => {
  test.use({ storageState: signedIn('landlord') });

  test('Verify the landlord stays logged in after reloading the page', { tag: ['@TC_021', '@R_002', '@R_006', '@functional'] }, async ({ page }) => {
    await page.goto('/');
    await expect(homeHeading(page)).toBeVisible();
    await page.reload();

    // Expected: the app is shown again after the reload; /login does not open.
    await expect(homeHeading(page)).toBeVisible();
    await expect(page).not.toHaveURL(/\/login$/);
  });

  test('Verify the landlord stays logged in after closing and reopening the browser', { tag: ['@TC_022', '@R_002', '@functional'] }, async ({ page, browser }) => {
    await page.goto('/');
    await expect(homeHeading(page)).toBeVisible();
    const kept = await page.context().storageState(); // what a normal window keeps on disk
    await page.context().close();

    // Reopened: a new browser profile that has only what was kept on disk.
    const again = await browser.newContext({ storageState: kept });
    const reopened = await again.newPage();
    await reopened.goto('/');

    // Expected: the app opens without asking to log in.
    await expect(homeHeading(reopened)).toBeVisible();
    await expect(reopened).not.toHaveURL(/\/login$/);
    await again.close();
  });

  test('Verify a logged-in landlord who opens /login is sent to Home', { tag: ['@TC_030', '@R_020', '@functional'] }, async ({ page }) => {
    await page.goto('/tenants');
    await expect(heading(page, 'Tenants')).toBeVisible();
    await page.goto('/login');

    // Expected: Home (/) is shown; the Log in form is not shown.
    await expect(homeHeading(page)).toBeVisible();
    await expect(page).toHaveURL(/\/$/);
    await expect(new LoginPage(page).submit).toHaveCount(0);
  });
});

test.describe('Login, the page', () => {
  test('Verify the show/hide button reveals and hides the password', { tag: ['@TC_031', '@R_021', '@ui', '@readonly'] }, async ({ page }) => {
    const login = new LoginPage(page);
    await login.open();
    await login.typeCaseDataPassword('Abc-123');
    await login.toggle.click();

    // Expected: after the first select the password reads "Abc-123" ...
    await expect(login.password).toHaveAttribute('type', 'text');
    await expect(login.password).toHaveValue('Abc-123');
    await login.toggle.click();
    // ... after the second it is hidden again.
    await expect(login.password).toHaveAttribute('type', 'password');
  });
});

test.describe('Login, at 375 px', () => {
  test.use({ viewport: { width: 375, height: 812 } });

  test('Verify the Log in page has no serious accessibility problems and 44 px tap targets', { tag: ['@TC_034', '@R_001', '@accessibility', '@readonly'] }, async ({ page }) => {
    const login = new LoginPage(page);
    await login.open();
    await expect(login.title).toHaveText('Welcome back');

    // Expected: axe-core reports no serious or critical problem; every link and button is at least 44 x 44 px, except links inside a sentence.
    await expectAccessible(page, ['serious', 'critical']);
    await expectTapTargets(page);
  });

  test('Verify the Log in page opens within 3 seconds on a phone', { tag: ['@TC_035', '@R_001', '@performance', '@readonly'] }, async ({ page }, info) => {
    const login = new LoginPage(page); // a new browser profile: the cache is empty
    await login.open();
    await expect(login.title).toHaveText('Welcome back');

    // Expected: the page is fully shown within 3 seconds (its largest content painted, and loaded).
    await expectFast(page, info, { lcp: 3000, load: 3000 });
  });
});

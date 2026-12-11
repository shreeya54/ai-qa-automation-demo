// Types the run account's email or password, so no trace, video or screenshot is kept.
import type { Page } from '@playwright/test';
import { test, expect, signedOut } from '../../support/test';
import { runAccount } from '../../support/run-account';
import { typeSecret } from '../../support/sign-in';
import { LoginPage, homeHeading, homeLoading, validationMessage } from '../../pages/auth';
import { expectSameLayoutAsChromium } from '../../support/checks';

test.use({ storageState: signedOut, trace: 'off', video: 'off', screenshot: 'off' });

test('Verify a landlord can log in with a correct email and password', { tag: ['@TC_019', '@R_001', '@R_019', '@R_007', '@R_011', '@functional', '@smoke'] }, async ({ page }) => {
  const { email, password } = runAccount();
  await page.goto('/login');
  await expect(page.getByRole('heading', { level: 1, name: 'Welcome back' })).toBeVisible();
  await page.getByLabel('Email').fill(email);
  await typeSecret(page.getByTestId('login-password-input'), password);
  await page.getByRole('button', { name: 'Log in' }).click();

  // Expected: the landlord is signed in and Home (/) is shown.
  await expect(page.getByRole('heading', { level: 1, name: 'Home' })).toBeVisible();
  await expect(page).toHaveURL(/\/$/);
});

test('Verify log in is refused when the password is wrong', { tag: ['@TC_020', '@R_001', '@functional'] }, async ({ page }) => {
  const login = new LoginPage(page);
  await login.open();
  await login.logIn(runAccount().email, 'Wrong-pass-1');

  // Expected: "That email or password isn't right." is shown; the user stays on /login and is not signed in.
  await expect(login.error).toHaveText("That email or password isn't right.");
  await expect(page).toHaveURL(/\/login$/);
  await page.goto('/');
  await expect(page).toHaveURL(/\/login$/);
});

test('Verify spaces around the email are ignored at log in', { tag: ['@TC_026', '@R_008', '@functional'] }, async ({ page }) => {
  const { email, password } = runAccount();
  const login = new LoginPage(page);
  await login.open();
  await login.logIn(`  ${email}  `, password);

  // Expected: the landlord is signed in and Home is shown.
  await expect(homeHeading(page)).toBeVisible();
  await expect(page).toHaveURL(/\/$/);
});

test('Verify log in with an empty password is not sent', { tag: ['@TC_027', '@R_008', '@functional', '@readonly'] }, async ({ page }) => {
  const login = new LoginPage(page);
  await login.open();
  await login.email.fill(runAccount().email);
  await login.submit.click();

  // Expected: the form is not sent; Password is marked as required; the user stays on /login.
  expect(await validationMessage(login.password)).not.toBe('');
  await expect(login.password).toBeFocused();
  await expect(page).toHaveURL(/\/login$/);
  await expect(login.title).toHaveText('Welcome back');
});

test('Verify the error shown when log in has no connection', { tag: ['@TC_029', '@R_008', '@functional', '@readonly'] }, async ({ page, context }) => {
  const { email, password } = runAccount();
  const login = new LoginPage(page);
  await login.open();
  await expect(login.title).toHaveText('Welcome back');
  await context.setOffline(true);
  await login.logIn(email, password);

  // Expected: "Couldn't log in. Try again." is shown; the user is not signed in.
  await expect(login.error).toHaveText("Couldn't log in. Try again.");
  await context.setOffline(false);
  await page.goto('/');
  await expect(page).toHaveURL(/\/login$/);
});

test('Verify a landlord logs in and lands on Home in Chromium, Firefox and WebKit', { tag: ['@TC_033', '@R_001', '@R_019', '@compatibility'] }, async ({ page, playwright }) => {
  const { email, password } = runAccount();
  const login = new LoginPage(page);
  await login.open();
  await login.logIn(email, password);

  // Expected: Home is shown at each width, and the layout is the same as in Chromium. One log in, then each width:
  // a log in for each would count against the sign-in limit (R_011).
  const shown = async (p: Page) => {
    await expect(homeHeading(p)).toBeVisible();
    await expect(homeLoading(p)).toHaveCount(0); // its data has come
  };
  const at = async (width: number, height: number) => {
    await page.setViewportSize({ width, height });
    await shown(page);
    await expectSameLayoutAsChromium(page, playwright, shown);
  };
  await at(375, 812);
  await at(768, 1024);
  await at(1440, 900);
});

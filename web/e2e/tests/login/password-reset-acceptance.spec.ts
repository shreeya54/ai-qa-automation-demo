// The acceptance case of Password reset, as a landlord goes through it: after /login, every page is reached with a link
// or button on the screen or in the email. Whether that is easy enough is for the Product Owner; a test cannot tell.
// Made-up account (example.com address, one-time password): recorded. It sends two emails (confirmation, reset) and
// leaves one account in the QA database, because the app cannot delete an account.
import { test, expect } from '../../support/test';
import { AccountPage, ForgotPage, LoginPage, ResetPage, SignUpPage, homeHeading } from '../../pages/auth';
import { newEmail, newPassword } from '../../support/data';
import { inboxUp, linkIn, waitForEmail } from '../../support/email';
import { submitUntilSent } from '../../support/send';

test('Verify a landlord who forgot the password can set a new one and log in without help', { tag: ['@TC_049', '@R_003', '@R_004', '@acceptance', '@email'] }, async ({ page, browser, baseURL }) => {
  test.skip(!(await inboxUp()), 'no test inbox');
  test.setTimeout(300_000); // two emails, up to a minute each
  const email = newEmail();

  // Precondition: a landlord account exists. Made in a browser of its own, so this one is signed out.
  const before = await browser.newContext({ baseURL });
  const signUp = new SignUpPage(await before.newPage());
  await signUp.open();
  await signUp.fillAll({ name: 'QA Forgot', phone: '9800000004', email, password: newPassword() });
  await submitUntilSent(signUp.submit, signUp.checkEmailScreen);
  await signUp.page.goto(linkIn(await waitForEmail(email, /confirm/i), /\/auth\/v1\/verify/));
  await expect(homeHeading(signUp.page)).toBeVisible({ timeout: 20_000 });
  await before.close();

  // Open /login and select Forgot password?
  const login = new LoginPage(page);
  await login.open();
  await login.forgot.click();

  // Ask for a reset link.
  const forgot = new ForgotPage(page);
  await expect(forgot.title).toHaveText('Forgot password?');
  await forgot.email.fill(email);
  await submitUntilSent(forgot.submit, forgot.notice);

  // Open the link in the email and set the new password of the case.
  await page.goto(linkIn(await waitForEmail(email, /reset/i), /\/auth\/v1\/verify/));
  const reset = new ResetPage(page);
  await expect(reset.password).toBeVisible({ timeout: 20_000 });
  await reset.save('Reset-Accept-1');
  await expect(homeHeading(page)).toBeVisible({ timeout: 20_000 });

  // Saving it also logs in, so log out first: then the log in below is with the new password.
  await page.getByRole('link', { name: 'Account' }).filter({ visible: true }).first().click();
  await new AccountPage(page).logOut.click();
  await expect(login.title).toHaveText('Welcome back');
  await login.logIn(email, 'Reset-Accept-1');

  // Expected: Home is shown after the log in.
  await expect(homeHeading(page)).toBeVisible();
  await expect(page).toHaveURL(/\/$/);
});

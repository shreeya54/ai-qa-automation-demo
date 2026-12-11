// The acceptance case of Sign up, as a landlord goes through it, and then the way back in: log out and log in again.
// Whether that is easy enough is for the Product Owner; a test cannot tell.
// Made-up account (example.com address, one-time password): recorded. It sends one email (the confirmation) and leaves
// one account in the QA database, because the app cannot delete an account.
import { test, expect } from '../../support/test';
import { AccountPage, LoginPage, SignUpPage, homeHeading } from '../../pages/auth';
import { newEmail, newPassword } from '../../support/data';
import { inboxUp, linkIn, waitForEmail } from '../../support/email';
import { submitUntilSent } from '../../support/send';

test('Verify a new landlord can sign up, confirm the email and reach Home without help', { tag: ['@TC_018', '@R_012', '@R_013', '@R_014', '@R_019', '@acceptance', '@email'] }, async ({ page }) => {
  test.skip(!(await inboxUp()), 'no test inbox');
  test.setTimeout(240_000); // one email, up to a minute, and the wait between two sign-ups
  const name = 'QA New Landlord', email = newEmail(), password = newPassword();

  // Sign up, then open the link in the email.
  const signUp = new SignUpPage(page);
  await signUp.open();
  await signUp.fillAll({ name, phone: '9800000005', email, password });
  await submitUntilSent(signUp.submit, signUp.checkEmailScreen);
  await page.goto(linkIn(await waitForEmail(email, /confirm/i), /\/auth\/v1\/verify/));

  // Expected: Home is shown.
  await expect(homeHeading(page)).toBeVisible({ timeout: 20_000 });

  // Expected: Account shows the name given at sign up.
  await page.getByRole('link', { name: 'Account' }).filter({ visible: true }).click();
  const account = new AccountPage(page);
  await expect(account.name).toHaveValue(name);

  // Log out, and log in again with the same email and password.
  await account.logOut.click();
  const login = new LoginPage(page);
  await expect(login.title).toHaveText('Welcome back');
  await login.logIn(email, password);
  await expect(homeHeading(page)).toBeVisible();
  await expect(page).toHaveURL(/\/$/);
});

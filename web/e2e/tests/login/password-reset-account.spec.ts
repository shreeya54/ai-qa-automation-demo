// Password reset case that types the run account's email: no trace, video or screenshot is kept.
// One reset email in each browser. The auth server lets an account ask for a reset once a minute, so a second browser
// waits (submitUntilSent asks again), and takes only an email that came after its own request.
import { test, expect, signedOut } from '../../support/test';
import { runAccount } from '../../support/run-account';
import { inboxUp, linkIn, waitForEmail } from '../../support/email';
import { submitUntilSent } from '../../support/send';
import { ForgotPage, ResetPage } from '../../pages/auth';

test.use({ storageState: signedOut, trace: 'off', video: 'off', screenshot: 'off' });

test('Verify a reset link opens Reset password in Chromium, Firefox and WebKit', { tag: ['@TC_046', '@R_004', '@compatibility'] }, async ({ page }) => {
  test.skip(!(await inboxUp()), 'no test inbox');
  test.setTimeout(180_000);
  const { email } = runAccount();
  const forgot = new ForgotPage(page);
  await forgot.open();
  await forgot.email.fill(email);
  await submitUntilSent(forgot.submit, forgot.notice);
  const since = Date.now() - 20_000; // the inbox's clock may differ a little; older emails are of other browsers or runs
  await page.goto(linkIn(await waitForEmail(email, /reset/i, 60_000, since), /\/auth\/v1\/verify/));

  // Expected: Reset password opens with the New password field.
  const reset = new ResetPage(page);
  await expect(reset.title).toHaveText('Reset password', { timeout: 20_000 }); // through the auth server, then the app loads
  await expect(page.getByLabel('New password')).toBeVisible();
  await expect(reset.password).toBeEditable();
});

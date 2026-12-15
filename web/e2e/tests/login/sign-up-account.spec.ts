// Types the run account's email, so no trace, video or screenshot is kept.
import { test, expect, signedOut } from '../../support/test';
import { runAccount } from '../../support/run-account';
import { SignUpPage } from '../../pages/auth';

test.use({ storageState: signedOut, trace: 'off', video: 'off', screenshot: 'off' });

test('Verify sign up with an email that already has an account is refused', { tag: ['@TC_004', '@R_015', '@functional'] }, async ({ page }) => {
  const signUp = new SignUpPage(page);
  await signUp.open();
  await signUp.fillAll({ name: 'QA Repeat', phone: '9800000003', email: runAccount().email, password: 'Signup-Test-3' });
  await signUp.submit.click();

  // Expected: the message is shown; the user stays on /signup and no new account is created.
  await expect(signUp.error).toHaveText('An account with this email already exists. Log in instead.');
  await expect(page).toHaveURL(/\/signup$/);
  await expect(signUp.title).toHaveText('Create your account');
  await expect(signUp.checkEmailScreen).toHaveCount(0);
});

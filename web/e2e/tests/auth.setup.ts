// Makes sure there are the landlord accounts, then signs in once with each and keeps the session.
// The account of an earlier run is reused while it can still log in, so a run costs no email; a new one is signed up
// and confirmed through the test inbox (one email) only when there is none.
import { test as setup, expect, type Browser } from '@playwright/test';
import { signIn, typeSecret } from '../support/sign-in';
import { signedIn } from '../support/test';
import { inboxUp, waitForEmail, linkIn } from '../support/email';
import { accounts, newAccount, saveAccount, savedAccount, fixedAccount } from '../support/run-account';

async function stillWorks(browser: Browser, who: string) {
  if (!savedAccount(who)) return false;
  const context = await browser.newContext();
  try {
    await signIn(await context.newPage(), who);
    return true;
  } catch {
    return false;
  } finally {
    await context.close();
  }
}

for (const who of accounts) setup(`have the account of ${who} (reuse it, or sign up a new one), then sign in`, async ({ page, browser }) => {
  setup.setTimeout(150_000);
  // A fixed account (CI) is never replaced by a new one: if it cannot log in, signIn below says why.
  if (!fixedAccount(who) && !(await stillWorks(browser, who))) {
    expect(await inboxUp(), 'the test inbox (MAILTRAP_* in .env.e2e) can be read').toBe(true);
    const a = newAccount();
    await page.goto('/signup');
    await page.getByLabel('Name').fill(a.name);
    await page.getByLabel('Phone').fill(a.phone);
    await page.getByLabel('Email').fill(a.email);
    await typeSecret(page.getByTestId('signup-password-input'), a.password);
    await page.getByRole('button', { name: 'Sign up' }).click();
    // The app says when it could not send the email (an empty email allowance of the test inbox): that is the environment.
    const checkEmail = page.getByRole('heading', { name: 'Check your email' }), refused = page.getByTestId('auth-error');
    await expect(checkEmail.or(refused)).toBeVisible({ timeout: 30_000 });
    await expect(refused, 'the confirmation email was sent (an error here is the test inbox, not the app)').toHaveCount(0);
    await expect(checkEmail).toBeVisible();
    const mail = await waitForEmail(a.email, /confirm/i);
    await page.goto(linkIn(mail, /\/auth\/v1\/verify/));
    await expect(page).not.toHaveURL(/verify/);
    saveAccount(a, who);
  }

  const context = await browser.newContext(); // the confirmation link may have signed in already: start clean
  await signIn(await context.newPage(), who);
  await context.storageState({ path: signedIn(who) });
  await context.close();
});

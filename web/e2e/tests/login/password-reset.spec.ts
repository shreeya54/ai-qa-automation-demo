// Password reset cases with made-up data only: recorded.
// TC_038, TC_039, TC_040, TC_041, TC_042 and TC_044 need one account and its emails: email-journey.spec.ts.
import { test, expect } from '../../support/test';
import { ForgotPage, LoginPage } from '../../pages/auth';
import { expectAccessible, expectFast, expectFits, expectTapTargets } from '../../support/checks';

test.describe('Password reset', () => {
  test('Verify Forgot password on Log in opens the reset request page', { tag: ['@TC_037', '@R_003', '@functional', '@readonly'] }, async ({ page }) => {
    const login = new LoginPage(page);
    await login.open();
    await login.forgot.click();

    // Expected: the Forgot password page opens with an Email field.
    const forgot = new ForgotPage(page);
    await expect(page).toHaveURL(/\/forgot$/);
    await expect(forgot.title).toHaveText('Forgot password?');
    await expect(forgot.email).toBeVisible();
  });
});

test.describe('Password reset, at 375 px', () => {
  test.use({ viewport: { width: 375, height: 812 } });

  test('Verify the Forgot password page fits a 375 px wide screen', { tag: ['@TC_045', '@R_003', '@ui', '@readonly'] }, async ({ page }) => {
    const forgot = new ForgotPage(page);
    await forgot.open();
    await expect(forgot.title).toHaveText('Forgot password?');
    await page.keyboard.press('End');
    await expect(page.getByRole('link', { name: 'Back to log in' })).toBeInViewport();

    // Expected: the page does not scroll sideways; every field, button and link is fully on the screen; no text overlaps other text.
    await expectFits(page);
  });

  test('Verify the Forgot password page has no serious accessibility problems and 44 px tap targets', { tag: ['@TC_047', '@R_003', '@accessibility', '@readonly'] }, async ({ page }) => {
    const forgot = new ForgotPage(page);
    await forgot.open();
    await expect(forgot.title).toHaveText('Forgot password?');

    // Expected: axe-core reports no serious or critical problem; every link and button is at least 44 x 44 px, except links inside a sentence.
    await expectAccessible(page, ['serious', 'critical']);
    await expectTapTargets(page);
  });

  test('Verify the Forgot password page opens within 3 seconds on a phone', { tag: ['@TC_048', '@R_003', '@performance', '@readonly'] }, async ({ page }, info) => {
    const forgot = new ForgotPage(page); // a new browser profile: the cache is empty
    await forgot.open();
    await expect(forgot.title).toHaveText('Forgot password?');

    // Expected: the page is fully shown within 3 seconds (its largest content painted, and loaded).
    await expectFast(page, info, { lcp: 3000, load: 3000 });
  });
});

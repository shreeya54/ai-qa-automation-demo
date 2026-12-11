// Sign up cases with made-up data only: recorded (trace, video, screenshot on failure).
// TC_004 types the run account's email, so it is in sign-up-account.spec.ts, which records nothing.
import { test, expect } from '../../support/test';
import { LoginPage, SignUpPage, heading, patternMismatch, validationMessage } from '../../pages/auth';
import { newEmail } from '../../support/data';
import { submitUntilSent } from '../../support/send';
import { expectAccessible, expectFast, expectFits, expectSameLayoutAsChromium, expectTapTargets } from '../../support/checks';

test.describe('Sign up', () => {
  test('Verify the Sign up page asks for name, phone, email and password', { tag: ['@TC_001', '@R_012', '@functional', '@readonly'] }, async ({ page }) => {
    const login = new LoginPage(page);
    await login.open();
    await login.signUp.click();

    // Expected: the Sign up page shows the fields Name, Phone, Email and Password.
    const signUp = new SignUpPage(page);
    await expect(page).toHaveURL(/\/signup$/);
    await expect(signUp.title).toHaveText('Create your account');
    await expect(signUp.name).toBeVisible();
    await expect(signUp.phone).toBeVisible();
    await expect(signUp.email).toBeVisible();
    await expect(signUp.password).toBeVisible();
  });

  test('Verify sign up is refused when the name is only spaces', { tag: ['@TC_005', '@R_016', '@functional', '@readonly'] }, async ({ page }) => {
    const signUp = new SignUpPage(page);
    await signUp.open();
    await signUp.fillAll({ name: '   ', phone: '9800000004', email: 'qa.spaces@example.com', password: 'Signup-Test-4' });
    await signUp.submit.click();

    // Expected: the form is not sent; the Name field shows "Enter your name" (the browser shows the field's title).
    await expect(signUp.name).toBeFocused(); // the browser moved to the field it refused
    expect(await patternMismatch(signUp.name)).toBe(true);
    await expect(signUp.name).toHaveAttribute('title', 'Enter your name');
    await expect(page).toHaveURL(/\/signup$/);
    await expect(signUp.title).toHaveText('Create your account');
  });

  test('Verify the name accepts 100 characters and stops at 100', { tag: ['@TC_006', '@R_016', '@functional', '@readonly'] }, async ({ page }) => {
    const signUp = new SignUpPage(page);
    await signUp.open();
    await signUp.name.fill('A'.repeat(101));

    // Expected: Name holds exactly 100 characters; the 101st is not entered.
    await expect(signUp.name).toHaveValue('A'.repeat(100));
  });

  test('Verify sign up is refused when the phone has letters', { tag: ['@TC_007', '@R_016', '@functional', '@readonly'] }, async ({ page }) => {
    const signUp = new SignUpPage(page);
    await signUp.open();
    await signUp.fillAll({ name: 'QA Phone', phone: '98000abcde', email: 'qa.phone@example.com', password: 'Signup-Test-5' });
    await signUp.submit.click();

    // Expected: the form is not sent; the Phone field shows "Enter a phone number using digits".
    await expect(signUp.phone).toBeFocused(); // the browser moved to the field it refused
    expect(await patternMismatch(signUp.phone)).toBe(true);
    await expect(signUp.phone).toHaveAttribute('title', 'Enter a phone number using digits');
    await expect(page).toHaveURL(/\/signup$/);
    await expect(signUp.title).toHaveText('Create your account');
  });

  test('Verify the phone accepts 20 characters with +, spaces and dashes and stops at 20', { tag: ['@TC_008', '@R_016', '@functional', '@readonly'] }, async ({ page }) => {
    const signUp = new SignUpPage(page);
    await signUp.open();
    await signUp.phone.fill('+977 980-000-0000 123');

    // Expected: Phone holds the first 20 characters; the 21st is not entered.
    await expect(signUp.phone).toHaveValue('+977 980-000-0000 12');
    expect(await validationMessage(signUp.phone)).toBe('');
  });

  test('Verify sign up is refused when the email has no domain ending', { tag: ['@TC_009', '@R_016', '@functional', '@readonly'] }, async ({ page }) => {
    const signUp = new SignUpPage(page);
    await signUp.open();
    await signUp.fillAll({ name: 'QA Email', phone: '9800000006', email: 'qa.test@example', password: 'Signup-Test-6' });
    await signUp.submit.click();

    // Expected: the form is not sent; the Email field shows "Enter an email like name@example.com".
    await expect(signUp.email).toBeFocused(); // the browser moved to the field it refused
    expect(await patternMismatch(signUp.email)).toBe(true);
    await expect(signUp.email).toHaveAttribute('title', 'Enter an email like name@example.com');
    await expect(page).toHaveURL(/\/signup$/);
    await expect(signUp.title).toHaveText('Create your account');
  });

  // Signs up one new account (one confirmation email). The app has no way to delete an account: it stays in the QA database.
  test('Verify a 5-character password is refused and a 6-character one is accepted at sign up', { tag: ['@TC_010', '@R_016', '@functional', '@email'] }, async ({ page }) => {
    test.setTimeout(120_000); // the test inbox can refuse an email sent close to another: submitUntilSent tries again for up to 80 s
    const signUp = new SignUpPage(page);
    await signUp.open();
    await signUp.name.fill('QA Password');
    await signUp.phone.fill('9800000007');
    await signUp.email.fill(newEmail());
    await signUp.typeCaseDataPassword('Ab1!x');
    await signUp.submit.click();

    // Expected: with 5 characters the form is not sent and Password shows the length hint ...
    expect(await validationMessage(signUp.password)).not.toBe('');
    await expect(page).toHaveURL(/\/signup$/);

    await signUp.typeCaseDataPassword('Ab1!xy');
    await submitUntilSent(signUp.submit, signUp.checkEmailScreen);
    // ... with 6 characters "Check your email" is shown.
    await expect(heading(page, 'Check your email')).toBeVisible();
  });

  test('Verify the sign up password stops at 72 characters', { tag: ['@TC_011', '@R_016', '@functional', '@readonly'] }, async ({ page }) => {
    const signUp = new SignUpPage(page);
    await signUp.open();
    await signUp.pasteIntoPassword('a'.repeat(73));
    await signUp.toggle.click();

    // Expected: Password holds exactly 72 characters; the 73rd is not entered.
    await expect(signUp.password).toHaveAttribute('type', 'text');
    await expect(signUp.password).toHaveValue('a'.repeat(72));
  });

  test('Verify sign up with all fields empty is not sent', { tag: ['@TC_012', '@R_016', '@functional', '@readonly'] }, async ({ page }) => {
    const signUp = new SignUpPage(page);
    await signUp.open();
    await signUp.submit.click();

    // Expected: the form is not sent; the first empty field is marked as required; the user stays on /signup.
    expect(await validationMessage(signUp.name)).not.toBe('');
    await expect(signUp.name).toBeFocused();
    await expect(page).toHaveURL(/\/signup$/);
    await expect(signUp.title).toHaveText('Create your account');
  });
});

// The browser cases run in every browser of the run, each its own result. One confirmation email in each browser; the
// app cannot delete an account, so each browser leaves one unconfirmed account in the QA database.
test('Verify sign up shows "Check your email" in Chromium, Firefox and WebKit', { tag: ['@TC_015', '@R_013', '@compatibility'] }, async ({ page, playwright }) => {
  test.setTimeout(120_000); // the test inbox may refuse an email sent too soon after another
  const signUp = new SignUpPage(page);
  await signUp.open();
  await expect(signUp.title).toHaveText('Create your account');
  // The layout is compared on the Sign up page, before it is sent: the Check your email screen has no address of its
  // own that a second browser could open.
  await expectSameLayoutAsChromium(page, playwright, (p) => expect(new SignUpPage(p).title).toHaveText('Create your account'));
  const email = newEmail();
  await signUp.fillAll({ name: 'QA Browser', phone: '9800000003', email, password: 'Signup-Test-3' });
  await submitUntilSent(signUp.submit, signUp.checkEmailScreen);

  // Expected: "Check your email" is shown with the address.
  await expect(signUp.title).toHaveText('Check your email');
  await expect(signUp.checkEmailAddress).toHaveText(email);
});

test.describe('Sign up, at 375 px', () => {
  test.use({ viewport: { width: 375, height: 812 } });

  test('Verify the Sign up page fits a 375 px wide screen', { tag: ['@TC_014', '@R_012', '@ui', '@readonly'] }, async ({ page }) => {
    const signUp = new SignUpPage(page);
    await signUp.open();
    await expect(signUp.title).toHaveText('Create your account');
    await page.keyboard.press('End');
    await expect(page.getByRole('link', { name: 'Log in' })).toBeInViewport();

    // Expected: the page does not scroll sideways; every field, button and link is fully on the screen; no text overlaps other text.
    await expectFits(page);
  });

  test('Verify the Sign up page has no serious accessibility problems and 44 px tap targets', { tag: ['@TC_016', '@R_012', '@accessibility', '@readonly'] }, async ({ page }) => {
    const signUp = new SignUpPage(page);
    await signUp.open();
    await expect(signUp.title).toHaveText('Create your account');

    // Expected: axe-core reports no serious or critical problem; every link and button is at least 44 x 44 px, except links inside a sentence.
    await expectAccessible(page, ['serious', 'critical']);
    await expectTapTargets(page);
  });

  test('Verify the Sign up page opens within 3 seconds on a phone', { tag: ['@TC_017', '@R_012', '@performance', '@readonly'] }, async ({ page }, info) => {
    const signUp = new SignUpPage(page); // a new browser profile: the cache is empty
    await signUp.open();
    await expect(signUp.title).toHaveText('Create your account');

    // Expected: the page is fully shown within 3 seconds (its largest content painted, and loaded).
    await expectFast(page, info, { lcp: 3000, load: 3000 });
  });
});

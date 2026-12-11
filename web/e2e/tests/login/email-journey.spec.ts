// The cases that need a new account and its emails, as one journey, so a run sends two emails (one confirmation,
// one reset) for ten cases: the test inbox's free plan has few. Each case is a step with its own tag, and `results`
// gives each case its own result. Made-up account only (example.com address, one-time passwords): recorded.
// The app has no way to delete an account: each run leaves one account, one building, one tenant and one invoice in
// the QA database (developer to-do: a clean-up for test data).
import { test, expect } from '../../support/test';
import { AccountPage, ForgotPage, InvoicePage, LoginPage, ResetPage, SignUpPage, homeHeading, validationMessage } from '../../pages/auth';
import { addBuilding, addTenantBilledLastMonth, newEmail, newPassword, unique } from '../../support/data';
import { inboxUp, linkIn, waitForEmail } from '../../support/email';
import { submitUntilSent } from '../../support/send';

test('Verify sign up, confirmation, invoice details and password reset by email', {
  tag: ['@TC_003', '@TC_024', '@TC_002', '@TC_013', '@TC_038', '@TC_041', '@TC_044', '@TC_039', '@TC_040', '@TC_042',
    '@R_013', '@R_007', '@R_012', '@R_014', '@R_015', '@R_016', '@R_018', '@R_003', '@R_009', '@R_004', '@R_010', '@functional', '@email'],
}, async ({ page, browser, baseURL }) => {
  test.skip(!(await inboxUp()), 'no test inbox');
  test.setTimeout(300_000); // two emails (up to a minute each) and a billing round
  const email = newEmail();
  const password = newPassword();
  const name = 'QA Test Landlord', phone = '9800000001';
  const fresh = async () => (await browser.newContext({ baseURL })).newPage();

  const confirmLink = await test.step('TC_003 Verify sign up sends a confirmation email and shows Check your email', async () => {
    const signUp = new SignUpPage(page);
    await signUp.open();
    await signUp.fillAll({ name, phone, email, password });
    await submitUntilSent(signUp.submit, signUp.checkEmailScreen);
    await expect(signUp.title).toHaveText('Check your email');
    await expect(signUp.checkEmailAddress).toHaveText(email);
    return linkIn(await waitForEmail(email, /confirm/i), /\/auth\/v1\/verify/);
  });

  await test.step('TC_024 Verify an account with an unconfirmed email cannot log in', async () => {
    const login = new LoginPage(page);
    await login.open();
    await login.logIn(email, password);
    await expect(login.title).toHaveText('Confirm your email first');
    await expect(page.getByTestId('check-email-address')).toHaveText(email);
    await expect(homeHeading(page)).toHaveCount(0);
  });

  await test.step('TC_002 Verify Account shows the name and phone given at sign up', async () => {
    await page.goto(confirmLink);
    await expect(homeHeading(page)).toBeVisible();
    const account = new AccountPage(page);
    await account.open();
    await expect(account.name).toHaveValue(name);
    await expect(account.phone).toHaveValue(phone);
  });

  await test.step("TC_013 Verify the landlord's name and phone appear on an invoice", async () => {
    const tenant = unique('QA Tenant');
    const buildingId = await addBuilding(page, unique('QA Building'), 'Ground floor', '20000');
    const month = await addTenantBilledLastMonth(page, buildingId, 'Ground floor', tenant);
    await page.goto(`/buildings/${buildingId}`);
    await page.getByRole('link', { name: `Start ${month} billing` }).click();
    await page.getByRole('button', { name: 'Create invoices' }).click();
    // Creating waits for the QA server: in 2 of 6 runs it still said "Creating..." after 10 s (prove, Dec 9).
    const made = page.getByRole('button', { name: new RegExp(tenant) });
    await expect(made).toBeVisible({ timeout: 30_000 });
    await made.click();
    await expect(page).toHaveURL(/\/invoices\/[0-9a-f-]{36}$/);
    const invoice = new InvoicePage(page);
    await expect(invoice.landlordName).toHaveText(name);
    await expect(invoice.landlordPhone).toHaveText(phone);
  });

  const reset = await test.step('TC_038 Verify a reset link is emailed to a registered address', async () => {
    const forgot = new ForgotPage(await fresh());
    await forgot.open();
    await forgot.email.fill(email);
    await submitUntilSent(forgot.submit, forgot.notice);
    const notice = (await forgot.notice.textContent())!.trim();
    const mail = await waitForEmail(email, /reset/i);
    return { page: forgot.page, link: linkIn(mail, /\/auth\/v1\/verify/), notice };
  });

  // Its own account each run: the auth server takes one reset request per account a minute, so a shared account
  // cannot be asked again and again.
  await test.step('TC_041 Verify Forgot password for an unknown email shows the same message as for a real account', async () => {
    const forgot = new ForgotPage(await fresh());
    await forgot.open();
    await forgot.send('no.account.qa@example.com');

    // Expected: the same message as for the real account (TC_038) is shown; nothing tells whether the account exists.
    await expect(forgot.notice).toBeVisible();
    await expect(forgot.notice).toHaveText(reset.notice);
    await expect(forgot.error).toHaveCount(0);
  });

  const newPass = 'Ab1!xy';
  await test.step('TC_044 Verify a 5-character new password is refused and a 6-character one is saved', async () => {
    await reset.page.goto(reset.link);
    const resetPage = new ResetPage(reset.page);
    // The link goes through the auth server, then a fresh browser loads the app: in 1 of 6 runs the page was still
    // blank after 10 s (prove, Dec 9).
    await expect(resetPage.password).toBeVisible({ timeout: 20_000 });
    await resetPage.typeCaseDataPassword('Ab1!x');
    await resetPage.submit.click();
    expect(await validationMessage(resetPage.password)).not.toBe('');
    await expect(reset.page).toHaveURL(/\/reset/);

    await resetPage.typeCaseDataPassword(newPass);
    await resetPage.submit.click();
    // Saving waits for the auth server: in 1 of 45 runs it answered after more than 7 s (prove, Dec 8).
    await expect(homeHeading(reset.page)).toBeVisible({ timeout: 20_000 });
  });

  await test.step('TC_039 Verify the reset link sets a new password that then logs in', async () => {
    const login = new LoginPage(await fresh());
    await login.open();
    await login.logIn(email, newPass);
    await expect(homeHeading(login.page)).toBeVisible();
  });

  await test.step('TC_040 Verify the old password is refused after a reset', async () => {
    const login = new LoginPage(await fresh());
    await login.open();
    await login.logIn(email, password);
    await expect(login.error).toHaveText("That email or password isn't right.");
    await expect(login.page).toHaveURL(/\/login$/);
  });

  await test.step('TC_042 Verify a reset link cannot be used a second time', async () => {
    const again = new ResetPage(await fresh());
    await again.page.goto(reset.link);
    await expect(again.expired).toHaveText('This link has expired or was already used.');
    await expect(again.newLink).toHaveText('Send a new link');
  });
});

// Two more emails and a real 61-minute wait (the expiry is kept by the server, so a browser clock cannot shorten it):
// only on request, with --grep @nightly.
test('Verify a reset link older than 1 hour has expired', { tag: ['@TC_043', '@R_010', '@functional', '@email', '@nightly'] }, async ({ page, browser, baseURL }) => {
  test.skip(!(await inboxUp()), 'no test inbox');
  test.setTimeout(70 * 60_000);
  const email = newEmail();
  const signUp = new SignUpPage(page);
  await signUp.open();
  await signUp.fillAll({ name: 'QA Expiry', phone: '9800000009', email, password: newPassword() });
  await submitUntilSent(signUp.submit, signUp.checkEmailScreen);
  await page.goto(linkIn(await waitForEmail(email, /confirm/i), /\/auth\/v1\/verify/));
  await expect(homeHeading(page)).toBeVisible();

  const forgot = new ForgotPage(await (await browser.newContext({ baseURL })).newPage());
  await forgot.open();
  await forgot.email.fill(email);
  await submitUntilSent(forgot.submit, forgot.notice);
  const link = linkIn(await waitForEmail(email, /reset/i), /\/auth\/v1\/verify/);

  // The link must be older than 1 hour: poll the clock, so the test waits for a time and not for a sleep.
  const sent = Date.now();
  await expect.poll(() => Date.now() - sent, { timeout: 62 * 60_000, intervals: [60_000] }).toBeGreaterThan(61 * 60_000);
  const late = new ResetPage(await (await browser.newContext({ baseURL })).newPage());
  await late.page.goto(link);
  await expect(late.expired).toHaveText('This link has expired or was already used.');
});

// The first month of a new landlord, in one go: sign up, building, tenant, invoice, payment, log out and log in again.
// This is the flow of the showcase recording. Whether it is easy enough is for the Product Owner; a test cannot tell.
// Made-up account (example.com address, one-time password), so it is recorded; no trace, which would hold the password.
// It sends one email (the confirmation) and leaves one account in the QA database, because the app cannot delete one.
import { test, expect } from '../../support/test';
import { AccountPage, LoginPage, SignUpPage } from '../../pages/auth';
import { AddBuildingPage, AddTenantPage, BillingPage, BuildingPage, BuildingsPage, HomePage, InvoiceSheetPage, PaymentPage, TenantsPage } from '../../pages/rent';
import { newEmail, newPassword, removeBuilding } from '../../support/data';
import { inboxUp, linkIn, waitForEmail } from '../../support/email';
import { submitUntilSent } from '../../support/send';

test.use({ trace: 'off' });

const SERVER = { timeout: 20_000 };

test('Verify a new landlord can go from sign up to the first payment', { tag: ['@TC_121', '@R_052', '@acceptance', '@email'] }, async ({ page, cleanup }) => {
  test.skip(!(await inboxUp()), 'no test inbox');
  test.setTimeout(300_000); // one email, up to a minute, and eight screens
  const landlord = 'Asha Landlord', house = 'Lotus House', tenant = 'Bikash Tenant', email = newEmail(), password = newPassword();
  const signUp = new SignUpPage(page), login = new LoginPage(page), home = new HomePage(page), building = new BuildingPage(page), billing = new BillingPage(page);
  const menu = (name: string) => page.getByRole('link', { name, exact: true }).filter({ visible: true }).first();

  // Sign up, then open the link in the email.
  await signUp.open();
  await signUp.fillAll({ name: landlord, phone: '9800000021', email, password });
  await submitUntilSent(signUp.submit, signUp.checkEmailScreen);
  await page.goto(linkIn(await waitForEmail(email, /confirm/i), /\/auth\/v1\/verify/));

  // Expected: Home opens, with the setup steps.
  await expect(home.title).toBeVisible(SERVER);
  await expect(page.getByTestId('home-setup')).toBeVisible(SERVER);

  // Add the first building, and a tenant in its unit.
  cleanup(() => removeBuilding(page, house));
  await page.getByRole('link', { name: 'Add your first building' }).click();
  const form = new AddBuildingPage(page);
  await form.fill(house, [['Ground floor', '20000']]);
  await form.next.click();
  await form.save.click();
  await expect(building.title).toHaveText(house, SERVER);
  await menu('Tenants').click();
  await new TenantsPage(page).add.click();
  const person = new AddTenantPage(page);
  await person.name.fill(tenant);
  await person.unit('Ground floor').check();
  await person.save.click();
  await expect(new TenantsPage(page).row(tenant)).toContainText('Ground floor', SERVER);
  await expect(person.save).toHaveCount(0, SERVER); // the form has closed: the save is finished

  // Finish last month, which has nobody to bill; then bill this month.
  await menu('Buildings').click();
  await new BuildingsPage(page).row(house).click();
  const lastMonth = (await building.billing.textContent(SERVER))!;
  await building.billing.click();
  await billing.finish.click(SERVER);
  await expect(billing.finished).toBeVisible(SERVER);
  await page.getByRole('button', { name: 'Back to rent book' }).click();
  await expect(building.billing).not.toHaveText(lastMonth, SERVER);
  await building.billing.click();
  await billing.create.click(SERVER);
  await expect(billing.finished).toBeVisible(SERVER);
  await billing.row(tenant).click();

  // Expected: the invoice shows the landlord's name and "Rs 20,000".
  const invoice = new InvoiceSheetPage(page);
  await expect(invoice.landlord).toHaveText(landlord, SERVER);
  await expect(invoice.tenant).toHaveText(tenant);
  await expect(invoice.total).toContainText('Rs 20,000');

  // Expected: Home shows Rs 20,000 to collect before the payment, and "Nobody owes you anything." after it.
  await menu('Home').click();
  await expect(home.total).toHaveText('Rs 20,000', SERVER);
  await home.recordPayment.click();
  await page.getByTestId(/^record-payment-tenant-row-/).filter({ hasText: tenant }).click();
  const payment = new PaymentPage(page);
  await expect(payment.amount).toHaveValue(/^20,?000$/, SERVER);
  await payment.save.click();
  await expect(payment.save).toHaveCount(0, SERVER); // saved: the app has gone back to Home
  await expect(home.nothingOwed).toHaveText('Nobody owes you anything.', SERVER);

  // Expected: after log out, the wrong password is refused, and the right one opens Home.
  await menu('Account').click();
  await new AccountPage(page).logOut.click();
  await expect(login.title).toHaveText('Welcome back', SERVER);
  await login.logIn(email, newPassword());
  await expect(login.error).toHaveText("That email or password isn't right.", SERVER);
  await login.logIn(email, password);
  await expect(home.title).toBeVisible(SERVER);
});

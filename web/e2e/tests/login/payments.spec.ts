// Recording payments, and who owes on Home. Each test makes its own building and removes it with its payments.
import type { Page } from '@playwright/test';
import { test, expect, landlord, otherLandlord, signedIn } from '../../support/test';
import { HomePage, InvoiceSheetPage, PaymentPage, TenantPage } from '../../pages/rent';
import { makeHouse, todayInNepal } from '../../support/data';
import { expectAccessible, expectFast, expectFits, expectSameLayoutAsChromium, expectTapTargets } from '../../support/checks';

test.use({ storageState: signedIn(landlord) });

const SERVER = { timeout: 20_000 }; // the QA server is remote
const OWES = { units: { 'Ground floor': 20000 }, tenants: [{ unit: 'Ground floor' }], bill: ['last' as const] }; // Rs 20,000 for last month

// Saves and waits until the app goes back to Home, as it does after a payment. A wide screen shows Home beside the form
// all the time, so the sign is that the form has closed.
async function backHome(page: Page) {
  await expect(new PaymentPage(page).save).toHaveCount(0, SERVER);
  await expect(new HomePage(page).title).toBeVisible();
}
async function saveAndGoHome(page: Page) {
  await new PaymentPage(page).save.click();
  await backHome(page);
}

test('Verify a full payment is one tap and the tenant then owes nothing', { tag: ['@TC_105', '@R_046', '@R_047', '@functional', '@smoke'] }, async ({ page, cleanup }) => {
  const house = await makeHouse(page, cleanup, OWES);
  const [mine] = house.tenants;
  const home = new HomePage(page), payment = new PaymentPage(page), tenant = new TenantPage(page);
  await home.open();
  await home.owingRow(mine.name).click(SERVER);

  // Expected: the amount is already 20,000, the date is today in Nepal, and the line says that it clears last month.
  await expect(payment.amount).toHaveValue(/^20,?000$/, SERVER);
  await expect(payment.date).toContainText(`· ${todayInNepal()}`);
  await expect(payment.note).toHaveText(`Clears ${house.months.last.name}.`);
  await saveAndGoHome(page);

  // Expected: Home no longer shows the tenant under Who owes.
  await expect(home.total).toBeVisible(SERVER);
  await expect(home.owingRow(mine.name)).toHaveCount(0);

  // Expected: the tenant's page shows "Owes" with "Rs 0", and a payment of "Rs 20,000".
  await tenant.open(mine.id);
  await expect(tenant.owes).toContainText('Owes', SERVER);
  await expect(tenant.owes).toContainText(/Rs 0$/);
  await expect(tenant.payments).toHaveCount(1);
  await expect(tenant.payments).toContainText('Rs 20,000');
});

test('Verify a part payment clears the oldest month first', { tag: ['@TC_106', '@R_047', '@functional'] }, async ({ page, cleanup }) => {
  const house = await makeHouse(page, cleanup, { ...OWES, bill: ['last', 'now'] });
  const { last, now } = house.months;
  const payment = new PaymentPage(page), tenant = new TenantPage(page);
  await payment.open(house.tenants[0].id);
  await expect(payment.owes).toHaveText('Rs 40,000', SERVER);
  await payment.amount.fill('25000');

  // Expected: the line says what the payment clears and what stays due.
  await expect(payment.note).toHaveText(`Clears ${last.name}. Rs 15,000 of ${now.name} stays due.`);
  await saveAndGoHome(page);

  // Expected: the tenant "Owes" "Rs 15,000"; last month shows as paid, and this month as part paid.
  await tenant.open(house.tenants[0].id);
  await expect(tenant.owes).toContainText('Owes', SERVER);
  await expect(tenant.owes).toContainText('Rs 15,000');
  await expect(tenant.month(last.name)).toContainText('✓ Paid');
  await expect(tenant.month(now.name)).toContainText('Rs 5,000 paid of Rs 20,000');
});

test('Verify money above what is owed pays the next month and holds the rest', { tag: ['@TC_107', '@R_048', '@functional'] }, async ({ page, cleanup }) => {
  const house = await makeHouse(page, cleanup, OWES);
  const [mine] = house.tenants;
  const { last, now, next } = house.months;
  const payment = new PaymentPage(page), tenant = new TenantPage(page), home = new HomePage(page);
  await payment.open(mine.id);
  await expect(payment.owes).toHaveText('Rs 20,000', SERVER);
  await payment.amount.fill('45000');

  // Expected: the line says that it clears last month, pays this month's rent, and holds Rs 5,000 towards next month.
  await expect(payment.note).toHaveText(`Clears ${last.name} and pays ${now.name} rent. Rs 5,000 is held towards ${next.name}.`);
  await saveAndGoHome(page);

  // Expected: Home shows the tenant under "Paid ahead".
  await expect(home.ahead.getByRole('heading', { name: 'Paid ahead' })).toBeVisible(SERVER);
  await expect(home.aheadRow(mine.name)).toBeVisible();

  // Expected: the tenant "Owes" "Rs 0", and "Paid ahead" is "Rs 25,000".
  await tenant.open(mine.id);
  await expect(tenant.owes).toContainText('Owes', SERVER);
  await expect(tenant.owes).toContainText(/Rs 0$/);
  await expect(tenant.ahead).toContainText('Rs 25,000');
});

test('Verify Home shows who owes, the biggest amount first, and the total', { tag: ['@TC_108', '@R_049', '@functional'] }, async ({ page, cleanup }) => {
  const house = await makeHouse(page, cleanup, { units: { 'Ground floor': 20000, 'First floor': 35000 }, tenants: [{ unit: 'Ground floor' }, { unit: 'First floor' }], bill: ['last'] });
  const [small, big] = house.tenants;
  const home = new HomePage(page);
  await home.open();

  // Expected: both tenants are under "Who owes", each with the amount and the month.
  await expect(home.owing.getByRole('heading', { name: 'Who owes' })).toBeVisible(SERVER);
  await expect(home.owingRow(small.name)).toContainText('Rs 20,000');
  await expect(home.owingRow(small.name)).toContainText(house.months.last.name);
  await expect(home.owingRow(big.name)).toContainText('Rs 35,000');
  await expect(home.owingRow(big.name)).toContainText(house.months.last.name);

  // Expected: the biggest amount comes first, and "Still to collect" is the sum of the list (other tests add to it, so
  // the list and the total are read at the same moment).
  await expect(page.getByText('Still to collect')).toBeVisible();
  const { names, amounts, total } = await page.evaluate(() => {
    const paisa = (el: Element | null) => Math.round(Number(el!.textContent!.replace(/[^\d.]/g, '')) * 100);
    const all = [...document.querySelectorAll('[data-testid^="home-owing-row-"]')];
    return { names: all.map((r) => r.textContent!), amounts: all.map((r) => paisa(r.querySelector('[data-testid^="home-owing-amount-"]'))), total: paisa(document.querySelector('[data-testid="home-total"]')) };
  });
  expect(amounts, 'the biggest amount first').toEqual([...amounts].sort((a, b) => b - a));
  expect(names.findIndex((n) => n.includes(big.name))).toBeLessThan(names.findIndex((n) => n.includes(small.name)));
  expect(total, 'Still to collect is the sum of the list').toBe(amounts.reduce((a, b) => a + b, 0));
});

test('Verify a payment does not change the total of an invoice', { tag: ['@TC_109', '@R_051', '@functional'] }, async ({ page, cleanup }) => {
  const house = await makeHouse(page, cleanup, OWES);
  const [mine] = house.tenants;
  const invoice = new InvoiceSheetPage(page), payment = new PaymentPage(page), tenant = new TenantPage(page);
  await invoice.open(house.invoice(mine));
  await expect(invoice.total).toContainText('Rs 20,000', SERVER);
  await payment.open(mine.id);
  await expect(payment.amount).toHaveValue(/^20,?000$/, SERVER);
  await saveAndGoHome(page);
  await tenant.open(mine.id);
  await expect(tenant.owes).toContainText(/Rs 0$/, SERVER); // the payment is in

  // Expected: "Total to pay" is still "Rs 20,000".
  await invoice.open(house.invoice(mine));
  await expect(invoice.total).toContainText('Total to pay', SERVER);
  await expect(invoice.total).toContainText('Rs 20,000');
});

test('Verify a payment is not saved when the amount is not usable', { tag: ['@TC_110', '@R_046', '@R_027', '@functional'] }, async ({ page, cleanup }) => {
  const house = await makeHouse(page, cleanup, OWES);
  const payment = new PaymentPage(page), tenant = new TenantPage(page);
  await payment.open(house.tenants[0].id);
  await expect(payment.save).toBeEnabled(SERVER);

  // Expected: the message is shown for each wrong amount, and Save payment cannot be selected, also when it is empty.
  for (const amount of ['abc', '0', '-5', '12.345']) {
    await payment.amount.fill(amount);
    await expect(payment.amountError).toContainText('Enter an amount like 62,000');
    await expect(payment.save).toBeDisabled();
  }
  await payment.amount.clear();
  await expect(payment.save).toBeDisabled();

  // Expected: the tenant still owes Rs 20,000, and no payment is recorded.
  await tenant.open(house.tenants[0].id);
  await expect(tenant.owes).toContainText('Rs 20,000', SERVER);
  await expect(tenant.payments).toHaveCount(0);
});

test('Verify an amount can be typed the way people write it', { tag: ['@TC_111', '@R_027', '@functional'] }, async ({ page, cleanup }) => {
  const house = await makeHouse(page, cleanup, { ...OWES, units: { 'Ground floor': 200000 } });
  const payment = new PaymentPage(page);
  await payment.open(house.tenants[0].id);
  await expect(payment.owes).toHaveText('Rs 2,00,000', SERVER);

  // Expected: each amount is accepted, and what stays due is right to the paisa.
  for (const [typed, stays] of [['1,25,000', 'Rs 75,000'], ['Rs 62,000', 'Rs 1,38,000'], ['62000.50', 'Rs 1,37,999.50']]) {
    await payment.amount.fill(typed);
    await expect(payment.note).toHaveText(`${stays} of ${house.months.last.name} stays due.`);
    await expect(payment.amountError).toHaveCount(0);
    await expect(payment.save).toBeEnabled();
  }
});

test('Verify a payment is recorded once when Save payment is selected twice', { tag: ['@TC_112', '@R_050', '@functional'] }, async ({ page, cleanup }) => {
  const house = await makeHouse(page, cleanup, OWES);
  const payment = new PaymentPage(page), tenant = new TenantPage(page);
  await payment.open(house.tenants[0].id);
  await expect(payment.save).toBeEnabled(SERVER);
  await payment.amount.fill('5000');
  await payment.save.dblclick();
  await backHome(page);

  // Expected: the tenant has one payment of "Rs 5,000", and owes "Rs 15,000".
  await tenant.open(house.tenants[0].id);
  await expect(tenant.owes).toContainText('Rs 15,000', SERVER);
  await expect(tenant.payments).toHaveCount(1);
  await expect(tenant.payments).toContainText('Rs 5,000');
});

test('Verify trying again after a lost answer does not record the payment twice', { tag: ['@TC_113', '@R_050', '@R_029', '@functional'] }, async ({ page, cleanup }) => {
  const house = await makeHouse(page, cleanup, OWES);
  const payment = new PaymentPage(page), tenant = new TenantPage(page);
  await payment.open(house.tenants[0].id);
  await expect(payment.save).toBeEnabled(SERVER);
  await payment.amount.fill('5000');
  // The server saves the payment, but its answer never arrives; and the app cannot look it up either.
  const server = '**/rest/v1/**', saving = '**/rest/v1/rpc/save_money_change';
  await page.route(server, (r) => r.abort());
  await page.route(saving, async (r) => {
    await r.fetch();
    await r.abort();
  });
  await payment.save.click();

  // Expected: the message is shown, and the amount is still 5000.
  await expect(payment.saveError).toHaveText("Couldn't save. Try again.", SERVER);
  await expect(payment.amount).toHaveValue('5000');

  // Expected: after the second try the tenant has one payment of "Rs 5,000", and owes "Rs 15,000".
  await page.unroute(saving);
  await page.unroute(server);
  await saveAndGoHome(page);
  await tenant.open(house.tenants[0].id);
  await expect(tenant.owes).toContainText('Rs 15,000', SERVER);
  await expect(tenant.payments).toHaveCount(1);
  await expect(tenant.payments).toContainText('Rs 5,000');
});

test('Verify a payment 1 paisa short leaves exactly Rs 0.01 due', { tag: ['@TC_114', '@R_047', '@R_046', '@R_028', '@functional'] }, async ({ page, cleanup }) => {
  const house = await makeHouse(page, cleanup, OWES);
  const payment = new PaymentPage(page), tenant = new TenantPage(page);
  await payment.open(house.tenants[0].id);
  await expect(payment.save).toBeEnabled(SERVER);
  await payment.amount.fill('19999.99');
  await saveAndGoHome(page);

  // Expected: the tenant "Owes" "Rs 0.01", and the payment shows as "Rs 19,999.99".
  await tenant.open(house.tenants[0].id);
  await expect(tenant.owes).toContainText('Owes', SERVER);
  await expect(tenant.owes).toContainText('Rs 0.01');
  await expect(tenant.payments).toContainText('Rs 19,999.99');
});

test('Verify a payment 1 paisa over holds exactly Rs 0.01 for the next month', { tag: ['@TC_115', '@R_048', '@R_028', '@functional'] }, async ({ page, cleanup }) => {
  const house = await makeHouse(page, cleanup, OWES);
  const payment = new PaymentPage(page), tenant = new TenantPage(page);
  await payment.open(house.tenants[0].id);
  await expect(payment.save).toBeEnabled(SERVER);
  await payment.amount.fill('20000.01');
  await saveAndGoHome(page);

  // Expected: the tenant "Owes" "Rs 0", and "Paid ahead" is "Rs 0.01".
  await tenant.open(house.tenants[0].id);
  await expect(tenant.owes).toContainText('Owes', SERVER);
  await expect(tenant.owes).toContainText(/Rs 0$/);
  await expect(tenant.ahead).toContainText('Paid ahead');
  await expect(tenant.ahead).toContainText('Rs 0.01');
});

test('Verify the Record payment page fits a 375 px wide screen', { tag: ['@TC_116', '@R_046', '@ui'] }, async ({ page, cleanup }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  const house = await makeHouse(page, cleanup, OWES);
  const payment = new PaymentPage(page);
  await payment.open(house.tenants[0].id);
  await expect(payment.save).toBeEnabled(SERVER);
  await payment.date.scrollIntoViewIfNeeded();

  // Expected: no sideways scroll, everything fully on the screen, no text over other text.
  await expectFits(page);
});

test('Verify a payment can be recorded in Chromium, Firefox and WebKit', { tag: ['@TC_117', '@R_046', '@compatibility'] }, async ({ page, cleanup, playwright }) => {
  const house = await makeHouse(page, cleanup, OWES);
  const payment = new PaymentPage(page), tenant = new TenantPage(page);
  await payment.open(house.tenants[0].id);

  // Expected: the layout of Record payment is the same in each browser, and the tenant owes "Rs 0" after the payment.
  await expectSameLayoutAsChromium(page, playwright, (p: Page) => expect(new PaymentPage(p).save).toBeEnabled(SERVER));
  await saveAndGoHome(page);
  await tenant.open(house.tenants[0].id);
  await expect(tenant.owes).toContainText(/Rs 0$/, SERVER);
});

test('Verify the Record payment page has no serious accessibility problems and 44 px tap targets', { tag: ['@TC_118', '@R_046', '@accessibility'] }, async ({ page, cleanup }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  const house = await makeHouse(page, cleanup, OWES);
  const payment = new PaymentPage(page);
  await payment.open(house.tenants[0].id);
  await expect(payment.save).toBeEnabled(SERVER);

  // Expected: no serious or critical problem; every link and button is at least 44 x 44 px, except links inside a sentence.
  await expectAccessible(page, ['serious', 'critical']);
  await expectTapTargets(page);
});

test('Verify the Record payment page opens within 3 seconds on a phone', { tag: ['@TC_119', '@R_046', '@performance'] }, async ({ page, cleanup, browser }, info) => {
  const house = await makeHouse(page, cleanup, OWES);
  const context = await browser.newContext({ storageState: signedIn(landlord), viewport: { width: 375, height: 812 } }); // the cache is empty
  const fresh = await context.newPage();
  await new PaymentPage(fresh).open(house.tenants[0].id);
  await expect(new PaymentPage(fresh).owes).toHaveText('Rs 20,000');

  // Expected: the page is fully shown within 3 seconds (its largest content painted, and loaded).
  await expectFast(fresh, info, { lcp: 3000, load: 3000 });
  await context.close();
});

test("Verify a landlord cannot record a payment for another landlord's tenant", { tag: ['@TC_120', '@R_030', '@security'] }, async ({ page, cleanup, browser }) => {
  const house = await makeHouse(page, cleanup, OWES);
  const [mine] = house.tenants;
  await new PaymentPage(page).open(mine.id);
  await expect(new PaymentPage(page).save).toBeEnabled(SERVER); // the address is right: its owner can use it

  // Expected: landlord B does not see the tenant or what they owe, and cannot select Save payment.
  const other = await (await browser.newContext({ storageState: signedIn(otherLandlord) })).newPage();
  const payment = new PaymentPage(other);
  await payment.open(mine.id);
  await expect(payment.loadError).toBeVisible(SERVER);
  await expect(other.getByText(mine.name)).toHaveCount(0);
  await expect(payment.owes).toHaveCount(0);
  await expect(payment.save).toBeDisabled();
  await other.context().close();

  // Expected: the tenant still owes "Rs 20,000".
  await new TenantPage(page).open(mine.id);
  await expect(new TenantPage(page).owes).toContainText('Rs 20,000', SERVER);
});

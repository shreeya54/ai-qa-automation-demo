// Creating the invoices of a month, and the invoice itself. Each test makes its own building and removes it with its invoices.
import type { Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { test, expect, landlord, otherLandlord, signedIn } from '../../support/test';
import { BillingPage, BuildingPage, InvoiceSheetPage, TenantPage } from '../../pages/rent';
import { makeHouse, todayInNepal, unique } from '../../support/data';
import { expectAccessible, expectFast, expectFits, expectSameLayoutAsChromium, expectTapTargets } from '../../support/checks';

test.use({ storageState: signedIn(landlord) });

const SERVER = { timeout: 20_000 }; // the QA server is remote, and billing a month is several calls
const ONE = { units: { 'Ground floor': 20000 }, tenants: [{ unit: 'Ground floor' }] };
const TWO = { units: { 'Ground floor': 20000, 'First floor': 25000 }, tenants: [{ unit: 'Ground floor' }, { unit: 'First floor' }] };

test('Verify one tap creates the invoices of every tenant in the building', { tag: ['@TC_089', '@R_038', '@R_039', '@functional', '@smoke'] }, async ({ page, cleanup }) => {
  const house = await makeHouse(page, cleanup, TWO);
  const [first, second] = house.tenants;
  const building = new BuildingPage(page), billing = new BillingPage(page);
  await building.open(house.id);
  await expect(building.billing).toHaveText(`Start ${house.months.last.name} billing`, SERVER);
  await building.billing.click();

  // Expected: before the tap both tenants show "Ready to create".
  await expect(billing.row(first.name)).toContainText('Ready to create', SERVER);
  await expect(billing.row(second.name)).toContainText('Ready to create');
  await billing.create.click();

  // Expected: after it the list shows Rs 20,000 and Rs 25,000, and the month is finished.
  await expect(billing.row(first.name)).toContainText('Rs 20,000', SERVER);
  await expect(billing.row(second.name)).toContainText('Rs 25,000');
  await expect(billing.finished).toHaveText(`${house.months.last.name} billing is finished.`);
});

test('Verify an invoice shows the right tenant, unit, month, lines and total', { tag: ['@TC_090', '@R_041', '@R_038', '@functional'] }, async ({ page, cleanup }) => {
  const house = await makeHouse(page, cleanup, { ...ONE, charges: { Internet: 1000 } });
  const [tenant] = house.tenants;
  const billing = new BillingPage(page), invoice = new InvoiceSheetPage(page);
  await billing.open(house.id, house.months.last);
  await billing.create.click(SERVER);
  await expect(billing.finished).toBeVisible(SERVER);
  await billing.row(tenant.name).click();

  // Expected: the tenant, "Ground floor" and the building.
  await expect(invoice.tenant).toHaveText(tenant.name, SERVER);
  await expect(invoice.building).toContainText('Ground floor');
  await expect(invoice.building).toContainText(house.name);
  // Expected: a number, today's date in both calendars, and last month as the billing month.
  await expect(invoice.number).toHaveText(/^No\. \d{4,}$/);
  await expect(invoice.date).toHaveText(new RegExp(`^\\d{1,2} \\p{L}+ \\d{4} · ${todayInNepal()}$`, 'u'));
  await expect(invoice.month).toHaveText(house.months.last.label);
  // Expected: the lines "Rent" with 20,000 and "Internet" with 1,000, and "Total to pay" is "Rs 21,000".
  await expect(invoice.lines).toHaveCount(2);
  await expect(invoice.lines.filter({ hasText: 'Rent' })).toContainText('20,000');
  await expect(invoice.lines.filter({ hasText: 'Internet' })).toContainText('1,000');
  await expect(invoice.total).toContainText('Total to pay');
  await expect(invoice.total).toContainText('Rs 21,000');
});

test('Verify unpaid rent shows as previous due on the next invoice', { tag: ['@TC_091', '@R_043', '@functional'] }, async ({ page, cleanup }) => {
  const house = await makeHouse(page, cleanup, { ...ONE, bill: ['last'] });
  const building = new BuildingPage(page), billing = new BillingPage(page), invoice = new InvoiceSheetPage(page);
  await building.open(house.id);
  await expect(building.billing).toHaveText(`Start ${house.months.now.name} billing`, SERVER);
  await building.billing.click();
  await billing.create.click(SERVER);
  await expect(billing.finished).toBeVisible(SERVER);
  await billing.row(house.tenants[0].name).click();

  // Expected: "This month" is 20,000, "Previous due" names last month with 20,000, and "Total to pay" is "Rs 40,000".
  await expect(invoice.month).toHaveText(house.months.now.label, SERVER);
  await expect(invoice.thisMonth).toContainText('This month');
  await expect(invoice.thisMonth).toContainText('20,000');
  await expect(invoice.previousDue).toContainText('Previous due');
  await expect(invoice.previousDue).toContainText(house.months.last.name);
  await expect(invoice.previousDue).toContainText('20,000');
  await expect(invoice.total).toContainText('Total to pay');
  await expect(invoice.total).toContainText('Rs 40,000');
});

test('Verify tenants who pay before and after the month are billed for the right month', { tag: ['@TC_092', '@R_042', '@functional'] }, async ({ page, cleanup }) => {
  const house = await makeHouse(page, cleanup, { units: TWO.units, tenants: [{ unit: 'Ground floor', timing: 'after' }, { unit: 'First floor', timing: 'before' }] });
  const [after, before] = house.tenants;
  const billing = new BillingPage(page), invoice = new InvoiceSheetPage(page);
  await billing.open(house.id, house.months.last);
  await billing.create.click(SERVER);
  await expect(billing.finished).toBeVisible(SERVER);

  // Expected: the tenant who pays after the month is billed for last month.
  await billing.row(after.name).click();
  await expect(invoice.tenant).toHaveText(after.name, SERVER);
  await expect(invoice.month).toHaveText(house.months.last.label);
  await expect(invoice.total).toContainText('Rs 20,000');

  // Expected: the tenant who pays before the month is billed for this month.
  await billing.open(house.id, house.months.last);
  await billing.row(before.name).click(SERVER);
  await expect(invoice.tenant).toHaveText(before.name, SERVER);
  await expect(invoice.month).toHaveText(house.months.now.label);
  await expect(invoice.total).toContainText('Rs 25,000');
});

test('Verify invoice numbers run in sequence', { tag: ['@TC_093', '@R_044', '@functional'] }, async ({ page, cleanup }) => {
  const house = await makeHouse(page, cleanup, TWO);
  const billing = new BillingPage(page), invoice = new InvoiceSheetPage(page);
  await billing.open(house.id, house.months.last);
  await billing.create.click(SERVER);
  await expect(billing.finished).toBeVisible(SERVER);
  const numberOf = async (tenant: string) => {
    await billing.open(house.id, house.months.last);
    await billing.row(tenant).click(SERVER);
    await expect(invoice.tenant).toHaveText(tenant, SERVER);
    return Number((await invoice.number.textContent())!.replace(/\D/g, ''));
  };
  const numbers = [await numberOf(house.tenants[0].name), await numberOf(house.tenants[1].name)];

  // Expected: the two numbers follow each other, with no gap.
  expect(Math.min(...numbers)).toBeGreaterThan(0);
  expect(Math.abs(numbers[0] - numbers[1]), `the numbers ${numbers.join(' and ')}`).toBe(1);
});

test('Verify an invoice can be saved as a PDF and as an image', { tag: ['@TC_094', '@R_045', '@functional'] }, async ({ page, cleanup }) => {
  const house = await makeHouse(page, cleanup, { ...ONE, bill: ['last'] });
  const [tenant] = house.tenants;
  const invoice = new InvoiceSheetPage(page);
  await invoice.open(house.invoice(tenant));
  await expect(invoice.tenant).toHaveText(tenant.name, SERVER);
  await expect(invoice.pdf).toBeEnabled(SERVER); // the files are being made
  await expect(invoice.shared).toHaveCount(0);
  const number = (await invoice.number.textContent())!.replace(/\D/g, '');
  const save = async (button: typeof invoice.pdf) => {
    const [file] = await Promise.all([page.waitForEvent('download'), button.click()]);
    return { name: file.suggestedFilename(), start: readFileSync(await file.path()).subarray(0, 8).toString('latin1') };
  };
  const name = `Invoice-${number}-${tenant.name.replaceAll(' ', '-')}`;

  // Expected: a PDF file and an image file are saved, not empty, with the number and the tenant in their names.
  const pdf = await save(invoice.pdf);
  expect(pdf.name).toBe(`${name}.pdf`);
  expect(pdf.start).toContain('%PDF-');
  const image = await save(invoice.image);
  expect(image.name).toBe(`${name}.png`);
  expect(image.start).toContain('PNG');

  // Expected: the invoice shows "✓ Shared".
  await expect(invoice.shared).toHaveText('✓ Shared', SERVER);
});

test('Verify no invoice is created for a building without tenants', { tag: ['@TC_095', '@R_038', '@functional'] }, async ({ page, cleanup }) => {
  const house = await makeHouse(page, cleanup, { units: ONE.units });
  const building = new BuildingPage(page), billing = new BillingPage(page);
  await building.open(house.id);
  await building.billing.click(SERVER);

  // Expected: a message says that there are no tenants to bill, and Create invoices is not offered.
  await expect(billing.empty).toContainText(/no tenants to bill/i, SERVER);
  await expect(billing.create).toHaveCount(0);
});

test('Verify a later month cannot be billed before the earlier one is finished', { tag: ['@TC_096', '@R_039', '@functional'] }, async ({ page, cleanup }) => {
  const house = await makeHouse(page, cleanup, ONE);
  const building = new BuildingPage(page), billing = new BillingPage(page);
  await building.open(house.id);
  await building.billing.click(SERVER);
  await expect(billing.create).toBeVisible(SERVER); // last month can be billed
  await billing.open(house.id, house.months.now);

  // Expected: a message says to finish the earlier months first, and Create invoices is not offered for this month.
  await expect(billing.blocked).toContainText(/finish the earlier months first/i, SERVER);
  await expect(billing.create).toHaveCount(0);
});

test('Verify a month is not billed twice when Create invoices is selected twice', { tag: ['@TC_097', '@R_040', '@functional'] }, async ({ page, cleanup }) => {
  const house = await makeHouse(page, cleanup, ONE);
  const [mine] = house.tenants;
  const billing = new BillingPage(page), tenant = new TenantPage(page);
  await billing.open(house.id, house.months.last);
  await billing.create.dblclick(SERVER);
  await expect(billing.finished).toBeVisible(SERVER);

  // Expected: Create invoices is not offered again for that month.
  await billing.open(house.id, house.months.last);
  await expect(billing.row(mine.name)).toContainText('Rs 20,000', SERVER);
  await expect(billing.create).toHaveCount(0);

  // Expected: the tenant has one invoice for last month, and owes the rent once.
  await tenant.open(mine.id);
  await expect(tenant.owes).toContainText('Rs 20,000', SERVER);
  await expect(tenant.months).toHaveCount(1);
  await expect(tenant.month(house.months.last.name)).toBeVisible();
});

test('Verify each month billed gives the tenant one invoice', { tag: ['@TC_098', '@R_040', '@functional'] }, async ({ page, cleanup }) => {
  const house = await makeHouse(page, cleanup, ONE);
  const [mine] = house.tenants;
  const billing = new BillingPage(page), tenant = new TenantPage(page);
  for (const month of [house.months.last, house.months.now]) {
    await billing.open(house.id, month);
    await billing.create.click(SERVER);
    await expect(billing.finished).toHaveText(`${month.name} billing is finished.`, SERVER);
  }

  // Expected: the tenant has two invoices, one for last month and one for this month.
  await tenant.open(mine.id);
  await expect(tenant.months).toHaveCount(2, SERVER);
  await expect(tenant.month(house.months.last.name)).toHaveCount(1);
  await expect(tenant.month(house.months.now.name)).toHaveCount(1);
});

test('Verify a 60-character name and a total of Rs 1,25,00,000 fit on the invoice', { tag: ['@TC_099', '@R_041', '@functional'] }, async ({ page, cleanup }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  const name = `${unique('Laxmi')} Bahadur Shrestha Tamang Gurung Rai Limbu Magar Thapa`.slice(0, 60);
  expect(name).toHaveLength(60);
  const house = await makeHouse(page, cleanup, { units: { 'Ground floor': 12500000 }, tenants: [{ unit: 'Ground floor', name }], bill: ['last'] });
  const invoice = new InvoiceSheetPage(page);
  await invoice.open(house.invoice(house.tenants[0]));

  // Expected: the whole name is shown, and "Total to pay" is "Rs 1,25,00,000".
  await expect(invoice.tenant).toHaveText(name, SERVER);
  await expect(invoice.total).toContainText('Total to pay');
  await expect(invoice.total).toContainText('Rs 1,25,00,000');

  // Expected: nothing is cut off or runs out of the invoice, and the invoice fits the screen.
  const out = await invoice.sheet.evaluate((sheet) => {
    const box = sheet.getBoundingClientRect();
    return [...sheet.querySelectorAll('*')]
      .filter((el) => { const r = el.getBoundingClientRect(); return r.right > box.right + 1 || r.left < box.left - 1 || (el.clientWidth > 0 && el.scrollWidth > el.clientWidth + 1); })
      .map((el) => el.textContent);
  });
  expect(out, 'parts that run out of the invoice').toEqual([]);
  await expect(invoice.sheet).toBeInViewport();
  await expectFits(page);
});

test('Verify the billing list and the invoice fit a 375 px wide screen', { tag: ['@TC_100', '@R_038', '@R_041', '@ui'] }, async ({ page, cleanup }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  const house = await makeHouse(page, cleanup, { ...ONE, bill: ['last'] });
  const [tenant] = house.tenants;
  const billing = new BillingPage(page), invoice = new InvoiceSheetPage(page);

  // Expected, on both pages: no sideways scroll, everything fully on the screen, no text over other text.
  await billing.open(house.id, house.months.last);
  await billing.row(tenant.name).scrollIntoViewIfNeeded(SERVER);
  await expectFits(page);
  await billing.row(tenant.name).click();
  await expect(invoice.pdf).toBeEnabled(SERVER);
  await invoice.total.scrollIntoViewIfNeeded();
  await expectFits(page);
});

test('Verify invoices can be created in Chromium, Firefox and WebKit', { tag: ['@TC_101', '@R_038', '@compatibility'] }, async ({ page, cleanup, playwright }) => {
  const house = await makeHouse(page, cleanup, ONE);
  const [tenant] = house.tenants;
  const billing = new BillingPage(page), invoice = new InvoiceSheetPage(page);
  await new BuildingPage(page).open(house.id);
  await new BuildingPage(page).billing.click(SERVER);
  await billing.create.click(SERVER);
  await expect(billing.finished).toBeVisible(SERVER);
  await billing.row(tenant.name).click();

  // Expected: the invoice opens in each browser, with the same total and the same layout.
  await expect(invoice.tenant).toHaveText(tenant.name, SERVER);
  await expect(invoice.total).toContainText('Rs 20,000');
  await expectSameLayoutAsChromium(page, playwright, (p: Page) => expect(new InvoiceSheetPage(p).pdf).toBeEnabled(SERVER));
});

test('Verify the invoice page has no serious accessibility problems and 44 px tap targets', { tag: ['@TC_102', '@R_041', '@accessibility'] }, async ({ page, cleanup }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  const house = await makeHouse(page, cleanup, { ...ONE, bill: ['last'] });
  const invoice = new InvoiceSheetPage(page);
  await invoice.open(house.invoice(house.tenants[0]));
  await expect(invoice.pdf).toBeEnabled(SERVER);

  // Expected: no serious or critical problem; every link and button is at least 44 x 44 px, except links inside a sentence.
  await expectAccessible(page, ['serious', 'critical']);
  await expectTapTargets(page);
});

test('Verify an invoice opens within 3 seconds on a phone', { tag: ['@TC_103', '@R_041', '@performance'] }, async ({ page, cleanup, browser }, info) => {
  const house = await makeHouse(page, cleanup, { ...ONE, bill: ['last'] });
  const context = await browser.newContext({ storageState: signedIn(landlord), viewport: { width: 375, height: 812 } }); // the cache is empty
  const fresh = await context.newPage();
  await new InvoiceSheetPage(fresh).open(house.invoice(house.tenants[0]));
  await expect(new InvoiceSheetPage(fresh).total).toContainText('Rs 20,000');

  // Expected: the invoice is fully shown within 3 seconds (its largest content painted, and loaded).
  await expectFast(fresh, info, { lcp: 3000, load: 3000 });
  await context.close();
});

test("Verify a landlord cannot open another landlord's invoice", { tag: ['@TC_104', '@R_030', '@security'] }, async ({ page, cleanup, browser }) => {
  const house = await makeHouse(page, cleanup, { ...ONE, bill: ['last'] });
  const [mine] = house.tenants;
  await new InvoiceSheetPage(page).open(house.invoice(mine));
  await expect(new InvoiceSheetPage(page).tenant).toHaveText(mine.name, SERVER); // the address is right: its owner can open it

  // Expected: landlord B does not see the tenant, the lines or the total of the invoice.
  const other = await (await browser.newContext({ storageState: signedIn(otherLandlord) })).newPage();
  const invoice = new InvoiceSheetPage(other);
  await invoice.open(house.invoice(mine));
  await expect(invoice.loadError).toBeVisible(SERVER);
  await expect(invoice.sheet).toHaveCount(0);
  await expect(other.getByText(mine.name)).toHaveCount(0);
  await expect(other.getByText('20,000')).toHaveCount(0);
  await other.context().close();
});

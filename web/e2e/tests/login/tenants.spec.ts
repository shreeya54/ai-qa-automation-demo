// Adding and finding tenants. Each test makes its own building and removes it with its tenants.
import type { Page } from '@playwright/test';
import { randomInt } from 'node:crypto';
import { test, expect, landlord, otherLandlord, signedIn } from '../../support/test';
import { AddTenantPage, BuildingPage, HomePage, TenantPage, TenantsPage } from '../../pages/rent';
import { makeHouse, todayInNepal, unique } from '../../support/data';
import { expectAccessible, expectFast, expectFits, expectSameLayoutAsChromium, expectTapTargets } from '../../support/checks';

test.use({ storageState: signedIn(landlord) });

const SERVER = { timeout: 20_000 }; // the QA server is remote, and saving a tenant is several calls
const ONE = { units: { 'Ground floor': 20000 } };
const TWO = { units: { 'Ground floor': 20000, 'First floor': 25000 } };

test('Verify a landlord can add a tenant to a vacant unit', { tag: ['@TC_070', '@R_031', '@R_033', '@functional', '@smoke'] }, async ({ page, cleanup }) => {
  await makeHouse(page, cleanup, ONE); // another building, so the form asks which one
  const house = await makeHouse(page, cleanup, ONE);
  const name = unique('Bikash Tamang');
  const tenants = new TenantsPage(page), form = new AddTenantPage(page), tenant = new TenantPage(page), building = new BuildingPage(page);
  await tenants.open();
  await tenants.add.click();
  await form.building.selectOption({ label: house.name });
  await form.name.fill(name);
  await form.phone.fill('9800000011');
  await form.unit('Ground floor').check();
  await form.deposit.fill('40000');
  await form.save.click();

  // Expected: Tenants shows the new tenant with the building and "Ground floor".
  await expect(tenants.row(name)).toContainText(house.name, SERVER);
  await expect(tenants.row(name)).toContainText('Ground floor');

  // Expected: the tenant's page shows the phone number and "Deposit held" with Rs 40,000.
  await expect(form.save).toHaveCount(0, SERVER); // the form has closed: the save is finished
  await tenants.row(name).click();
  await expect(tenant.title).toHaveText(name);
  await expect(tenant.phone).toContainText('9800000011');
  await expect(tenant.deposit).toContainText('Deposit held');
  await expect(tenant.deposit).toContainText('Rs 40,000');

  // Expected: Units shows the tenant's name on "Ground floor", and not "Vacant".
  await building.open(house.id);
  await building.tab('Units').click();
  await expect(building.units).toContainText('Ground floor');
  await expect(building.units).toContainText(name);
  await expect(building.units).not.toContainText('Vacant');
});

test('Verify one tenant can rent two units of a building', { tag: ['@TC_071', '@R_031', '@functional'] }, async ({ page, cleanup }) => {
  const house = await makeHouse(page, cleanup, TWO);
  const name = unique('Two Floors');
  const tenants = new TenantsPage(page), form = new AddTenantPage(page), building = new BuildingPage(page);
  await form.open(house.id);
  await form.name.fill(name);
  await form.unit('Ground floor').check();
  await form.unit('First floor').check();
  await form.save.click();

  // Expected: Tenants shows the tenant once, with both units; Units shows the name on both.
  await expect(tenants.row(name)).toHaveCount(1, SERVER);
  await expect(tenants.row(name)).toContainText('Ground floor');
  await expect(tenants.row(name)).toContainText('First floor');
  await building.open(house.id);
  await building.tab('Units').click();
  await expect(building.units.filter({ hasText: 'Ground floor' })).toContainText(name);
  await expect(building.units.filter({ hasText: 'First floor' })).toContainText(name);
});

test('Verify money a new tenant already owes shows as owed', { tag: ['@TC_072', '@R_034', '@functional'] }, async ({ page, cleanup }) => {
  const house = await makeHouse(page, cleanup, ONE);
  const name = unique('Owes Already');
  const form = new AddTenantPage(page), home = new HomePage(page);
  await form.open(house.id);
  await form.name.fill(name);
  await form.unit('Ground floor').check();
  await form.more.click();
  await form.openingDue.fill('5000');
  await form.save.click();

  // Expected: Tenants shows "Owes Rs 5,000" for the tenant.
  await expect(new TenantsPage(page).row(name)).toContainText('Owes Rs 5,000', SERVER);

  // Expected: Home shows the tenant under "Who owes", with "Opening due" and Rs 5,000.
  await home.open();
  await expect(home.owing.getByRole('heading', { name: 'Who owes' })).toBeVisible(SERVER);
  await expect(home.owingRow(name)).toContainText('Opening due');
  await expect(home.owingRow(name)).toContainText('Rs 5,000');
});

test('Verify money a new tenant already paid shows as paid ahead', { tag: ['@TC_073', '@R_034', '@functional'] }, async ({ page, cleanup }) => {
  const house = await makeHouse(page, cleanup, ONE);
  const name = unique('Paid Already');
  const form = new AddTenantPage(page), tenants = new TenantsPage(page), tenant = new TenantPage(page);
  await form.open(house.id);
  await form.name.fill(name);
  await form.unit('Ground floor').check();
  await form.more.click();
  await form.paidUpTo.selectOption({ label: house.months.next.label });
  await form.save.click();

  // Expected: Tenants shows that the tenant is paid to next month.
  await expect(tenants.row(name)).toContainText(`Paid to ${house.months.next.name}`, SERVER);

  // Expected: "Paid ahead" is Rs 40,000, the rent of this month and next month.
  await expect(form.save).toHaveCount(0, SERVER); // the form has closed: the save is finished
  await tenants.row(name).click();
  await expect(tenant.ahead).toContainText('Paid ahead');
  await expect(tenant.ahead).toContainText('Rs 40,000');
});

test('Verify the move-in date is picked in the Nepali calendar and shows both dates', { tag: ['@TC_074', '@R_037', '@functional'] }, async ({ page, cleanup }) => {
  const house = await makeHouse(page, cleanup, ONE);
  const form = new AddTenantPage(page);
  await form.open(house.id);

  // Expected: Moved in starts with today's date in Nepal.
  await expect(form.movedIn).toContainText(`· ${todayInNepal()}`);

  // Expected: 19 Kartik 2083, picked in the Nepali calendar, shows as "19 Kartik 2083 · 5 Nov 2026".
  await form.pickMovedIn('Kartik 2083', 19);
  await expect(form.movedIn).toHaveText('19 Kartik 2083 · 5 Nov 2026');
});

test('Verify a tenant can be found by name, phone and unit', { tag: ['@TC_075', '@R_036', '@functional'] }, async ({ page, cleanup }) => {
  const phone = () => `98${randomInt(10_000_000, 99_999_999)}`;
  const [unitA, unitB] = [unique('Flat'), unique('Shop')];
  const house = await makeHouse(page, cleanup, { units: { [unitA]: 20000, [unitB]: 25000 }, tenants: [{ unit: unitA, phone: phone() }, { unit: unitB, phone: phone() }] });
  const [first, second] = house.tenants;
  const tenants = new TenantsPage(page);
  await tenants.open();
  await expect(tenants.row(second.name)).toBeVisible(SERVER);

  // Expected: each search shows the first tenant, and not the second.
  for (const text of [first.name, first.phone, unitA]) {
    await tenants.search.fill(text);
    await expect(tenants.rows).toHaveCount(1);
    await expect(tenants.row(first.name)).toBeVisible();
    await tenants.search.clear();
    await expect(tenants.row(second.name)).toBeVisible();
  }
});

test('Verify a billing day other than 1 is saved for a tenant', { tag: ['@TC_076', '@R_035', '@functional'] }, async ({ page, cleanup }) => {
  const house = await makeHouse(page, cleanup, ONE);
  const name = unique('Mid Month');
  const form = new AddTenantPage(page), tenants = new TenantsPage(page);
  await form.open(house.id);
  await form.name.fill(name);
  await form.unit('Ground floor').check();
  await form.more.click();
  await form.billingDay.selectOption('15');
  await form.save.click();
  await expect(tenants.row(name)).toBeVisible(SERVER);
  await expect(form.save).toHaveCount(0, SERVER); // the form has closed: the save is finished
  await tenants.row(name).click();
  await new TenantPage(page).edit.click();
  await page.getByTestId('edit-tenant-more-button').click();

  // Expected: Edit tenant shows billing day 15.
  await expect(page.getByLabel('Billing day')).toHaveValue('15', SERVER);
});

test('Verify a new tenant stays open when it is opened as soon as it is in the list', { tag: ['@TC_077', '@R_031', '@functional'] }, async ({ page, cleanup }) => {
  await page.setViewportSize({ width: 1440, height: 900 }); // the list of tenants is beside the form
  const house = await makeHouse(page, cleanup, ONE);
  const name = unique('Opened At Once');
  const form = new AddTenantPage(page), tenants = new TenantsPage(page), tenant = new TenantPage(page);
  await form.open(house.id);
  await form.name.fill(name);
  await form.unit('Ground floor').check();
  await form.save.click();
  await tenants.row(name).click(SERVER);

  // Expected: the page of the new tenant opens, with its name, and stays open once the app has finished saving.
  await expect(tenant.title).toHaveText(name);
  await expect(page.waitForURL(/\/tenants$/, { timeout: 5_000 }), 'the app does not go back to the list within 5 seconds').rejects.toThrow(/Timeout/);
  await expect(tenant.title).toHaveText(name);
  await expect(page).toHaveURL(/\/tenants\/[0-9a-f-]{36}$/);
});

test('Verify a tenant cannot be saved without a name or a unit', { tag: ['@TC_078', '@R_031', '@functional'] }, async ({ page, cleanup }) => {
  const house = await makeHouse(page, cleanup, ONE);
  const name = unique('Not Saved');
  const form = new AddTenantPage(page), tenants = new TenantsPage(page);
  await form.open(house.id);
  await form.unit('Ground floor').check();

  // Expected: Save tenant cannot be selected while the name is empty or no unit is ticked.
  await expect(form.save).toBeDisabled();
  await form.name.fill(name);
  await expect(form.save).toBeEnabled();
  await form.unit('Ground floor').uncheck();
  await expect(form.save).toBeDisabled();

  // Expected: the tenant is not in the list.
  await tenants.open();
  await expect(tenants.title).toBeVisible();
  await expect(tenants.add).toBeVisible();
  await expect(tenants.loading).toHaveCount(0, SERVER);
  await expect(tenants.row(name)).toHaveCount(0);
});

test('Verify a unit that has a tenant is not offered to another tenant', { tag: ['@TC_079', '@R_032', '@functional'] }, async ({ page, cleanup }) => {
  const house = await makeHouse(page, cleanup, { ...TWO, tenants: [{ unit: 'Ground floor' }] });
  const form = new AddTenantPage(page);
  await form.open(house.id);

  // Expected: "First floor" is offered, and "Ground floor", which has a tenant, is not.
  await expect(form.unit('First floor')).toBeVisible(SERVER);
  await expect(form.units).toHaveCount(1);
  await expect(form.unit('Ground floor')).toHaveCount(0);
});

test('Verify every vacant unit is offered to a new tenant', { tag: ['@TC_080', '@R_032', '@functional'] }, async ({ page, cleanup }) => {
  const house = await makeHouse(page, cleanup, TWO);
  const form = new AddTenantPage(page);
  await form.open(house.id);

  // Expected: "Ground floor" and "First floor" are offered, each with its rent.
  await expect(form.unit('Ground floor')).toBeVisible(SERVER);
  await expect(form.units).toHaveCount(2);
  await expect(form.unit('Ground floor · Rs 20,000')).toBeVisible();
  await expect(form.unit('First floor · Rs 25,000')).toBeVisible();
});

test('Verify a search that matches nobody shows no tenant', { tag: ['@TC_081', '@R_036', '@functional'] }, async ({ page, cleanup }) => {
  const house = await makeHouse(page, cleanup, { ...ONE, tenants: [{ unit: 'Ground floor' }] });
  const tenants = new TenantsPage(page);
  await tenants.open();
  await expect(tenants.row(house.tenants[0].name)).toBeVisible(SERVER);
  await tenants.search.fill('zzz no such tenant');

  // Expected: no tenant is shown, and a message says that no tenant matches.
  await expect(tenants.noMatch).toBeVisible();
  await expect(tenants.noMatch).toHaveText(/no tenant/i);
  await expect(tenants.rows).toHaveCount(0);
});

test('Verify nothing typed is lost when saving a tenant fails', { tag: ['@TC_082', '@R_029', '@functional'] }, async ({ page, cleanup }) => {
  const house = await makeHouse(page, cleanup, ONE);
  const name = unique('Retry Tenant');
  const form = new AddTenantPage(page), tenants = new TenantsPage(page);
  await form.open(house.id);
  await form.name.fill(name);
  await form.phone.fill('9800000012');
  await form.unit('Ground floor').check();
  const down = '**/rest/v1/tenants*';
  await page.route(down, (r) => (r.request().method() === 'POST' ? r.fulfill({ status: 500, json: { message: 'made to fail by the test' } }) : r.fallback()));
  await form.save.click();

  // Expected: the message is shown, and everything typed is still there.
  await expect(form.saveError).toHaveText("Couldn't save. Try again.", SERVER);
  await expect(form.name).toHaveValue(name);
  await expect(form.phone).toHaveValue('9800000012');
  await expect(form.unit('Ground floor')).toBeChecked();

  // Expected: the second try saves the tenant, and Tenants shows it once.
  await page.unroute(down);
  await form.save.click();
  await expect(tenants.row(name)).toHaveCount(1, SERVER);
});

test('Verify the billing day can be 1 to 28 and starts at 1', { tag: ['@TC_083', '@R_035', '@functional'] }, async ({ page, cleanup }) => {
  const house = await makeHouse(page, cleanup, ONE);
  const name = unique('Last Day');
  const form = new AddTenantPage(page), tenants = new TenantsPage(page);
  await form.open(house.id);
  await form.more.click();

  // Expected: Billing day starts at 1; the first choice is 1 and the last is 28.
  await expect(form.billingDay).toHaveValue('1');
  await expect(form.billingDay.getByRole('option').first()).toHaveText('1');
  await expect(form.billingDay.getByRole('option').last()).toHaveText('28');
  await form.billingDay.selectOption('28');
  await form.name.fill(name);
  await form.unit('Ground floor').check();
  await form.save.click();

  // Expected: Edit tenant shows billing day 28.
  await expect(tenants.row(name)).toBeVisible(SERVER);
  await expect(form.save).toHaveCount(0, SERVER); // the form has closed: the save is finished
  await tenants.row(name).click();
  await new TenantPage(page).edit.click();
  await page.getByTestId('edit-tenant-more-button').click();
  await expect(page.getByLabel('Billing day')).toHaveValue('28', SERVER);
});

test('Verify the Add tenant page fits a 375 px wide screen', { tag: ['@TC_084', '@R_031', '@ui'] }, async ({ page, cleanup }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  const house = await makeHouse(page, cleanup, TWO);
  const form = new AddTenantPage(page);
  await form.open(house.id);
  await expect(form.unit('First floor')).toBeVisible(SERVER);
  await form.more.click();
  await form.paidUpTo.scrollIntoViewIfNeeded();

  // Expected: no sideways scroll, everything fully on the screen, no text over other text.
  await expectFits(page);
});

test('Verify a tenant can be added in Chromium, Firefox and WebKit', { tag: ['@TC_085', '@R_031', '@compatibility'] }, async ({ page, cleanup, playwright }) => {
  const house = await makeHouse(page, cleanup, ONE);
  const name = unique('Browser Tenant');
  const form = new AddTenantPage(page);
  await form.open(house.id);

  // Expected: the layout of Add tenant is the same in each browser, and Tenants shows the new tenant.
  await expectSameLayoutAsChromium(page, playwright, async (p: Page) => {
    await expect(new AddTenantPage(p).unit('Ground floor')).toBeVisible(SERVER);
    await expect(p.getByTestId('add-tenant-loading')).toHaveCount(0, SERVER); // this line moves the form down while it is there
  });
  await form.name.fill(name);
  await form.unit('Ground floor').check();
  await form.save.click();
  await expect(new TenantsPage(page).row(name)).toBeVisible(SERVER);
});

test('Verify the Add tenant page has no serious accessibility problems and 44 px tap targets', { tag: ['@TC_086', '@R_031', '@accessibility'] }, async ({ page, cleanup }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  const house = await makeHouse(page, cleanup, ONE);
  const form = new AddTenantPage(page);
  await form.open(house.id);
  await expect(form.unit('Ground floor')).toBeVisible(SERVER);

  // Expected: no serious or critical problem; every link and button is at least 44 x 44 px, except links inside a sentence.
  await expectAccessible(page, ['serious', 'critical']);
  await expectTapTargets(page);
});

test('Verify the Tenants page opens within 3 seconds on a phone', { tag: ['@TC_087', '@R_036', '@performance', '@readonly'] }, async ({ page }, info) => {
  await page.setViewportSize({ width: 375, height: 812 }); // a new browser profile: the cache is empty
  const tenants = new TenantsPage(page);
  await tenants.open();
  await expect(tenants.title).toBeVisible();
  await expect(tenants.loading).toHaveCount(0);

  // Expected: the page is fully shown within 3 seconds (its largest content painted, and loaded).
  await expectFast(page, info, { lcp: 3000, load: 3000 });
});

test("Verify a landlord cannot open another landlord's tenant", { tag: ['@TC_088', '@R_030', '@security'] }, async ({ page, cleanup, browser }) => {
  const house = await makeHouse(page, cleanup, { ...ONE, tenants: [{ unit: 'Ground floor', phone: '9800000013' }], bill: ['last'] });
  const [mine] = house.tenants;
  await new TenantPage(page).open(mine.id);
  await expect(new TenantPage(page).title).toHaveText(mine.name, SERVER); // the address is right: its owner can open it

  // Expected: landlord B does not see the tenant at that address, or in their own list.
  const other = await (await browser.newContext({ storageState: signedIn(otherLandlord) })).newPage();
  const tenant = new TenantPage(other), tenants = new TenantsPage(other);
  await tenant.open(mine.id);
  await expect(tenant.loadError).toBeVisible(SERVER);
  await expect(other.getByText(mine.name)).toHaveCount(0);
  await expect(other.getByText('9800000013')).toHaveCount(0);
  await expect(other.getByText('Rs 20,000')).toHaveCount(0);
  await tenants.open();
  await expect(tenants.title).toBeVisible();
  await expect(tenants.add).toBeVisible();
  await expect(tenants.loading).toHaveCount(0, SERVER);
  await expect(tenants.row(mine.name)).toHaveCount(0);
  await other.context().close();
});

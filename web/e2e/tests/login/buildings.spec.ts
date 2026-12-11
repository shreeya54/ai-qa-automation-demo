// Adding and viewing buildings. Each test makes its own building and removes it.
import type { Page } from '@playwright/test';
import { test, expect, landlord, otherLandlord, signedIn } from '../../support/test';
import { AddBuildingPage, BuildingPage, BuildingsPage } from '../../pages/rent';
import { makeHouse, removeBuilding, unique } from '../../support/data';
import { expectAccessible, expectFast, expectFits, expectSameLayoutAsChromium, expectTapTargets } from '../../support/checks';

test.use({ storageState: signedIn(landlord) });

const SERVER = { timeout: 20_000 }; // the QA server is remote, and saving a building is several calls

test('Verify a landlord can add a building with two units, each with its own rent', { tag: ['@TC_056', '@R_023', '@R_028', '@functional', '@smoke'] }, async ({ page, cleanup }) => {
  const name = unique('Lotus House');
  cleanup(() => removeBuilding(page, name));
  const buildings = new BuildingsPage(page), form = new AddBuildingPage(page), building = new BuildingPage(page);
  await buildings.open();
  await buildings.add.click();
  await form.fill(name, [['Ground floor', '20000'], ['First floor', '25000']]);
  await form.address.fill('Baneshwor, Kathmandu');
  await form.next.click();
  await form.save.click();

  // Expected: the page of the building opens, with its name, its address and "2 units".
  await expect(building.title).toHaveText(name, SERVER);
  await expect(building.subtitle).toContainText('Baneshwor, Kathmandu');
  await expect(building.subtitle).toContainText('2 units');

  // Expected: Units shows both units with their rents, and "Vacant".
  await building.tab('Units').click();
  await expect(building.units).toHaveCount(2);
  const ground = building.units.filter({ hasText: 'Ground floor' }), first = building.units.filter({ hasText: 'First floor' });
  await expect(ground).toContainText('Rs 20,000');
  await expect(ground).toContainText('Vacant');
  await expect(first).toContainText('Rs 25,000');
  await expect(first).toContainText('Vacant');
});

test('Verify every building of the landlord is in the Buildings list and opens from it', { tag: ['@TC_057', '@R_024', '@functional'] }, async ({ page, cleanup }) => {
  const first = await makeHouse(page, cleanup, { units: { 'Ground floor': 20000 } });
  const second = await makeHouse(page, cleanup, { units: { 'Ground floor': 25000 } });
  const buildings = new BuildingsPage(page);
  await buildings.open();
  await expect(buildings.row(first.name)).toBeVisible(SERVER);
  await page.reload();

  // Expected: both buildings are in the list, and the page of the second one opens from it.
  await expect(buildings.row(first.name)).toBeVisible(SERVER);
  await expect(buildings.row(second.name)).toBeVisible();
  await buildings.row(second.name).click();
  await expect(new BuildingPage(page).title).toHaveText(second.name);
});

test('Verify a building rented whole is saved with one unit and one rent', { tag: ['@TC_058', '@R_025', '@functional'] }, async ({ page, cleanup }) => {
  const name = unique('Whole House');
  cleanup(() => removeBuilding(page, name));
  const form = new AddBuildingPage(page), building = new BuildingPage(page);
  await form.open();
  await form.name.fill(name);
  await page.getByRole('radio', { name: 'Whole building' }).click();

  // Expected: only one rent is asked for, and no unit names.
  await expect(form.wholeRent).toBeVisible();
  await expect(form.unit(1)).toHaveCount(0);
  await expect(form.rent(1)).toHaveCount(0);
  await form.wholeRent.fill('60000');
  await form.next.click();
  await form.save.click();

  // Expected: "1 unit", and one unit with "Rs 60,000".
  await expect(building.title).toHaveText(name, SERVER);
  await expect(building.subtitle).toContainText(/\b1 unit\b/);
  await building.tab('Units').click();
  await expect(building.units).toHaveCount(1);
  await expect(building.units).toContainText('Rs 60,000');
});

test('Verify the charges ticked while adding a building are set on it', { tag: ['@TC_059', '@R_026', '@functional'] }, async ({ page, cleanup }) => {
  const name = unique('Charges House');
  cleanup(() => removeBuilding(page, name));
  const form = new AddBuildingPage(page), building = new BuildingPage(page);
  await form.open();
  await form.fill(name, [['Ground floor', '20000']]);
  await form.next.click();

  // Expected: step 2 offers the six ready-made charges.
  await expect(form.charges).toHaveCount(6);
  for (const charge of ['Electricity', 'Water', 'Internet', 'Garbage', 'Maintenance', 'Cleaning']) await expect(form.charge(charge)).toBeVisible();
  await form.charge('Electricity').check();
  await page.getByLabel('Electricity rate per unit').fill('13');
  await form.charge('Internet').check();
  await page.getByLabel('Internet amount per month').fill('1000');
  await form.save.click();

  // Expected: Charges shows "Electricity" with Rs 13 and "Internet" with Rs 1,000, and no other charge.
  await expect(building.title).toHaveText(name, SERVER);
  await building.tab('Charges').click();
  await expect(building.charges).toHaveCount(2);
  await expect(building.charges.filter({ hasText: 'Electricity' })).toContainText(/Rs 13\b/);
  await expect(building.charges.filter({ hasText: 'Internet' })).toContainText('Rs 1,000');
});

test('Verify a building cannot be added without its name, a unit name or a rent', { tag: ['@TC_060', '@R_023', '@functional'] }, async ({ page, cleanup }) => {
  const name = unique('Empty House');
  cleanup(() => removeBuilding(page, name)); // only if it was saved after all
  const form = new AddBuildingPage(page), buildings = new BuildingsPage(page);
  await form.open();
  await form.fill('', [['Ground floor', '20000']]);

  // Expected: Next: charges cannot be selected while the building name, the unit name or the rent is empty.
  await expect(form.next).toBeDisabled();
  await form.name.fill(name);
  await expect(form.next).toBeEnabled();
  await form.unit(1).clear();
  await expect(form.next).toBeDisabled();
  await form.unit(1).fill('Ground floor');
  await form.rent(1).clear();
  await expect(form.next).toBeDisabled();
  await expect(form.name).toHaveValue(name); // step 1 stays open
  // With all three filled, the same button does open step 2: so it was off because of the empty field.
  await form.rent(1).fill('20000');
  await form.next.click();
  await expect(form.save).toBeVisible();

  // Expected: the building is not in the list.
  await buildings.open();
  await expect(buildings.title).toBeVisible();
  await expect(buildings.add).toBeVisible();
  await expect(buildings.loading).toHaveCount(0, SERVER);
  await expect(buildings.row(name)).toHaveCount(0);
});

test('Verify a rent that is not an amount is refused with a message', { tag: ['@TC_061', '@R_027', '@functional', '@readonly'] }, async ({ page }) => {
  const form = new AddBuildingPage(page);
  await form.open();
  await form.fill(unique('Wrong Rent House'), [['Ground floor', '20000']]);
  await expect(form.next).toBeEnabled();

  // Expected: none of these rents is accepted, and a message says that the rent is not a usable amount.
  for (const rent of ['abc', '0', '-5', '12.345']) {
    await form.rent(1).fill(rent);
    await form.rent(1).blur();
    await expect(form.next).toBeDisabled();
    await expect.soft(page.getByText(/amount/i), `a message about the rent "${rent}"`).toBeVisible({ timeout: 2_000 });
  }
});

test('Verify nothing typed is lost when saving a building fails', { tag: ['@TC_062', '@R_029', '@functional'] }, async ({ page, cleanup }) => {
  const name = unique('Retry House');
  cleanup(() => removeBuilding(page, name));
  const form = new AddBuildingPage(page), building = new BuildingPage(page), buildings = new BuildingsPage(page);
  await form.open();
  await form.fill(name, [['Ground floor', '20000']]);
  await form.next.click();
  const down = '**/rest/v1/buildings*';
  await page.route(down, (r) => (r.request().method() === 'POST' ? r.fulfill({ status: 500, json: { message: 'made to fail by the test' } }) : r.fallback()));
  await form.save.click();

  // Expected: the message is shown, and everything typed is still there.
  await expect(form.saveError).toHaveText("Couldn't save. Try again.", SERVER);
  await form.back.click();
  await expect(form.name).toHaveValue(name);
  await expect(form.unit(1)).toHaveValue('Ground floor');
  await expect(form.rent(1)).toHaveValue('20000');

  // Expected: the second try saves the building, and it is in the list once.
  await page.unroute(down);
  await form.next.click();
  await form.save.click();
  await expect(building.title).toHaveText(name, SERVER);
  await buildings.open();
  await expect(buildings.row(name)).toHaveCount(1, SERVER);
});

test('Verify rents show in Nepali grouping and keep their paisa', { tag: ['@TC_063', '@R_028', '@R_027', '@functional'] }, async ({ page, cleanup }) => {
  const name = unique('Money House');
  cleanup(() => removeBuilding(page, name));
  const form = new AddBuildingPage(page), building = new BuildingPage(page);
  await form.open();
  await form.fill(name, [['Room 1', '999'], ['Room 2', '99999.50'], ['Room 3', '1,00,000'], ['Room 4', 'Rs 1,00,00,000']]);
  await form.next.click();
  await form.save.click();
  await expect(building.title).toHaveText(name, SERVER);
  await building.tab('Units').click();

  // Expected: Nepali grouping, and the paisa kept.
  const shown = { 'Room 1': 'Rs 999', 'Room 2': 'Rs 99,999.50', 'Room 3': 'Rs 1,00,000', 'Room 4': 'Rs 1,00,00,000' };
  for (const [unit, rent] of Object.entries(shown)) await expect(building.units.filter({ hasText: unit }).getByText(rent, { exact: true })).toBeVisible();
});

test('Verify the Add building page fits a 375 px wide screen', { tag: ['@TC_064', '@R_023', '@R_026', '@ui', '@readonly'] }, async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  const form = new AddBuildingPage(page);
  await form.open();
  await form.fill('Lotus House', [['Ground floor', '20000']]);

  // Expected, in step 1 and in step 2: no sideways scroll, everything fully on the screen, no text over other text.
  await form.addUnit.scrollIntoViewIfNeeded();
  await expectFits(page);
  await form.next.click();
  for (const charge of await form.charges.all()) await charge.check();
  await expect(page.getByLabel('Cleaning amount per month')).toBeVisible();
  await form.back.scrollIntoViewIfNeeded();
  await expectFits(page);
});

test('Verify a building can be added in Chromium, Firefox and WebKit', { tag: ['@TC_065', '@R_023', '@compatibility'] }, async ({ page, cleanup, playwright }) => {
  const name = unique('Browser House');
  cleanup(() => removeBuilding(page, name));
  const form = new AddBuildingPage(page);
  await form.open();

  // Expected: the layout of Add building is the same in each browser, and the page of the new building opens.
  await expectSameLayoutAsChromium(page, playwright, (p: Page) => expect(new AddBuildingPage(p).next).toBeVisible());
  await form.fill(name, [['Ground floor', '20000']]);
  await form.next.click();
  await form.save.click();
  await expect(new BuildingPage(page).title).toHaveText(name, SERVER);
});

test('Verify the Add building page has no serious accessibility problems and 44 px tap targets', { tag: ['@TC_066', '@R_023', '@accessibility', '@readonly'] }, async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  const form = new AddBuildingPage(page);
  await form.open();
  await expect(form.next).toBeVisible();

  // Expected: no serious or critical problem; every link and button is at least 44 x 44 px, except links inside a sentence.
  await expectAccessible(page, ['serious', 'critical']);
  await expectTapTargets(page);
});

test('Verify the Buildings page opens within 3 seconds on a phone', { tag: ['@TC_067', '@R_024', '@performance', '@readonly'] }, async ({ page }, info) => {
  await page.setViewportSize({ width: 375, height: 812 }); // a new browser profile: the cache is empty
  const buildings = new BuildingsPage(page);
  await buildings.open();
  await expect(buildings.title).toBeVisible();
  await expect(buildings.loading).toHaveCount(0);

  // Expected: the page is fully shown within 3 seconds (its largest content painted, and loaded).
  await expectFast(page, info, { lcp: 3000, load: 3000 });
});

test("Verify a landlord cannot open another landlord's building", { tag: ['@TC_068', '@R_030', '@security'] }, async ({ page, cleanup, browser }) => {
  const mine = await makeHouse(page, cleanup, { units: { 'Ground floor': 20000 } });
  await new BuildingPage(page).open(mine.id);
  await expect(new BuildingPage(page).title).toHaveText(mine.name, SERVER); // the address is right: its owner can open it

  // Expected: landlord B does not see the building at its address, or in their own list.
  const other = await (await browser.newContext({ storageState: signedIn(otherLandlord) })).newPage();
  const building = new BuildingPage(other), buildings = new BuildingsPage(other);
  await building.open(mine.id);
  await expect(building.loadError).toBeVisible(SERVER);
  await expect(other.getByText(mine.name)).toHaveCount(0);
  await expect(other.getByText('Ground floor')).toHaveCount(0);
  await buildings.open();
  await expect(buildings.title).toBeVisible();
  await expect(buildings.add).toBeVisible();
  await expect(buildings.loading).toHaveCount(0, SERVER);
  await expect(buildings.row(mine.name)).toHaveCount(0);
  await other.context().close();
});

test('Verify a landlord can open their own building from its address', { tag: ['@TC_069', '@R_030', '@security'] }, async ({ page, context, cleanup }) => {
  const mine = await makeHouse(page, cleanup, { units: { 'Ground floor': 20000 } });
  await new BuildingsPage(page).row(mine.name).or(page.getByTestId('buildings-add-button')).first().waitFor();
  const tab = await context.newPage();
  await new BuildingPage(tab).open(mine.id);

  // Expected: the page of the building opens, with its name.
  await expect(new BuildingPage(tab).title).toHaveText(mine.name, SERVER);
});

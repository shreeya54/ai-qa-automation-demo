// Page objects for buildings, tenants, billing and payments: where things are on the page, not what is right.
import type { Page } from '@playwright/test';

// The Nepali months around today, as a test gets them from makeHouse (support/data.ts).
export type Month = { key: number; name: string };

export class AddBuildingPage {
  readonly name;
  readonly address;
  readonly wholeRent;
  readonly addUnit;
  readonly next;
  readonly back;
  readonly save;
  readonly saveError;
  readonly charges;
  constructor(readonly page: Page) {
    this.name = page.getByLabel('Building name');
    this.address = page.getByLabel('Address (optional)');
    this.wholeRent = page.getByLabel('Monthly rent');
    this.addUnit = page.getByRole('button', { name: '+ Add another unit' });
    this.next = page.getByRole('button', { name: 'Next: charges' });
    this.back = page.getByRole('button', { name: 'Back', exact: true });
    this.save = page.getByRole('button', { name: 'Add building' });
    this.saveError = page.getByTestId('add-building-save-button-error');
    this.charges = page.getByTestId('add-building-step-2').getByRole('checkbox');
  }
  open = () => this.page.goto('/buildings/new');
  unit = (n: number) => this.page.getByLabel(`Unit name ${n}`);
  rent = (n: number) => this.page.getByLabel(`Rent ${n}`, { exact: true });
  charge = (name: string) => this.page.getByRole('checkbox', { name });
  async fill(name: string, units: [string, string][]) {
    await this.name.fill(name);
    for (const [i, [unit, rent]] of units.entries()) {
      if (i) await this.addUnit.click();
      await this.unit(i + 1).fill(unit);
      await this.rent(i + 1).fill(rent);
    }
  }
}

export class BuildingPage {
  readonly title;
  readonly subtitle;
  readonly units;
  readonly charges;
  readonly billing;
  readonly loadError;
  constructor(readonly page: Page) {
    this.title = page.getByTestId('building-title'); // by its ID: a wide screen has the heading of the list too
    this.subtitle = page.getByTestId('building-subtitle');
    this.units = page.getByTestId('building-units-tab').getByTestId(/^unit-row-/);
    this.charges = page.getByTestId('building-charges-tab').getByTestId(/^building-charge-row-/);
    this.billing = page.getByTestId('building-billing-button');
    this.loadError = page.getByTestId('building-load-error');
  }
  open = (id: string) => this.page.goto(`/buildings/${id}`);
  tab = (name: 'Rent book' | 'Units' | 'Charges') => this.page.getByRole('tab', { name });
}

export class BuildingsPage {
  readonly title;
  readonly loading;
  readonly add;
  constructor(readonly page: Page) {
    this.title = page.getByRole('heading', { level: 1, name: 'Buildings' });
    this.loading = page.getByTestId('buildings-loading');
    this.add = page.getByTestId('buildings-add-button');
  }
  open = () => this.page.goto('/buildings');
  row = (name: string) => this.page.getByTestId(/^building-row-/).filter({ hasText: name });
}

export class AddTenantPage {
  readonly building;
  readonly name;
  readonly phone;
  readonly units;
  readonly movedIn;
  readonly calendar;
  readonly deposit;
  readonly more;
  readonly billingDay;
  readonly openingDue;
  readonly paidUpTo;
  readonly save;
  readonly saveError;
  constructor(readonly page: Page) {
    this.building = page.getByTestId('add-tenant-building-select');
    this.name = page.getByTestId('add-tenant-name-input');
    this.phone = page.getByTestId('add-tenant-phone-input');
    this.units = page.getByTestId('add-tenant-units-list').getByRole('checkbox');
    this.movedIn = page.getByTestId('add-tenant-moved-in-input');
    this.calendar = page.getByTestId('add-tenant-moved-in-input-panel');
    this.deposit = page.getByTestId('add-tenant-deposit-input');
    this.more = page.getByTestId('add-tenant-more-button');
    this.billingDay = page.getByTestId('add-tenant-billing-day-select');
    this.openingDue = page.getByTestId('add-tenant-opening-due-input');
    this.paidUpTo = page.getByTestId('add-tenant-paid-up-select');
    this.save = page.getByRole('button', { name: 'Save tenant' });
    this.saveError = page.getByTestId('add-tenant-save-button-error');
  }
  // The address of the form with the building already chosen.
  open = (buildingId: string) => this.page.goto(`/tenants/new?building=${buildingId}`);
  unit = (name: string) => this.page.getByTestId('add-tenant-units-list').getByRole('checkbox', { name });
  // Goes back month by month in the Nepali calendar, as a person does. At most 10 years.
  async pickMovedIn(month: string, day: number) {
    await this.movedIn.click();
    const shown = this.calendar.locator('strong');
    for (let i = 0; i < 120 && (await shown.textContent()) !== month; i++) await this.calendar.getByRole('button', { name: '‹' }).click();
    await this.calendar.getByRole('button', { name: String(day), exact: true }).click();
  }
}

export class TenantsPage {
  readonly title;
  readonly loading;
  readonly add;
  readonly search;
  readonly rows;
  readonly noMatch;
  constructor(readonly page: Page) {
    this.title = page.getByRole('heading', { level: 1, name: 'Tenants' });
    this.loading = page.getByTestId('tenants-loading');
    this.add = page.getByTestId('tenants-add-button');
    this.search = page.getByLabel('Search tenants');
    this.rows = page.getByTestId(/^tenant-row-/);
    this.noMatch = page.getByTestId('tenants-no-match');
  }
  open = () => this.page.goto('/tenants');
  row = (name: string) => this.rows.filter({ hasText: name });
}

export class TenantPage {
  readonly title;
  readonly phone;
  readonly owes;
  readonly ahead;
  readonly deposit;
  readonly months;
  readonly payments;
  readonly edit;
  readonly loadError;
  constructor(readonly page: Page) {
    this.title = page.getByTestId('tenant-title');
    this.phone = page.getByTestId('tenant-phone-link');
    this.owes = page.getByTestId('tenant-owes-row');
    this.ahead = page.getByTestId('tenant-paid-ahead-row');
    this.deposit = page.getByTestId('tenant-deposit-row');
    this.months = page.getByTestId('tenant-months-card').getByRole('link');
    this.payments = page.getByTestId(/^tenant-payment-row-.*-amount$/);
    this.edit = page.getByRole('link', { name: 'Edit tenant' });
    this.loadError = page.getByTestId('tenant-load-error');
  }
  open = (id: string) => this.page.goto(`/tenants/${id}`);
  month = (name: string) => this.months.filter({ hasText: new RegExp(`^${name}`) }); // the month itself, not "paid 24 Mangsir"
}

export class BillingPage {
  readonly create;
  readonly finish;
  readonly finished;
  readonly empty;
  readonly blocked;
  readonly rows;
  constructor(readonly page: Page) {
    this.create = page.getByTestId('billing-invoices-create-button');
    this.finish = page.getByRole('button', { name: 'Finish billing' });
    this.finished = page.getByTestId('billing-invoices-finished-note');
    this.empty = page.getByTestId('billing-invoices-empty');
    this.blocked = page.getByTestId('billing-blocked-message');
    this.rows = page.getByTestId(/^billing-invoices-row-/);
  }
  open = (buildingId: string, month: Month) => this.page.goto(`/buildings/${buildingId}/billing/${month.key}`);
  row = (tenant: string) => this.rows.filter({ hasText: tenant });
}

export class InvoiceSheetPage {
  readonly sheet;
  readonly landlord;
  readonly number;
  readonly tenant;
  readonly building;
  readonly date;
  readonly month;
  readonly lines;
  readonly thisMonth;
  readonly previousDue;
  readonly total;
  readonly pdf;
  readonly image;
  readonly shared;
  readonly loadError;
  constructor(readonly page: Page) {
    this.sheet = page.getByTestId('invoice-sheet');
    this.landlord = page.getByTestId('invoice-sheet-landlord-name');
    this.number = page.getByTestId('invoice-sheet-number');
    this.tenant = page.getByTestId('invoice-sheet-tenant-name');
    this.building = page.getByTestId('invoice-sheet-building');
    this.date = page.getByTestId('invoice-sheet-date');
    this.month = page.getByTestId('invoice-sheet-month');
    this.lines = page.getByTestId(/^invoice-sheet-line-[0-9a-f]{8}-/);
    this.thisMonth = page.getByTestId('invoice-sheet-this-month');
    this.previousDue = page.getByTestId('invoice-sheet-previous-due');
    this.total = page.getByTestId('invoice-sheet-total');
    this.pdf = page.getByRole('button', { name: 'PDF' });
    this.image = page.getByRole('button', { name: 'Image' });
    this.shared = page.getByTestId('invoice-shared-mark');
    this.loadError = page.getByTestId('invoice-load-error');
  }
  open = (id: string) => this.page.goto(`/invoices/${id}`);
}

export class PaymentPage {
  readonly title;
  readonly owes;
  readonly amount;
  readonly amountError;
  readonly note;
  readonly date;
  readonly save;
  readonly saveError;
  readonly loadError;
  constructor(readonly page: Page) {
    this.title = page.getByRole('heading', { level: 1, name: 'Record payment' });
    this.owes = page.getByTestId('record-payment-owes-value');
    this.amount = page.getByTestId('record-payment-amount-input');
    this.amountError = page.getByTestId('record-payment-amount-error');
    this.note = page.getByTestId('record-payment-allocation-note');
    this.date = page.getByTestId('record-payment-date-input');
    this.save = page.getByTestId('record-payment-save-button');
    this.saveError = page.getByTestId('record-payment-save-button-error');
    this.loadError = page.getByTestId('record-payment-load-error');
  }
  open = (tenantId: string) => this.page.goto(`/pay/${tenantId}`);
}

export class HomePage {
  readonly title;
  readonly total;
  readonly owing;
  readonly ahead;
  readonly nothingOwed;
  readonly recordPayment;
  constructor(readonly page: Page) {
    this.title = page.getByRole('heading', { level: 1, name: 'Home' });
    this.total = page.getByTestId('home-total');
    this.owing = page.getByTestId('home-owing-section');
    this.ahead = page.getByTestId('home-ahead-section');
    this.nothingOwed = page.getByTestId('home-nothing-owed');
    this.recordPayment = page.getByRole('button', { name: 'Record payment' });
  }
  open = () => this.page.goto('/');
  owingRow = (tenant: string) => this.page.getByTestId(/^home-owing-row-/).filter({ hasText: tenant });
  aheadRow = (tenant: string) => this.page.getByTestId(/^home-ahead-row-/).filter({ hasText: tenant });
}

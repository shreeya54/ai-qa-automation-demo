// Test data for the account cases. Each test makes its own, with names no other test uses.
// Rent Manage has no seed API yet (developer to-do in qa/context.md), so buildings and tenants are made through the UI
// and through the app's own modules in the page, as the project's own tests do (tests/e2e/helpers.ts).
import { expect, type Page } from '@playwright/test';
import { randomUUID } from 'node:crypto';

export const unique = (prefix: string) => `${prefix} ${randomUUID().slice(0, 8)}`;

// A new made-up address for one sign-up, on example.com (kept for tests). The QA environment sends every email to the
// test inbox (support/email.ts), so it arrives there, and videos and screenshots never show a real address.
export const newEmail = () => `qa-${randomUUID().slice(0, 8)}@example.com`;

// A one-time password for a new account; never a real one.
export const newPassword = () => `Pw-${randomUUID().slice(0, 12)}`;

// Adds a floor-by-floor building with one unit and lands on its page. Returns the building id.
export async function addBuilding(page: Page, name: string, unit: string, rent: string) {
  await page.goto('/buildings/new');
  await page.getByLabel('Building name').fill(name);
  await page.getByLabel('Unit name 1').fill(unit);
  await page.getByLabel('Rent 1').fill(rent);
  await page.getByRole('button', { name: 'Next: charges' }).click();
  await page.getByRole('button', { name: 'Add building' }).click();
  // Set-up, not a check: on a busy computer the QA server's answer took more than 7 s (Firefox, Dec 9).
  await expect(page.getByRole('heading', { level: 1, name })).toBeVisible({ timeout: 30_000 });
  return page.url().split('/buildings/')[1];
}

// Moves a tenant into the unit, billed from last month (Nepali calendar), with the app's own modules.
// Returns the name of last month, for the "Start <month> billing" link.
export async function addTenantBilledLastMonth(page: Page, buildingId: string, unit: string, tenantName: string) {
  return page.evaluate(
    async (a) => {
      const { supabase } = await import(/* @vite-ignore */ '/src/lib/' + 'supabase.ts');
      const { createTenant } = await import(/* @vite-ignore */ '/src/data/' + 'tenants.ts');
      const bs = await import(/* @vite-ignore */ '/src/lib/' + 'bs.ts');
      const round = bs.addMonths(bs.monthKey(bs.adToBs(bs.nepalToday())), -1);
      const before = bs.addMonths(round, -1);
      const { data, error } = await supabase.from('units').select('id').eq('building_id', a.buildingId).eq('name', a.unit).single();
      if (error) throw new Error(error.message);
      const rents = await supabase.from('unit_rents').update({ starts_from: before }).eq('unit_id', data.id);
      if (rents.error) throw new Error(rents.error.message);
      await createTenant({
        id: crypto.randomUUID(), buildingId: a.buildingId, name: a.tenantName, phone: '', unitIds: [data.id],
        movedIn: bs.bsToAd({ year: Math.floor(before / 100), month: before % 100, day: 1 }),
        deposit: null, rentTiming: 'after', billingDay: 1, firstBillMonth: round, openingDue: 0, paidUpTo: null,
      });
      return bs.monthName(round) as string;
    },
    { buildingId, unit, tenantName },
  );
}

// A building of its own for one test: units with their rents, charges, tenants and billed months, made with the app's own
// modules in the page (quick, and the test then starts at the step it checks) and removed after the test.
// Amounts are in rupees. A tenant who pays after the month is billed from last month, one who pays before it from this one.
type House = {
  units: Record<string, number>;
  charges?: Record<string, number>; // the same amount every month
  tenants?: { unit: string; name?: string; phone?: string; timing?: 'before' | 'after' }[];
  bill?: ('last' | 'now')[]; // the months whose invoices exist already, oldest first
};
type Month = { key: number; name: string; label: string };
type Made = { months: { last: Month; now: Month; next: Month; afterNext: Month }; invoices: { id: string; tenantId: string; month: number }[] };

export async function makeHouse(page: Page, cleanup: (undo: () => Promise<unknown>) => void, house: House) {
  const name = unique('Lotus House'), id = randomUUID();
  const tenants = (house.tenants ?? []).map((t) => ({ phone: '', timing: 'after', ...t, name: t.name ?? unique('Tenant'), id: randomUUID() }));
  await page.goto('/buildings');
  cleanup(() => removeBuilding(page, name));
  const made = await page.evaluate(
    async ({ id, name, house, tenants }) => {
      const { supabase } = await import(/* @vite-ignore */ '/src/lib/' + 'supabase.ts');
      const { createBuilding } = await import(/* @vite-ignore */ '/src/data/' + 'buildings.ts');
      const { createTenant } = await import(/* @vite-ignore */ '/src/data/' + 'tenants.ts');
      const { createRoundInvoices, loadRound } = await import(/* @vite-ignore */ '/src/data/' + 'billing.ts');
      const bs = await import(/* @vite-ignore */ '/src/lib/' + 'bs.ts');
      const now = bs.monthKey(bs.adToBs(bs.nepalToday()));
      const month = (n: number) => { const key = bs.addMonths(now, n); return { key, name: bs.monthName(key), label: bs.monthLabel(key) }; };
      const months = { last: month(-1), now: month(0), next: month(1), afterNext: month(2) };
      const before = month(-2).key;
      const units = Object.entries(house.units).map(([unit, rent]) => ({ id: crypto.randomUUID(), name: unit, rent: Math.round(rent * 100) }));
      const charges = Object.entries(house.charges ?? {}).map(([charge, amount]) => ({ id: crypto.randomUUID(), name: charge, kind: 'fixed', amount: Math.round(amount * 100) }));
      await createBuilding({ id, name, address: '', whole: false, startsFrom: before, units, charges });
      for (const t of tenants)
        await createTenant({
          id: t.id, buildingId: id, name: t.name, phone: t.phone, unitIds: units.filter((u) => u.name === t.unit).map((u) => u.id),
          movedIn: bs.bsToAd({ year: Math.floor(before / 100), month: before % 100, day: 1 }), deposit: null, rentTiming: t.timing, billingDay: 1,
          firstBillMonth: t.timing === 'before' ? now : months.last.key, openingDue: 0, paidUpTo: null,
        });
      for (const m of house.bill ?? []) {
        await loadRound(id, months[m].key);
        await createRoundInvoices(id, months[m].key);
      }
      const { data, error } = await supabase.from('invoices').select('id, tenant_id, billing_month').in('tenant_id', tenants.map((t) => t.id));
      if (error) throw new Error(error.message);
      return { months, invoices: data.map((i: any) => ({ id: i.id, tenantId: i.tenant_id, month: i.billing_month })) };
    },
    { id, name, house, tenants },
  ) as Made;
  const invoice = (tenant: { id: string }, month: Month = made.months.last) => {
    const i = made.invoices.find((x) => x.tenantId === tenant.id && x.month === month.key);
    if (!i) throw new Error(`No invoice of ${month.label} was made`);
    return i.id;
  };
  return { id, name, tenants, months: made.months, invoice };
}

// Today in Nepal, as the app writes it after the Nepali date: "10 Dec 2026".
export function todayInNepal() {
  const part = Object.fromEntries(new Intl.DateTimeFormat('en-US', { timeZone: 'Asia/Kathmandu', day: 'numeric', month: 'short', year: 'numeric' }).formatToParts().map((p) => [p.type, p.value]));
  return `${part.day} ${part.month} ${part.year}`;
}

// Removes the building with this name that a test made, with everything in it: units, rents, charges, tenants, invoices and
// payments; nothing when it was not made. The app itself can only hide a building (archive).
export async function removeBuilding(page: Page, name: string) {
  await page.evaluate(async (name) => {
    const { supabase } = await import(/* @vite-ignore */ '/src/lib/' + 'supabase.ts');
    const ok = <T>(r: { data: T; error: { message: string } | null }) => {
      if (r.error) throw new Error(r.error.message);
      return r.data;
    };
    const id = ok<{ id: string }[]>(await supabase.from('buildings').select('id').eq('name', name))[0]?.id;
    if (!id) return;
    const units = ok<{ id: string }[]>(await supabase.from('units').select('id').eq('building_id', id)).map((u) => u.id);
    const tenants = ok<{ id: string }[]>(await supabase.from('tenants').select('id').eq('building_id', id)).map((t) => t.id);
    const invoices = ok<{ id: string }[]>(await supabase.from('invoices').select('id').in('tenant_id', tenants)).map((i) => i.id);
    // In this order: the database refuses to remove a row that another one still needs.
    ok(await supabase.from('money_splits').delete().in('tenant_id', tenants));
    ok(await supabase.from('paid_ahead_months').delete().in('tenant_id', tenants));
    ok(await supabase.from('payments').delete().in('tenant_id', tenants));
    ok(await supabase.from('invoice_lines').delete().in('invoice_id', invoices));
    ok(await supabase.from('invoices').delete().in('id', invoices));
    ok(await supabase.from('deposit_entries').delete().in('tenant_id', tenants));
    ok(await supabase.from('tenant_units').delete().in('tenant_id', tenants));
    ok(await supabase.from('tenants').delete().in('id', tenants));
    ok(await supabase.from('billing_rounds').delete().eq('building_id', id));
    ok(await supabase.from('meter_readings').delete().in('unit_id', units));
    ok(await supabase.from('unit_charges').delete().in('unit_id', units));
    ok(await supabase.from('charges').delete().eq('building_id', id));
    ok(await supabase.from('unit_rents').delete().in('unit_id', units));
    ok(await supabase.from('units').delete().eq('building_id', id));
    const gone = ok<{ id: string }[]>(await supabase.from('buildings').delete().eq('id', id).select('id'));
    if (gone.length !== 1) throw new Error(`${name} was not removed`);
  }, name);
}

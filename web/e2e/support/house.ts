// Test data for the API tests: a building with one row in every table, made for one test and removed after it.
// Through the API itself, as its landlord. Amounts are in paisa, months are Nepali (208306 is Ashwin 2083).
import { randomUUID as id } from 'node:crypto';
import type { Make, Person } from './api';

export const ASHWIN = 208306, KARTIK = 208307, RENT = 2_800_000;
const SMALL = 100_000; // what was paid on the first invoice

export async function send(me: Person, make: Make, method: string, path: string, data?: unknown) {
  const ask = () => me.api.fetch(make.url(path), { method, data, headers: { ...me.headers, Prefer: 'return=representation' } });
  // Reading and removing may be done twice, so a dropped connection leaves no test data behind.
  const r = await ask().catch((e) => { if (method === 'POST') throw e; return ask(); });
  const text = await r.text();
  if (!r.ok()) throw new Error(`Test data: ${method} ${path.split('?')[0]} answered ${r.status()} ${text.slice(0, 160)}`);
  return text ? JSON.parse(text) : undefined;
}

export const noMoves = { removeSplitIds: [], addSplits: [], addLockedMonths: [], removeLockedMonthIds: [] };
export const split = (sourceId: string, targetKind: string, targetId: string | null, amount: number, sourceKind = 'payment') => ({ id: id(), sourceKind, sourceId, targetKind, targetId, amount });
export const payment = (amount: number) => ({ id: id(), amount, paidOn: '2026-12-01', receiptPath: null });
// What create_invoices takes for one tenant and one month.
export const invoiceOf = (h: { tenant: string; unit: string }, month: number, expectedVersion: number, amount = RENT) => ({
  expectedVersion,
  draft: {
    tenantId: h.tenant, billingMonth: month, previousDue: 0, previousDueLabel: 'Previous due', paidAheadApplied: 0, total: amount, isFinal: false, moneyMoves: noMoves,
    lines: [{ id: id(), unitId: h.unit, kind: 'rent', label: 'Rent', monthCovered: month, details: '', amount, position: 1 }],
  },
});
export const invoices = (...list: object[]) => ({ p: { roundId: null, issueDate: '2026-12-01', invoices: list } });
export const change = (h: { tenant: string }, expectedVersion: number, more: object = {}) => ({ p: { tenantId: h.tenant, expectedVersion, ...noMoves, ...more } });

export type House = { building: string; unit: string; charge: string; round: string; tenant: string };

// A building with a unit, a charge, a round and a tenant who lives there. `bill: true` adds what a month of money leaves.
export async function house(me: Person, make: Make, { bill = false, stay = true } = {}): Promise<House & { row: Record<string, string> }> {
  const h = { building: id(), unit: id(), charge: id(), round: id(), tenant: id() }, row: Record<string, string> = {};
  const add = async (table: string, data: object) => { row[table] = (await send(me, make, 'POST', `/${table}`, data))[0].id; };
  make.cleanup(() => remove(me, make, h));
  await add('buildings', { id: h.building, name: `QA API ${h.building.slice(0, 8)}` });
  await Promise.all([
    add('units', { id: h.unit, building_id: h.building, name: 'Floor 1' }),
    add('charges', { id: h.charge, building_id: h.building, name: 'Water', kind: 'meter', rate: 5000 }),
    add('billing_rounds', { id: h.round, building_id: h.building, month: ASHWIN }),
    add('tenants', { id: h.tenant, building_id: h.building, name: 'QA Tenant', rent_timing: 'after', first_bill_month: ASHWIN, moved_in: '2026-09-17' }),
  ]);
  if (stay) await add('tenant_units', { tenant_id: h.tenant, unit_id: h.unit, start_date: '2026-09-17' });
  if (!bill) return { ...h, row };

  await Promise.all([
    add('unit_rents', { unit_id: h.unit, amount: RENT, starts_from: ASHWIN }),
    add('unit_charges', { unit_id: h.unit, charge_id: h.charge, rate: 6000 }),
    add('meter_readings', { unit_id: h.unit, charge_id: h.charge, month: ASHWIN, previous: 10, current: 25, rate: 6000 }),
  ]);
  const first = invoiceOf(h, ASHWIN, 0), paid = payment(SMALL + RENT), month = { id: id(), month: KARTIK, locked: RENT, unitAmounts: { [h.unit]: RENT } }, deposit = { id: id(), kind: 'received', amount: RENT, date: '2026-09-17' };
  row.invoices = (await send(me, make, 'POST', '/rpc/create_invoices', invoices(first)))[0];
  row.invoice_lines = first.draft.lines[0].id;
  const part = split(paid.id, 'line', row.invoice_lines, SMALL);
  await send(me, make, 'POST', '/rpc/save_money_change', change(h, 1, { payment: paid, addLockedMonths: [month], depositEntries: [deposit], addSplits: [part, split(paid.id, 'paid_ahead_month', month.id, RENT)] }));
  Object.assign(row, { payments: paid.id, paid_ahead_months: month.id, deposit_entries: deposit.id, money_splits: part.id });
  return { ...h, row }; // the tenant's version is 2 now
}

// In this order: the database refuses to remove a row that another one still needs.
async function remove(me: Person, make: Make, h: House) {
  const gone = (...paths: string[]) => Promise.all(paths.map((p) => send(me, make, 'DELETE', p)));
  const of = `tenant_id=eq.${h.tenant}`, unit = `unit_id=eq.${h.unit}`, building = `building_id=eq.${h.building}`;
  const made = (await send(me, make, 'GET', `/invoices?${of}&select=id`)).map((i: { id: string }) => i.id).join(',');
  await gone(`/money_splits?${of}`, `/paid_ahead_months?${of}`, `/payments?${of}`, `/deposit_entries?${of}`, `/tenant_units?${of}`, `/meter_readings?${unit}`, `/unit_charges?${unit}`, `/unit_rents?${unit}`, ...(made ? [`/invoice_lines?invoice_id=in.(${made})`] : []));
  await gone(`/invoices?${of}`);
  await gone(`/tenants?${building}`, `/billing_rounds?${building}`, `/charges?${building}`, `/units?${building}`);
  await gone(`/buildings?id=eq.${h.building}`);
}

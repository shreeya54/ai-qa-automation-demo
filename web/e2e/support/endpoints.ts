// Every endpoint of the API, and what its tests need to know. Filled in from the requirements, never from what the API does.
// 'TO CONFIRM' is a question for QA or a developer; "api.mjs check" lists what is left.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { Make, Person } from './api';
import { change, house, invoiceOf, invoices, payment, send, split, ASHWIN } from './house.ts';

export type Endpoint = {
  op: string; // as in the spec: 'GET /invoices/{id}'
  as: string[]; // the roles that may call it; [] means everybody, also signed out
  own?: string[]; // the roles that may only use their own records: somebody else's is refused. [] when every role may use all
  record?: (me: Person, make: Make) => Promise<Record<string, string | number> | undefined>; // for a path with {id}: makes a record of `me` and returns its ID; undefined when `me` can have none
  body?: unknown | ((me: Person, make: Make) => unknown); // a valid body, when the one made from the spec is not enough
  query?: Record<string, string>; // what every call needs in the address
  undo?: (answer: any, me: Person, make: Make) => Promise<unknown>; // removes what a successful call made
  leaves?: string; // why there is nothing to undo
  refused?: { signedOut?: number[]; otherRole?: number[]; otherPerson?: number[] }; // when the requirements name other answers than 401, and 403 or 404
  skip?: Record<string, string>; // a check that does not apply, with the reason: all, answers, signedOut, otherRole, otherPerson, unknown, badId, input, query, limits, fuzz, or the wrong input's own name
};

export const roles: string[] = ['landlord'];
export const badInput = [400, 422]; // how this API refuses wrong input

// The two test landlords of the web tests. tests/auth.setup.ts signs them in at the start of each run, and this uses that
// session, so the API tests need no log in of their own (the auth server allows few from one network).
// Two tests run at the same time, each as its own landlord; person 2 is the other one (as in support/test.ts).
export async function signIn(_role: string, _make: Make & { api: import('@playwright/test').APIRequestContext }, which: number): Promise<{ headers?: Record<string, string>; [more: string]: any }> {
  const who = (Number(process.env.TEST_PARALLEL_INDEX ?? 0) + which - 1) % 2 ? 'landlord2' : 'landlord';
  const saved = JSON.parse(readFileSync(join(import.meta.dirname, `../.auth/${who}.json`), 'utf8')).origins.flatMap((o: any) => o.localStorage).find((x: any) => /auth-token$/.test(x.name));
  if (!saved) throw new Error(`${who} is not signed in: run with the setup project`);
  const { access_token, user } = JSON.parse(saved.value);
  return { id: user.id, headers: { Authorization: `Bearer ${access_token}` } };
}

// Endpoints that are in the code and not in the spec on purpose, with the reason: { 'POST /test/tenants': 'test data, QA only' }
export const notInSpec: Record<string, string> = {};

// One row is named by a filter in the address, not in the path. These checks name a row that nobody has: nothing may change.
// Real rows of somebody else are tried in tests/api/private.spec.ts.
const nobodys = { id: 'eq.00000000-0000-4000-8000-000000000000' };
// A harmless change for each table, also used by tests/api/private.spec.ts.
export const changes: Record<string, object> = {
  landlords: { name: 'QA Nobody' },
  buildings: { name: 'QA changed' },
  units: { name: 'QA changed' },
  unit_rents: { amount: 1 },
  tenants: { name: 'QA changed' },
  tenant_units: { start_date: '2020-01-01' },
  charges: { name: 'QA changed' },
  unit_charges: { rate: 1 },
  meter_readings: { current: 1 },
  billing_rounds: { finished_at: '2020-01-01T00:00:00Z' },
  invoices: { shared_at: '2020-01-01T00:00:00Z' },
  invoice_lines: { label: 'QA changed' },
  payments: { paid_on: '2020-01-01' },
  paid_ahead_months: { month: 209001 },
  deposit_entries: { entry_date: '2020-01-01' },
  money_splits: { amount: 1 },
};
const removed = (table: string) => (a: any, me: Person, make: Make) => Promise.all((a as { id: string }[]).map((r) => send(me, make, 'DELETE', `/${table}?id=eq.${r.id}`)));
// How Supabase works, so not a fault of this API.
const rows = { 'the body is a list, not an object': 'Supabase takes a list of rows too', 'name is a number, not text': 'Supabase turns it into text' };

// GET, PATCH and DELETE answer everybody, also signed out, but only about rows that are theirs: for others the list is empty.
export const endpoints: Endpoint[] = [
  { op: 'GET /landlords', as: [] },
  { op: 'PATCH /landlords', as: [], query: nobodys, body: changes.landlords, leaves: 'no row has this ID' },
  { op: 'GET /buildings', as: [] },
  { op: 'POST /buildings', as: ['landlord'], body: { name: 'QA API Heights' }, undo: removed('buildings'), skip: rows },
  { op: 'PATCH /buildings', as: [], query: nobodys, body: changes.buildings, leaves: 'no row has this ID' },
  { op: 'DELETE /buildings', as: [], query: nobodys },
  { op: 'GET /units', as: [] },
  { op: 'POST /units', as: ['landlord'], body: async (me: Person, make: Make) => ({ building_id: (await house(me, make)).building, name: 'Floor 2' }), undo: removed('units'), skip: rows },
  { op: 'PATCH /units', as: [], query: nobodys, body: changes.units, leaves: 'no row has this ID' },
  { op: 'DELETE /units', as: [], query: nobodys },
  { op: 'GET /unit_rents', as: [] },
  { op: 'POST /unit_rents', as: ['landlord'], body: async (me: Person, make: Make) => ({ unit_id: (await house(me, make)).unit, amount: 2_500_000, starts_from: ASHWIN }), undo: removed('unit_rents'), skip: rows },
  { op: 'PATCH /unit_rents', as: [], query: nobodys, body: changes.unit_rents, leaves: 'no row has this ID' },
  { op: 'DELETE /unit_rents', as: [], query: nobodys },
  { op: 'GET /tenants', as: [] },
  { op: 'POST /tenants', as: ['landlord'], body: async (me: Person, make: Make) => ({ building_id: (await house(me, make)).building, name: 'QA Tenant 2', rent_timing: 'before' }), undo: removed('tenants'), skip: rows },
  { op: 'PATCH /tenants', as: [], query: nobodys, body: changes.tenants, leaves: 'no row has this ID' },
  { op: 'DELETE /tenants', as: [], query: nobodys },
  { op: 'GET /tenant_units', as: [] },
  { op: 'POST /tenant_units', as: ['landlord'], body: async (me: Person, make: Make) => { const h = await house(me, make, { stay: false }); return { tenant_id: h.tenant, unit_id: h.unit, start_date: '2026-10-18' }; }, undo: removed('tenant_units'), skip: rows },
  { op: 'PATCH /tenant_units', as: [], query: nobodys, body: changes.tenant_units, leaves: 'no row has this ID' },
  { op: 'DELETE /tenant_units', as: [], query: nobodys },
  { op: 'GET /charges', as: [] },
  { op: 'POST /charges', as: ['landlord'], body: async (me: Person, make: Make) => ({ building_id: (await house(me, make)).building, name: 'Internet', kind: 'fixed', amount: 100_000 }), undo: removed('charges'), skip: rows },
  { op: 'PATCH /charges', as: [], query: nobodys, body: changes.charges, leaves: 'no row has this ID' },
  { op: 'DELETE /charges', as: [], query: nobodys },
  { op: 'GET /unit_charges', as: [] },
  { op: 'POST /unit_charges', as: ['landlord'], body: async (me: Person, make: Make) => { const h = await house(me, make); return { unit_id: h.unit, charge_id: h.charge, rate: 7000 }; }, undo: removed('unit_charges'), skip: rows },
  { op: 'PATCH /unit_charges', as: [], query: nobodys, body: changes.unit_charges, leaves: 'no row has this ID' },
  { op: 'DELETE /unit_charges', as: [], query: nobodys },
  { op: 'GET /meter_readings', as: [] },
  { op: 'POST /meter_readings', as: ['landlord'], body: async (me: Person, make: Make) => { const h = await house(me, make); return { unit_id: h.unit, charge_id: h.charge, month: ASHWIN, previous: 0, current: 12 }; }, undo: removed('meter_readings'), skip: rows },
  { op: 'PATCH /meter_readings', as: [], query: nobodys, body: changes.meter_readings, leaves: 'no row has this ID' },
  { op: 'DELETE /meter_readings', as: [], query: nobodys },
  { op: 'GET /billing_rounds', as: [] },
  { op: 'POST /billing_rounds', as: ['landlord'], body: async (me: Person, make: Make) => ({ building_id: (await house(me, make)).building, month: ASHWIN + 1 }), undo: removed('billing_rounds'), skip: rows },
  { op: 'PATCH /billing_rounds', as: [], query: nobodys, body: changes.billing_rounds, leaves: 'no row has this ID' },
  { op: 'DELETE /billing_rounds', as: [], query: nobodys },
  { op: 'GET /invoices', as: [] },
  { op: 'PATCH /invoices', as: [], query: nobodys, body: changes.invoices, leaves: 'no row has this ID' },
  { op: 'DELETE /invoices', as: [], query: nobodys },
  { op: 'GET /invoice_lines', as: [] },
  { op: 'PATCH /invoice_lines', as: [], query: nobodys, body: changes.invoice_lines, leaves: 'no row has this ID' },
  { op: 'DELETE /invoice_lines', as: [], query: nobodys },
  { op: 'GET /payments', as: [] },
  { op: 'POST /payments', as: ['landlord'], body: {}, leaves: 'the money rules try it with a real tenant, and remove what it made', skip: { answers: 'It should not work at all: see the money rules', signedOut: 'See the money rules' } },
  { op: 'PATCH /payments', as: [], query: nobodys, body: changes.payments, leaves: 'no row has this ID' },
  { op: 'DELETE /payments', as: [], query: nobodys },
  { op: 'GET /paid_ahead_months', as: [] },
  { op: 'PATCH /paid_ahead_months', as: [], query: nobodys, body: changes.paid_ahead_months, leaves: 'no row has this ID' },
  { op: 'DELETE /paid_ahead_months', as: [], query: nobodys },
  { op: 'GET /deposit_entries', as: [] },
  { op: 'PATCH /deposit_entries', as: [], query: nobodys, body: changes.deposit_entries, leaves: 'no row has this ID' },
  { op: 'DELETE /deposit_entries', as: [], query: nobodys },
  { op: 'GET /money_splits', as: [] },
  { op: 'PATCH /money_splits', as: [], query: nobodys, body: changes.money_splits, leaves: 'no row has this ID' },
  { op: 'DELETE /money_splits', as: [], query: nobodys },
  { op: 'GET /rpc/ping', as: [] },
  { op: 'POST /rpc/save_money_change', as: ['landlord'], body: async (me: Person, make: Make) => { const p = payment(50_000); return change(await house(me, make), 0, { payment: p, addSplits: [split(p.id, 'held', null, 50_000)] }); }, leaves: 'removed with its tenant' },
  { op: 'POST /rpc/create_invoices', as: ['landlord'], body: async (me: Person, make: Make) => invoices(invoiceOf(await house(me, make), ASHWIN, 0)), leaves: 'removed with its tenant' },
];

// The pages whose speed is measured with Lighthouse: one person, on a phone with a slow connection.
// The app is a finished build, not the dev server, which sends unpacked code and looks far too slow.
export const url = 'http://localhost:5198';

// A page is fast enough with at least this score (0 to 100), and its main content after less than these milliseconds.
export const limits = { score: 80, content: 3000, from: 'qa/context.md' };

// The session of the test landlord. e2e: npx playwright test --project=setup, with gateway.mjs running.
export const session = 'e2e/.auth/landlord.json';

// One building with 10 tenants, each with a bill, through the local gateway to the test database.
const API = 'http://localhost:5199/rest/v1/', MONTH = 208306, RENT = 2800000, TENANTS = 10;
const asker = ({ send, stored }) => {
  const { access_token } = JSON.parse(Object.entries(stored).find(([name]) => /auth-token$/.test(name))[1]);
  return async (method, path, body) => { const r = await send(API + path, { method, headers: { Authorization: `Bearer ${access_token}`, 'Content-Type': 'application/json' }, body: body && JSON.stringify(body) }), text = await r.text(); if (!r.ok) throw new Error(`${method} ${path.split('?')[0]}: ${r.status} ${text.slice(0, 200)}`); return text ? JSON.parse(text) : null; };
};
export async function prepare({ data, send, stored }) {
  const ask = asker({ send, stored }), id = () => crypto.randomUUID();
  data.about = `1 building, ${TENANTS} tenants, ${TENANTS} bills`; data.building = id(); data.homes = Array.from({ length: TENANTS }, (_, i) => ({ unit: id(), tenant: id(), no: i + 1 }));
  await ask('POST', 'buildings', { id: data.building, name: `QA SPEED ${data.building.slice(0, 8)}` });
  await ask('POST', 'units', data.homes.map((h) => ({ id: h.unit, building_id: data.building, name: `Flat ${h.no}` })));
  await ask('POST', 'unit_rents', data.homes.map((h) => ({ unit_id: h.unit, amount: RENT, starts_from: MONTH })));
  await ask('POST', 'tenants', data.homes.map((h) => ({ id: h.tenant, building_id: data.building, name: `QA Tenant ${h.no}`, rent_timing: 'after', first_bill_month: MONTH, moved_in: '2026-09-17' })));
  await ask('POST', 'tenant_units', data.homes.map((h) => ({ tenant_id: h.tenant, unit_id: h.unit, start_date: '2026-09-17' })));
  await ask('POST', 'rpc/create_invoices', { p: { roundId: null, issueDate: '2026-12-01', invoices: data.homes.map((h) => ({ expectedVersion: 0, draft: { tenantId: h.tenant, billingMonth: MONTH, previousDue: 0, previousDueLabel: 'Previous due', paidAheadApplied: 0, total: RENT, isFinal: false, moneyMoves: { removeSplitIds: [], addSplits: [], addLockedMonths: [], removeLockedMonthIds: [] }, lines: [{ id: id(), unitId: h.unit, kind: 'rent', label: 'Rent', monthCovered: MONTH, details: '', amount: RENT, position: 1 }] } })) } });
  data.bill = (await ask('GET', `invoices?select=id&tenant_id=eq.${data.homes[0].tenant}`))[0].id;
}
export async function cleanup({ data, send, stored }) {
  if (!data.building) return;
  const ask = asker({ send, stored }), of = (l) => `in.(${l.join(',')})`, who = `tenant_id=${of(data.homes.map((h) => h.tenant))}`, bills = (await ask('GET', `invoices?select=id&${who}`)).map((b) => b.id);
  for (const t of ['money_splits', 'payments', 'tenant_units']) await ask('DELETE', `${t}?${who}`);
  await ask('DELETE', `unit_rents?unit_id=${of(data.homes.map((h) => h.unit))}`);
  if (bills.length) await ask('DELETE', `invoice_lines?invoice_id=${of(bills)}`);
  await ask('DELETE', `invoices?${who}`);
  for (const t of ['tenants', 'units']) await ask('DELETE', `${t}?building_id=eq.${data.building}`);
  await ask('DELETE', `buildings?id=eq.${data.building}`);
  const left = await ask('GET', `buildings?select=id&id=eq.${data.building}`); if (left.length) throw new Error('The test building is still there');
}

export const pages = ({ building, homes, bill }) => [
  { name: 'Log in', path: '/login' }, { name: 'Sign up', path: '/signup' }, { name: 'Forgot password', path: '/forgot' },
  ...[['Home', '/'], ['Buildings', '/buildings'], ['A building', `/buildings/${building}`], ['Monthly billing', `/buildings/${building}/billing/${MONTH}`], ['Add building', '/buildings/new'],
    ['Tenants', '/tenants'], ['A tenant', `/tenants/${homes[0].tenant}`], ['Add tenant', '/tenants/new'], ['Edit tenant', `/tenants/${homes[0].tenant}/edit`], ['Move out', `/tenants/${homes[0].tenant}/move-out`],
    ['Record payment', '/pay'], ['Payment of a tenant', `/pay/${homes[0].tenant}`], ['An invoice', `/invoices/${bill}`], ['Account', '/account']].map(([name, path]) => ({ name, path, signedIn: true })),
];

// What was found in the code: [problem, what happens, pages].
export const found = [
  ['The invoice files are made when the page opens', 'The page makes the picture and PDF of the invoice right away, so that Share is quick later. This is the likely reason why the page does not react at first.', 'An invoice'],
  ["Every tenant's account is loaded on its own", 'About 7 requests for each tenant, so more tenants will make these pages slower.', 'Home, Tenants, Monthly billing, Record payment, A building'],
];

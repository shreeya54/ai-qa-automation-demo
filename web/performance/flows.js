// What a landlord does in Rent Manage, for the performance tests (k6). The requests are the ones the app sends itself
// (seen in the browser, and in src/data). Shares are a guess: mostly looking, sometimes saving a payment.
// The two test landlords are signed in by e2e/tests/auth.setup.ts; their sessions stay in e2e/.auth, which is not in git.
const people = ['landlord', 'landlord2'].map((who) => {
  const { access_token, user } = JSON.parse(JSON.parse(open(`../e2e/.auth/${who}.json`)).origins.flatMap((o) => o.localStorage).find((x) => /auth-token$/.test(x.name)).value);
  return { id: user.id, headers: { Authorization: `Bearer ${access_token}` } };
});
const REST = '/rest/v1', MONTH = 208306, RENT = 2800000; // Ashwin 2083; amounts are in paisa
const id = () => crypto.randomUUID();
const some = (r) => r.status === 200 && r.json().length > 0; // an empty list is a wrong answer: every landlord has data here
const of = (list) => `in.(${list.join(',')})`;
const parts = (list, n = 50) => Array.from({ length: Math.ceil(list.length / n) }, (_, i) => list.slice(i * n, (i + 1) * n));

// For each landlord a building with tenants, each in their own unit and with a bill for the month. Each user pays for an
// own tenant, because two payments for one tenant at the same time are refused on purpose (T2).
export function prepare({ send, rows, users }) {
  const n = Math.max(Math.ceil(users / people.length), rows);
  return people.map(({ headers }) => {
    const add = (table, body) => send('POST', `${REST}/${table}`, { headers, body });
    const building = id(), homes = Array.from({ length: n }, (_, i) => ({ unit: id(), tenant: id(), no: i + 1 }));
    add('buildings', { id: building, name: `QA PERF ${building.slice(0, 8)}` });
    for (const p of parts(homes, 500)) {
      add('units', p.map((h) => ({ id: h.unit, building_id: building, name: `Flat ${h.no}` })));
      add('unit_rents', p.map((h) => ({ unit_id: h.unit, amount: RENT, starts_from: MONTH })));
      add('tenants', p.map((h) => ({ id: h.tenant, building_id: building, name: `QA Tenant ${h.no}`, rent_timing: 'after', first_bill_month: MONTH, moved_in: '2026-09-17' })));
      add('tenant_units', p.map((h) => ({ tenant_id: h.tenant, unit_id: h.unit, start_date: '2026-09-17' })));
    }
    for (const p of parts(homes)) add('rpc/create_invoices', { p: { roundId: null, issueDate: '2026-12-01', invoices: p.map((h) => ({ expectedVersion: 0, draft: {
      tenantId: h.tenant, billingMonth: MONTH, previousDue: 0, previousDueLabel: 'Previous due', paidAheadApplied: 0, total: RENT, isFinal: false, moneyMoves: { removeSplitIds: [], addSplits: [], addLockedMonths: [], removeLockedMonthIds: [] },
      lines: [{ id: id(), unitId: h.unit, kind: 'rent', label: 'Rent', monthCovered: MONTH, details: '', amount: RENT, position: 1 }] } })) } });
    return { building, homes };
  });
}

const me = (data, user) => { const i = user % people.length, { homes } = data[i]; return { headers: people[i].headers, landlord: people[i].id, building: data[i].building, home: homes[Math.floor(user / people.length) % homes.length] }; };
const get = (headers, ...paths) => paths.map((p) => ['GET', `${REST}/${p}`, { headers, ok: some }]);
const maybe = (headers, ...paths) => paths.map((p) => ['GET', `${REST}/${p}`, { headers }]); // an empty list is fine here
const ids = (r) => r.json().map((x) => x.id);
const ACCOUNT = 'tenants?select=*&id=eq.';
// As loadAccount in src/data/account.ts, for each tenant: the tenant, then the money, then the lines. The app does this for
// every tenant on Home, Tenants and Record payment: three steps, after a first one whose first answer is the tenants.
const money = (headers, ...list) => list.flatMap((t) => [...get(headers, `tenant_units?select=*&tenant_id=eq.${t}`, `invoices?select=*&tenant_id=eq.${t}`), ...maybe(headers, `paid_ahead_months?select=*&tenant_id=eq.${t}`, `money_splits?select=*&tenant_id=eq.${t}`)]);
const lines = (headers) => (got) => { const m = got[got.length - 1]; return m.flatMap((_, i) => (i % 4 ? [] : get(headers, `invoice_lines?select=*&invoice_id=${of(ids(m[i + 1]))}`, `unit_rents?select=*&unit_id=${of(m[i].json().map((s) => s.unit_id))}`))); };
const accounts = (headers) => [(got) => get(headers, ...ids(got[0][0]).map((t) => ACCOUNT + t)), (got) => money(headers, ...ids(got[0][0])), lines(headers)];
const home = ({ together }, headers) => together('Open Home', [...get(headers, 'tenants?select=id,name,building_id,moved_out', 'tenant_units?select=tenant_id,unit_id,end_date', 'units?select=id,name', 'buildings?select=id,name&order=name.asc'), ...maybe(headers, 'billing_rounds?select=building_id,month,finished_at')], ...accounts(headers));
const tenants = ({ together }, headers) => together('Open Tenants', get(headers, 'tenants?select=id,name,phone,building_id,moved_out&order=name.asc', 'tenant_units?select=tenant_id,unit_id,start_date,end_date', 'units?select=id,name', 'buildings?select=id,name'), ...accounts(headers));
const buildings = ({ together }, headers) => together('Open Buildings', get(headers, 'buildings?select=id,name,address&archived_at=is.null&order=name.asc'), () => get(headers, 'units?select=id,building_id,name&archived_at=is.null'), (got) => get(headers, `tenant_units?select=unit_id,tenant_id&unit_id=${of(ids(got[1][0]))}&end_date=is.null`));
// As loadTenantPage in src/data/tenantpage.ts. Gives back the bill.
function tenant({ together }, headers, { tenant: t, unit }, building) {
  let no;
  together('Open a tenant', get(headers, `tenants?select=id,name,phone,building_id,rent_timing,billing_day,moved_out&id=eq.${t}`),
    () => [...get(headers, ACCOUNT + t, `buildings?select=name&id=eq.${building}`, `tenant_units?select=unit_id,end_date&tenant_id=eq.${t}`), ...maybe(headers, `payments?select=id,amount,paid_on,receipt_path&tenant_id=eq.${t}`, `deposit_entries?select=kind,amount&tenant_id=eq.${t}`)],
    () => money(headers, t), (got) => { no = ids(got[2][1])[0]; return lines(headers)(got); },
    () => get(headers, `units?select=id,name&id=eq.${unit}`));
  return no;
}
// As getInvoice in src/data/invoices.ts, and the account that the page loads beside it.
const bill = ({ together }, headers, { tenant: t, unit }, building, landlord, no) => together('Open the bill of a tenant', get(headers, `invoices?select=*&id=eq.${no}`),
  () => get(headers, `landlords?select=name,phone&id=eq.${landlord}`, `tenants?select=name,building_id&id=eq.${t}`, `invoice_lines?select=id,unit_id,kind,label,details,amount,position&invoice_id=eq.${no}&order=position.asc`, `invoices?select=id,billing_month,number&tenant_id=eq.${t}`),
  () => get(headers, `buildings?select=name&id=eq.${building}`, `units?select=id,name&id=eq.${unit}`),
  () => get(headers, `tenants?select=moved_out&id=eq.${t}`), () => get(headers, ACCOUNT + t), () => money(headers, t), lines(headers));
// As loadPayee in src/data/home.ts. Gives back the version of the tenant.
function payee({ together }, headers, { tenant: t, unit }) {
  let version;
  together('Open the payment form', get(headers, `tenants?select=id,name,moved_out&id=eq.${t}`), () => get(headers, ACCOUNT + t, `tenant_units?select=unit_id,end_date&tenant_id=eq.${t}`),
    (got) => { version = got[1][0].json()[0].version; return money(headers, t); }, lines(headers), () => get(headers, `units?select=id,name&id=eq.${unit}`));
  return version;
}

export const flows = {
  'See what is billed and who lives where': { share: 5, run(u) { const { headers } = me(u.data, u.user); home(u, headers); u.pause(2, 5); buildings(u, headers); u.pause(2, 5); } },
  'Look up a tenant': { share: 4, run(u) { const m = me(u.data, u.user); tenants(u, m.headers); u.pause(2, 5); const no = tenant(u, m.headers, m.home, m.building); u.pause(2, 5); bill(u, m.headers, m.home, m.building, m.landlord, no); u.pause(2, 5); } },
  'Record a payment': { share: 1, run(u) {
    const m = me(u.data, u.user); tenants(u, m.headers); u.pause(1, 3); // Record payment shows the same list as Tenants
    const version = payee(u, m.headers, m.home), payment = { id: id(), amount: 50000, paidOn: '2026-12-01', receiptPath: null };
    u.pause(3, 6);
    u.call('Save a payment', 'POST', `${REST}/rpc/save_money_change`, { headers: m.headers, body: { p: { tenantId: m.home.tenant, expectedVersion: version, removeSplitIds: [], addLockedMonths: [], removeLockedMonthIds: [], payment, addSplits: [{ id: id(), sourceKind: 'payment', sourceId: payment.id, targetKind: 'held', targetId: null, amount: payment.amount }] } } });
    u.pause(1, 3);
  } },
};

// In this order: the database refuses to remove a row that another one still needs.
export function cleanup({ send, data }) {
  data.forEach(({ building, homes }, i) => {
    const { headers } = people[i], drop = (path) => send('DELETE', `${REST}/${path}`, { headers });
    for (const p of parts(homes)) {
      const who = `tenant_id=${of(p.map((h) => h.tenant))}`, bills = send('GET', `${REST}/invoices?select=id&${who}`, { headers }).json().map((b) => b.id);
      for (const t of ['money_splits', 'payments', 'tenant_units']) drop(`${t}?${who}`);
      drop(`unit_rents?unit_id=${of(p.map((h) => h.unit))}`);
      if (bills.length) drop(`invoice_lines?invoice_id=${of(bills)}`);
      drop(`invoices?${who}`);
    }
    for (const t of ['tenants', 'units']) drop(`${t}?building_id=eq.${building}`);
    drop(`buildings?id=eq.${building}`);
  });
}

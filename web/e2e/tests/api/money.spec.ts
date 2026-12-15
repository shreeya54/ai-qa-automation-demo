// The rules for bills and money, over more than one call. R and Q numbers: docs/requirements.md. D numbers: docs/design.md,
// section 8. T2: docs/tech-stack.md, section 2. Not approved test cases yet: QA decides which become one.
import { expect, test } from '../../support/api';
import { change, house, invoiceOf, invoices, payment, send, split, ASHWIN, KARTIK, RENT } from '../../support/house';

test.use({ trace: 'off' }); // a trace keeps tokens
const tag = ['@api', '@functional'];
const expects = (description: string) => ({ annotation: { type: 'expected', description } }); // for the report

test.describe('Invoices', () => {
  test('a month cannot be billed twice (R28, D11)', { tag, ...expects('the second invoice is refused, and the tenant has one for the month') }, async ({ call, make }) => {
    const me = await make.person('landlord'), h = await house(me, make);
    expect((await call('POST /rpc/create_invoices', { as: me, body: invoices(invoiceOf(h, ASHWIN, 0)) })).status).toBe(200);

    const again = await call('POST /rpc/create_invoices', { as: me, body: invoices(invoiceOf(h, ASHWIN, 1)) });

    expect(again.status).toBe(400);
    expect(await send(me, make, 'GET', `/invoices?tenant_id=eq.${h.tenant}`)).toHaveLength(1);
  });

  test('invoice numbers follow each other, and a removed number is not used again (R33)', { tag, ...expects('numbers 1, 2, then 3 after number 2 was removed') }, async ({ call, make }) => {
    const me = await make.person('landlord'), h = await house(me, make);
    const bill = async (month: number, version: number) => {
      const [id] = (await call('POST /rpc/create_invoices', { as: me, body: invoices(invoiceOf(h, month, version)) })).json;
      return (await call('GET /invoices', { as: me, query: { id: `eq.${id}` } })).json[0];
    };
    const first = await bill(ASHWIN, 0), second = await bill(KARTIK, 1);
    expect((await call('POST /rpc/save_money_change', { as: me, body: change(h, 2, { deleteInvoiceId: second.id }) })).status).toBe(204);
    const third = await bill(KARTIK, 3);

    expect([second.number - first.number, third.number - first.number]).toEqual([1, 2]);
  });

  test('a landlord cannot set the next invoice number by hand (R33)', { tag, ...expects('400, and the number stays as it was') }, async ({ call, make }) => {
    const me = await make.person('landlord'), query = { id: `eq.${me.id}` };
    const before = (await call('GET /landlords', { as: me, query })).json[0].next_invoice_number;

    expect((await call('PATCH /landlords', { as: me, query, body: { next_invoice_number: before + 100 } })).status).toBe(400);
    expect((await call('GET /landlords', { as: me, query })).json[0].next_invoice_number).toBe(before);
  });

  test('the total of an invoice cannot be typed over (R54, R55)', { tag, ...expects('the change is refused, and the total stays as it was') }, async ({ call, make }) => {
    const me = await make.person('landlord'), { row } = await house(me, make, { bill: true }), query = { id: `eq.${row.invoices}` };

    const a = await call('PATCH /invoices', { as: me, query: { ...query, select: 'number,total' }, body: { total: 1 } });

    expect((await send(me, make, 'GET', `/invoices?id=eq.${row.invoices}`))[0].total, 'the total afterwards').toBe(RENT);
    expect(a.status).not.toBe(200);
  });

  test('a round is saved completely or not at all (T2)', { tag, ...expects('400 when one of two invoices is wrong, and neither is saved') }, async ({ call, make }) => {
    const me = await make.person('landlord'), h = await house(me, make), next = invoiceOf(h, KARTIK, 0);
    next.draft.total += 1; // the second invoice does not add up

    expect((await call('POST /rpc/create_invoices', { as: me, body: invoices(invoiceOf(h, ASHWIN, 0), next) })).status).toBe(400);
    expect((await call('GET /invoices', { as: me, query: { tenant_id: `eq.${h.tenant}` } })).json).toEqual([]);
  });

  test('only the newest invoice of a tenant can be removed (D9)', { tag, ...expects('400 for the older one, and both are still there') }, async ({ call, make }) => {
    const me = await make.person('landlord'), h = await house(me, make);
    const [first] = (await call('POST /rpc/create_invoices', { as: me, body: invoices(invoiceOf(h, ASHWIN, 0), invoiceOf(h, KARTIK, 0)) })).json;

    expect((await call('POST /rpc/save_money_change', { as: me, body: change(h, 1, { deleteInvoiceId: first }) })).status).toBe(400);
    expect((await call('GET /invoices', { as: me, query: { tenant_id: `eq.${h.tenant}` } })).json).toHaveLength(2);
  });
});

test.describe('Payments and deposits', () => {
  const saved = (h: { tenant: string }) => ({ tenant_id: `eq.${h.tenant}` });

  test('a payment sent twice is saved once (double tap)', { tag, ...expects('both times 204, and one payment') }, async ({ call, make }) => {
    const me = await make.person('landlord'), h = await house(me, make), p = payment(50_000);
    const body = change(h, 0, { payment: p, addSplits: [split(p.id, 'held', null, p.amount)] });

    expect((await call('POST /rpc/save_money_change', { as: me, body })).status).toBe(204);
    expect((await call('POST /rpc/save_money_change', { as: me, body })).status).toBe(204);

    expect((await call('GET /payments', { as: me, query: saved(h) })).json).toEqual([expect.objectContaining({ id: p.id, amount: 50_000 })]);
  });

  test('a change made on old figures is refused, and nothing is saved (T2)', { tag, ...expects('400 with the code RM001, and one payment') }, async ({ call, make }) => {
    const me = await make.person('landlord'), h = await house(me, make), held = () => { const p = payment(50_000); return change(h, 0, { payment: p, addSplits: [split(p.id, 'held', null, p.amount)] }); };
    expect((await call('POST /rpc/save_money_change', { as: me, body: held() })).status).toBe(204);

    const late = await call('POST /rpc/save_money_change', { as: me, body: held() }); // from another device that still shows the old figures

    expect(late.status).toBe(400);
    expect(late.json.code).toBe('RM001');
    expect((await call('GET /payments', { as: me, query: saved(h) })).json).toHaveLength(1);
  });

  for (const [what, amount, parts] of [['does not add up', 50_000, 49_999], ['is 0', 0, 0], ['is below 0', -50_000, -50_000]] as const)
    test(`a payment that ${what} is refused, and nothing is saved (T2)`, { tag, ...expects('400, and no payment is saved') }, async ({ call, make }) => {
      const me = await make.person('landlord'), h = await house(me, make), p = payment(amount);

      const a = await call('POST /rpc/save_money_change', { as: me, body: change(h, 0, { payment: p, addSplits: [split(p.id, 'held', null, parts)] }) });

      expect(a.status).toBe(400);
      expect((await call('GET /payments', { as: me, query: saved(h) })).json).toEqual([]);
    });

  test('more than the open amount cannot be paid on an invoice line (T2)', { tag, ...expects('400, and no payment is saved') }, async ({ call, make }) => {
    const me = await make.person('landlord'), h = await house(me, make), bill = invoiceOf(h, ASHWIN, 0), p = payment(RENT + 1);
    expect((await call('POST /rpc/create_invoices', { as: me, body: invoices(bill) })).status).toBe(200);

    const a = await call('POST /rpc/save_money_change', { as: me, body: change(h, 1, { payment: p, addSplits: [split(p.id, 'line', bill.draft.lines[0].id, p.amount)] }) });

    expect(a.status).toBe(400);
    expect((await call('GET /payments', { as: me, query: saved(h) })).json).toEqual([]);
  });

  test('a payment cannot be saved past the check of the money (T2, R53)', { tag, ...expects('it is refused: a payment is saved together with what it paid') }, async ({ call, make }) => {
    const me = await make.person('landlord'), h = await house(me, make);

    const a = await call('POST /payments', { as: me, body: { tenant_id: h.tenant, amount: 50_000, paid_on: '2026-12-01' } });

    expect((await send(me, make, 'GET', `/payments?tenant_id=eq.${h.tenant}`)).map((p: { amount: number }) => p.amount), 'payments saved without saying what they paid').toEqual([]);
    expect([400, 401, 403]).toContain(a.status);
  });

  test('more deposit cannot go out than came in (R46)', { tag, ...expects('400, and no deposit is saved') }, async ({ call, make }) => {
    const me = await make.person('landlord'), h = await house(me, make), entry = (kind: string, amount: number) => ({ id: crypto.randomUUID(), kind, amount, date: '2026-12-01' });

    const a = await call('POST /rpc/save_money_change', { as: me, body: change(h, 0, { depositEntries: [entry('received', RENT), entry('returned', RENT + 1)] }) });

    expect(a.status).toBe(400);
    expect((await call('GET /deposit_entries', { as: me, query: saved(h) })).json).toEqual([]);
  });
});

test.describe('Buildings, units and tenants', () => {
  for (const [table, key] of [['buildings', 'building'], ['units', 'unit'], ['tenants', 'tenant']] as const)
    test(`${table} with bills cannot be removed (R6)`, { tag, ...expects('409, and it is still there') }, async ({ call, make }) => {
      const me = await make.person('landlord'), h = await house(me, make, { bill: true }), query = { id: `eq.${h[key]}` };

      expect((await call(`DELETE /${table}`, { as: me, query })).status).toBe(409);
      expect((await call(`GET /${table}`, { as: me, query })).json).toHaveLength(1);
    });

  test('a unit cannot have two tenants at the same time', { tag, ...expects('409') }, async ({ call, make }) => {
    const me = await make.person('landlord'), h = await house(me, make);
    const [second] = await send(me, make, 'POST', '/tenants', { building_id: h.building, name: 'QA Tenant 2', rent_timing: 'after' });

    make.cleanup(() => send(me, make, 'DELETE', `/tenant_units?tenant_id=eq.${second.id}`)); // none, when it is refused

    const a = await call('POST /tenant_units', { as: me, body: { tenant_id: second.id, unit_id: h.unit, start_date: '2026-12-01' } });

    expect(a.status).toBe(409);
  });

  test('the name of a landlord has at most 100 characters, the phone at most 20', { tag, ...expects('400 for 101 and 21, saved with 100 and 20') }, async ({ call, make }) => {
    const me = await make.person('landlord'), query = { id: `eq.${me.id}` }, before = (await call('GET /landlords', { as: me, query })).json[0];
    make.cleanup(() => send(me, make, 'PATCH', `/landlords?id=eq.${me.id}`, { name: before.name, phone: before.phone }));

    expect((await call('PATCH /landlords', { as: me, query, body: { name: 'x'.repeat(101) } })).status).toBe(400);
    expect((await call('PATCH /landlords', { as: me, query, body: { phone: '9'.repeat(21) } })).status).toBe(400);
    expect((await call('PATCH /landlords', { as: me, query, body: { name: 'x'.repeat(100), phone: '9'.repeat(20) } })).status).toBe(200);
  });
});

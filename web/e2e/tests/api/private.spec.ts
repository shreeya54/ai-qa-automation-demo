// "One landlord can never see another's data" (docs/requirements.md Q5), tried on every table with real rows.
import { expect, ops, test, type Person } from '../../support/api';
import { changes } from '../../support/endpoints';
import { house, send } from '../../support/house';

test.use({ trace: 'off' }); // a trace keeps tokens

const tables = [...new Set(ops.map((o) => o.path.slice(1)))].filter((t) => !t.startsWith('rpc/'));

const tag = ['@api', '@security'];
const expects = (description: string) => ({ annotation: { type: 'expected', description } }); // for the report

test.describe('Private data of a landlord (Q5)', () => {
  for (const table of tables) {
    const says = table.replaceAll('_', ' ');

    test(`only the landlord can read their own ${says}`, { tag, ...expects('the landlord gets their row; another landlord and somebody who is not signed in get an empty list') }, async ({ call, make }) => {
      const me = await make.person('landlord'), other = await make.person('landlord', 2);
      const id = table === 'landlords' ? me.id : (await house(me, make, { bill: true })).row[table];
      const read = (as?: Person) => call(`GET /${table}`, { as, query: { id: `eq.${id}` } });

      const mine = await read(me);
      expect(mine.json).toEqual([expect.objectContaining({ id })]);
      expect(mine.differs, 'the fields and types of the spec').toEqual([]);

      expect((await read(other)).json, 'what another landlord sees').toEqual([]);
      expect((await read()).json, 'what somebody who is not signed in sees').toEqual([]);
    });

    test(`nobody else can change the ${says} of a landlord`, { tag, ...expects('another landlord and somebody who is not signed in change nothing, and the row stays as it was') }, async ({ call, make }) => {
      const me = await make.person('landlord'), other = await make.person('landlord', 2);
      const id = table === 'landlords' ? me.id : (await house(me, make, { bill: true })).row[table], query = { id: `eq.${id}` };
      const now = () => send(me, make, 'GET', `/${table}?id=eq.${id}`), before = await now();
      expect(before).toHaveLength(1);

      for (const as of [other, undefined]) expect((await call(`PATCH /${table}`, { as, query, body: changes[table] })).json, 'rows changed').toEqual([]);

      expect(await now(), 'the row afterwards').toEqual(before);
    });
  }

  for (const table of tables.filter((t) => t !== 'landlords'))
    test(`nobody else can remove the ${table.replaceAll('_', ' ')} of a landlord`, { tag, ...expects('another landlord and somebody who is not signed in remove nothing, and the row is still there') }, async ({ call, make }) => {
      const me = await make.person('landlord'), other = await make.person('landlord', 2), { row } = await house(me, make, { bill: true });

      for (const as of [other, undefined]) expect((await call(`DELETE /${table}`, { as, query: { id: `eq.${row[table]}` } })).json, 'rows removed').toEqual([]);

      expect(await send(me, make, 'GET', `/${table}?id=eq.${row[table]}`), 'the row afterwards').toHaveLength(1);
    });

  test('a landlord cannot add a building in the name of another landlord', { tag, ...expects('403') }, async ({ call, make }) => {
    const me = await make.person('landlord'), other = await make.person('landlord', 2);

    make.cleanup(() => send(me, make, 'DELETE', '/buildings?name=eq.QA%20not%20mine')); // none, when it is refused

    const a = await call('POST /buildings', { as: other, body: { name: 'QA not mine', landlord_id: me.id } });

    expect(a.status).toBe(403);
  });

  test('a landlord cannot add a unit to the building of another landlord', { tag, ...expects('409') }, async ({ call, make }) => {
    const me = await make.person('landlord'), other = await make.person('landlord', 2), { building } = await house(me, make);

    make.cleanup(() => send(other, make, 'DELETE', `/units?building_id=eq.${building}`)); // none, when it is refused

    const a = await call('POST /units', { as: other, body: { building_id: building, name: 'QA not mine' } });

    expect(a.status).toBe(409);
  });

  test('a landlord cannot save a payment for the tenant of another landlord', { tag, ...expects('400, and the tenant stays as it was') }, async ({ call, make }) => {
    const me = await make.person('landlord'), other = await make.person('landlord', 2), h = await house(me, make);

    const a = await call('POST /rpc/save_money_change', { as: other, body: { p: { tenantId: h.tenant, expectedVersion: 0, removeSplitIds: [], addSplits: [], addLockedMonths: [], removeLockedMonthIds: [], movedOut: '2026-12-01' } } });

    expect(a.status).toBe(400);
    expect((await send(me, make, 'GET', `/tenants?id=eq.${h.tenant}`))[0]).toMatchObject({ moved_out: null, version: 0 });
  });

  test('a session that was changed by hand is refused', { tag, ...expects('401') }, async ({ call, make }) => {
    const me = await make.person('landlord'), other = await make.person('landlord', 2);
    // The session of one landlord with the ID of the other one written in it; the signature no longer fits.
    const [head, claims, signature] = me.headers.Authorization.replace('Bearer ', '').split('.');
    const forged = Buffer.from(JSON.stringify({ ...JSON.parse(Buffer.from(claims, 'base64url').toString()), sub: other.id })).toString('base64url');

    const a = await call('GET /buildings', { headers: { Authorization: `Bearer ${head}.${forged}.${signature}` } });

    expect(a.status).toBe(401);
  });
});

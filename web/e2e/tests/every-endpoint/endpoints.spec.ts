// Every endpoint of the API spec, for every role. Nothing is written here by hand: the checks come from
// e2e/api/openapi.json and the list in support/endpoints.ts, so a changed spec changes the tests.
import { badInput, endpoints, roles, type Endpoint } from '../../support/endpoints';
import { expectAnswer, ops, short, test, type Answer, type Make, type Person } from '../../support/api';
import { badPath, edgeBodies, edgeQueries, hasPath, unknownPath, validBody, validQuery, wrongBodies, wrongQueries } from '../../support/spec.mjs';

test.use({ trace: 'off' }); // a trace keeps passwords and tokens; the calls are kept, masked, next to each test

const said = (a: Answer) => `${a.status} ${a.text ? short(a.json ?? a.text) : '(empty)'}`;
const or = (list: unknown[]) => list.join(' or ');

test('every endpoint of the spec is in support/endpoints.ts', { tag: ['@every-endpoint', '@api', '@coverage'] }, async ({}, info) => {
  const missing = ops.filter((o) => !endpoints.some((e) => e.op === o.key)).map((o) => o.key), old = endpoints.filter((e) => !ops.some((o) => o.key === e.op)).map((e) => e.op);
  expectAnswer(info, 'the list and the spec name the same endpoints', !missing.length && !old.length, [missing.length && `not in the list: ${missing.join(', ')}`, old.length && `not in the spec: ${old.join(', ')}`].filter(Boolean).join('; ') || 'the same endpoints');
});

for (const op of ops) {
  const e = endpoints.find((x) => x.op === op.key) as Endpoint;
  if (!e) continue;
  const skip = (check: string) => e.skip?.[check] ?? e.skip?.all;
  const open = !e.as.length, first = e.as[0];
  const me = (make: Make, role = first, which = 1) => (open ? undefined : make.person(role, which));
  // A record of this person; when this person can have none, one of somebody who can.
  const record = async (make: Make, who?: Person): Promise<Record<string, unknown>> => {
    if (!hasPath(op)) return {};
    const found = (await e.record!(who as Person, make)) ?? (open ? undefined : await e.record!(await make.person(first), make));
    if (!found) throw new Error('"record" in support/endpoints.ts gave no ID');
    return found;
  };
  const body = async (make: Make, who?: Person) => (typeof e.body === 'function' ? await e.body(who as Person, make) : structuredClone(e.body) ?? validBody(op));
  const query = { ...validQuery(op), ...e.query };
  const wrong = open && op.responses[401] ? [...badInput, 401] : badInput; // a sign-in may answer wrong input as a wrong password
  const ok = Object.keys(op.responses).filter((c) => /^2/.test(c));
  // What a successful call made is removed again, also when it should have been refused.
  const undo = (a: Answer, make: Make, who?: Person) => { if (a.status < 300 && e.undo) make.cleanup(() => e.undo!(a.json, who as Person, make)); };
  const tag = (...more: string[]) => ['@every-endpoint', '@api', ...more];

  test.describe(op.key, () => {
    for (const role of open ? [''] : e.as)
      test(`answers ${role ? `a ${role} ` : ''}as the spec says`, { tag: tag(...(op.method === 'GET' ? ['@smoke'] : [])) }, async ({ call, make }, info) => {
        test.skip(!!skip('answers'), skip('answers'));
        const who = await me(make, role), path = await record(make, who);
        const a = await call(op.key, { as: who, path, query, body: await body(make, who) });
        undo(a, make, who);
        expectAnswer(info, `${or(ok)}, with the fields and types of the spec`, ok.some((c) => c === String(a.status) || c === '2XX' && a.status < 300) && !a.differs.length, a.differs.length && a.status < 300 ? a.differs.join('; ') : said(a));
      });

    const refused = { signedOut: e.refused?.signedOut ?? [401], otherRole: e.refused?.otherRole ?? [403, 404], otherPerson: e.refused?.otherPerson ?? [403, 404] };
    if (op.secured)
      test('refuses somebody who is not signed in', { tag: tag('@security') }, async ({ call, make }, info) => {
        test.skip(!!skip('signedOut'), skip('signedOut'));
        const who = await me(make), path = await record(make, who);
        const a = await call(op.key, { path, query, body: await body(make, who) });
        undo(a, make, who);
        expectAnswer(info, or(refused.signedOut), refused.signedOut.includes(a.status), said(a));
      });

    for (const role of open ? [] : roles.filter((r) => !e.as.includes(r)))
      test(`refuses a ${role}`, { tag: tag('@security') }, async ({ call, make }, info) => {
        test.skip(!!skip('otherRole'), skip('otherRole'));
        const who = await make.person(role), path = await record(make, who);
        const a = await call(op.key, { as: who, path, query, body: await body(make, who) });
        undo(a, make, who);
        expectAnswer(info, or(refused.otherRole), refused.otherRole.includes(a.status), said(a));
      });

    for (const role of hasPath(op) ? e.own ?? [] : [])
      test(`refuses a ${role} the record of somebody else`, { tag: tag('@security') }, async ({ call, make }, info) => {
        test.skip(!!skip('otherPerson'), skip('otherPerson'));
        const owner = await make.person(role, 2), path = await record(make, owner), who = await make.person(role);
        const a = await call(op.key, { as: who, path, query, body: await body(make, who) });
        undo(a, make, who);
        expectAnswer(info, or(refused.otherPerson), refused.otherPerson.includes(a.status), said(a));
      });

    if (hasPath(op)) {
      test('says "not found" for a record that does not exist', { tag: tag() }, async ({ call, make }, info) => {
        test.skip(!!skip('unknown'), skip('unknown'));
        const who = await me(make);
        const a = await call(op.key, { as: who, path: unknownPath(op), query, body: await body(make, who) });
        expectAnswer(info, '404', a.status === 404, said(a));
      });
      const bad = badPath(op);
      if (bad)
        test(`refuses an ID that is not one ("${bad.name}": "not-an-id")`, { tag: tag() }, async ({ call, make }, info) => {
          test.skip(!!skip('badId'), skip('badId'));
          const who = await me(make);
          const a = await call(op.key, { as: who, path: bad.values, query, body: await body(make, who) });
          expectAnswer(info, or([404, ...badInput]), [404, ...badInput].includes(a.status), said(a));
        });
    }

    for (const w of wrongBodies(op) as { name: string; raw?: string; change?: (b: unknown) => unknown }[])
      test(`refuses wrong input: ${w.name}`, { tag: tag() }, async ({ call, make }, info) => {
        test.skip(!!skip('input') || !!skip(w.name), skip('input') ?? skip(w.name));
        const who = await me(make), path = await record(make, who);
        const a = await call(op.key, { as: who, path, query, ...(w.raw ? { raw: w.raw } : { body: w.change!(await body(make, who)) }) });
        undo(a, make, who);
        expectAnswer(info, `${or(wrong)}, with a message`, wrong.includes(a.status) && a.text.length > 0, said(a));
      });
    for (const w of wrongQueries(op) as { name: string; change: (q: Record<string, string>) => Record<string, string> }[])
      test(`refuses a wrong address: ${w.name}`, { tag: tag() }, async ({ call, make }, info) => {
        test.skip(!!skip('query') || !!skip(w.name), skip('query') ?? skip(w.name));
        const who = await me(make), path = await record(make, who);
        const a = await call(op.key, { as: who, path, query: w.change(query), body: await body(make, who) });
        undo(a, make, who);
        expectAnswer(info, `${or(wrong)}, with a message`, wrong.includes(a.status) && a.text.length > 0, said(a));
      });

    for (const [list, what] of [[edgeBodies(op), 'body'], [edgeQueries(op), 'query']] as const)
      for (const w of list as { name: string; change: (v: any) => any }[])
        test(`accepts a value on the limit: ${w.name}`, { tag: tag() }, async ({ call, make }, info) => {
          test.skip(!!skip('limits') || !!skip(w.name), skip('limits') ?? skip(w.name));
          const who = await me(make), path = await record(make, who), b = await body(make, who);
          const a = await call(op.key, { as: who, path, query: what === 'query' ? w.change(query) : query, body: what === 'body' ? w.change(b) : b });
          undo(a, make, who);
          expectAnswer(info, or(ok), a.status < 300 && a.status >= 200, said(a));
        });
  });
}

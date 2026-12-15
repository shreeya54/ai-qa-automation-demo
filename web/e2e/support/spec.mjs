// Reads the API spec (e2e/api/openapi.json) and works out what to send: a valid request, and every kind of wrong one.
// No dependencies, so the skill's own script uses it too.
import { randomUUID } from 'node:crypto';

const METHODS = ['get', 'post', 'put', 'patch', 'delete', 'head'];
const clone = (v) => (v === undefined ? undefined : structuredClone(v));
const isObject = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);

// ---------- reading ----------
// $refs filled in; OpenAPI 3.0's own words (nullable, exclusiveMinimum: true) as JSON Schema says them.
// ponytail: a schema that contains itself is cut at the second round, and entities that all point to each other are cut
// less deep (they would grow without end), so what is deeper is not checked.
export function resolve(doc, node) {
  for (let deep = 12; ; deep--) {
    const left = { refs: 1000 }, out = expand(doc, node, [], deep, left);
    if (left.refs >= 0 || deep === 1) return out;
  }
}
function expand(doc, node, seen, deep, left) {
  if (Array.isArray(node)) return node.map((n) => expand(doc, n, seen, deep, left));
  if (!isObject(node)) return node;
  if (typeof node.$ref === 'string') {
    if (seen.includes(node.$ref) || seen.length >= deep || (deep > 1 && --left.refs < 0)) return {};
    const target = node.$ref.replace(/^#\//, '').split('/').reduce((o, k) => o?.[decodeURIComponent(k).replace(/~1/g, '/').replace(/~0/g, '~')], doc);
    if (!node.$ref.startsWith('#/') || target === undefined) throw new Error(`The spec points to ${node.$ref}, which is not in it. Join its files into one first.`);
    return expand(doc, target, [...seen, node.$ref], deep, left);
  }
  const out = Object.fromEntries(Object.entries(node).map(([k, v]) => [k, /^examples?$/.test(k) ? v : expand(doc, v, seen, deep, left)]));
  if (out.nullable === true && typeof out.type === 'string') { out.type = [out.type, 'null']; if (Array.isArray(out.enum) && !out.enum.includes(null)) out.enum = [...out.enum, null]; }
  if (typeof out.nullable === 'boolean') delete out.nullable;
  for (const [x, m] of [['exclusiveMinimum', 'minimum'], ['exclusiveMaximum', 'maximum']]) {
    if (out[x] === true) { out[x] = out[m]; delete out[m]; } else if (out[x] === false) delete out[x];
  }
  // A nullable reference: { nullable: true, allOf: [{ $ref }] }.
  if (node.nullable === true && !out.type && (out.allOf || out.oneOf || out.anyOf)) return { anyOf: [out, { type: 'null' }] };
  return out;
}
// For an answer: a field that is only written (a password) is not expected in it, also when it is required.
const forAnswer = (s) => {
  if (Array.isArray(s)) return s.map(forAnswer);
  if (!isObject(s)) return s;
  const out = Object.fromEntries(Object.entries(s).map(([k, v]) => [k, /^(examples?|enum|const|default)$/.test(k) ? v : forAnswer(v)]));
  if (Array.isArray(out.required) && isObject(out.properties)) out.required = out.required.filter((k) => !plain(out.properties[k]).writeOnly);
  return out;
};

// The path the API lives under: servers[0].url "https://host/api/v1" gives "/api/v1".
export function basePath(doc) {
  const s = doc.servers?.[0];
  if (!s?.url) return '';
  const url = s.url.replace(/\{(\w+)\}/g, (_, k) => s.variables?.[k]?.default ?? '');
  try { return new URL(url, 'http://x').pathname.replace(/\/+$/, ''); } catch { return ''; }
}

// allOf joined, the first of oneOf and anyOf taken: one plain schema to build values from.
export function plain(schema = {}) {
  let s = schema;
  if (s.oneOf || s.anyOf) { const { oneOf, anyOf, ...rest } = s; s = { ...rest, ...plain((oneOf ?? anyOf).find((x) => x.type !== 'null') ?? {}) }; }
  if (!s.allOf) return s;
  const { allOf, ...rest } = s;
  return [...allOf.map(plain), rest].reduce((a, b) => ({ ...a, ...b, properties: { ...a.properties, ...b.properties }, required: [...new Set([...(a.required ?? []), ...(b.required ?? [])])] }), {});
}
export const typeOf = (s) => {
  const t = Array.isArray(s.type) ? s.type.find((x) => x !== 'null') : s.type;
  return t ?? (s.properties ? 'object' : s.items ? 'array' : s.enum ? (typeof s.enum.find((x) => x !== null)) : undefined);
};
const jsonOf = (content = {}) => Object.entries(content).find(([t]) => /\bjson\b|\+json/.test(t)) ?? Object.entries(content)[0];

// Every operation: { key: 'GET /invoices/{id}', method, path, group, summary, secured, params, body, responses }.
export function operations(doc) {
  const out = [];
  for (const [path, raw] of Object.entries(doc.paths ?? {})) {
    const item = raw.$ref ? resolve(doc, raw) : raw;
    for (const method of METHODS.filter((m) => item[m])) {
      const op = item[method], params = new Map();
      for (const p of [...(item.parameters ?? []), ...(op.parameters ?? [])].map((x) => resolve(doc, x))) params.set(`${p.in}:${p.name}`, { name: p.name, in: p.in, required: !!p.required || p.in === 'path', schema: plain(p.schema ?? jsonOf(p.content)?.[1]?.schema ?? {}), example: p.example });
      const req = op.requestBody && resolve(doc, op.requestBody), media = jsonOf(req?.content);
      const security = op.security ?? doc.security ?? [];
      out.push({
        key: `${method.toUpperCase()} ${path}`, method: method.toUpperCase(), path, group: op.tags?.[0] ?? (path.split('/').find((x) => x && !x.startsWith('{')) || 'API'),
        summary: op.summary ?? op.operationId ?? '', description: op.description ?? '', deprecated: !!op.deprecated,
        secured: security.length > 0 && !security.some((s) => !Object.keys(s).length),
        params: [...params.values()],
        body: media && { type: media[0], required: !!req.required, schema: plain(media[1].schema ?? {}), example: media[1].example ?? Object.values(media[1].examples ?? {})[0]?.value },
        responses: Object.fromEntries(Object.entries(op.responses ?? {}).map(([code, r]) => { const a = resolve(doc, r), m = jsonOf(a.content); return [code.toUpperCase(), { description: a.description ?? '', type: m?.[0] ?? '', schema: forAnswer(m?.[1]?.schema) }]; })),
      });
    }
  }
  return out;
}
// What the spec says about one status: its own entry, then 4XX, then default.
export const answerFor = (op, status) => op.responses[status] ?? op.responses[`${String(status)[0]}XX`] ?? op.responses.DEFAULT;

// ---------- a valid request ----------
const FORMATS = { date: () => '2026-12-01', 'date-time': () => '2026-12-01T09:00:00Z', time: () => '09:00:00Z', uuid: () => randomUUID(), email: () => `qa-${randomUUID().slice(0, 8)}@example.test`, uri: () => 'https://example.test/qa', url: () => 'https://example.test/qa', ipv4: () => '192.0.2.1', hostname: () => 'example.test', byte: () => 'cWE=' };
export function example(schema = {}, name = 'value') {
  const s = plain(schema), type = typeOf(s);
  if (s.format === 'email') return FORMATS.email(); // a new one each time: an email is often unique
  if (s.example !== undefined) return clone(s.example);
  if (Array.isArray(s.examples) && s.examples.length) return clone(s.examples[0]);
  if (s.const !== undefined) return s.const;
  if (s.default !== undefined && s.default !== null) return clone(s.default);
  if (s.enum) return s.enum.find((x) => x !== null);
  if (type === 'object') return Object.fromEntries(Object.entries(s.properties ?? {}).filter(([k, p]) => !plain(p).readOnly && (s.required ?? []).includes(k)).map(([k, p]) => [k, example(p, k)]));
  if (type === 'array') return Array.from({ length: Math.max(1, s.minItems ?? 0) }, () => example(s.items, name));
  if (type === 'boolean') return true;
  if (type === 'integer' || type === 'number') {
    const step = s.multipleOf ?? 1, low = s.minimum ?? (s.exclusiveMinimum !== undefined ? s.exclusiveMinimum + step : undefined), high = s.maximum ?? (s.exclusiveMaximum !== undefined ? s.exclusiveMaximum - step : undefined);
    return low !== undefined ? Math.ceil(low / step) * step : high !== undefined ? Math.min(step, high) : step;
  }
  if (FORMATS[s.format]) return FORMATS[s.format]();
  const text = sized(`QA ${name}`, s.minLength ?? 0, s.maxLength);
  if (s.pattern && !new RegExp(s.pattern, 'u').test(text)) throw new Error(`"${name}" follows the pattern ${s.pattern} and the spec gives no example. Give a "body" for this endpoint in support/endpoints.ts.`);
  return text;
}
const sized = (text, min, max = Infinity) => text.padEnd(min, 'x').slice(0, max);
export const validBody = (op) => (op.body ? clone(op.body.example) ?? example(op.body.schema, 'body') : undefined);

// ---------- wrong requests ----------
const set = (path, value) => (body) => {
  const out = clone(body), at = path.slice(0, -1).reduce((o, k) => (isObject(o[k]) ? o[k] : (o[k] = {})), out);
  if (value === undefined) delete at[path.at(-1)]; else at[path.at(-1)] = value;
  return out;
};
const WRONG = { string: [12345, 'a number, not text'], integer: ['abc', 'text, not a number'], number: ['abc', 'text, not a number'], boolean: ['maybe', 'text, not true or false'], array: ['abc', 'text, not a list'], object: ['abc', 'text, not an object'] };
const BAD_FORMAT = { email: 'not-an-email', date: '2026-13-45', 'date-time': 'not-a-date', uuid: 'not-a-uuid', uri: 'not a link' };

// What is wrong with one value, from its schema: [what, value]. forText: in an address, where everything is text.
function wrongValues(s, forText) {
  const type = typeOf(s), out = [];
  if (forText && (type === 'array' || type === 'object')) return out; // ?ids=abc is a right list of one
  if (WRONG[type] && !(forText && type === 'string')) out.push([`is ${WRONG[type][1]}`, WRONG[type][0]]);
  if (s.enum) { if (type === 'string') out.push([`is not one of ${s.enum.filter((x) => x !== null).join(', ')}`, 'NOT-A-VALUE']); return out; }
  if (type === 'string') {
    if (s.minLength > 0) out.push([s.minLength === 1 ? 'is empty' : `has ${s.minLength - 1} characters (at least ${s.minLength})`, 'x'.repeat(s.minLength - 1)]);
    if (s.maxLength !== undefined && s.maxLength <= 100_000) out.push([`has ${s.maxLength + 1} characters (at most ${s.maxLength})`, 'x'.repeat(s.maxLength + 1)]);
    if (BAD_FORMAT[s.format]) out.push([`is not a valid ${s.format}`, BAD_FORMAT[s.format]]);
    if (s.pattern && !new RegExp(s.pattern, 'u').test('?!')) out.push(['does not follow the pattern', '?!']);
  }
  if (type === 'integer' || type === 'number') {
    if (type === 'integer') out.push(['is not a whole number', 1.5]);
    const step = type === 'integer' ? 1 : 0.01;
    if (s.minimum !== undefined) out.push([`is ${s.minimum - step} (at least ${s.minimum})`, s.minimum - step]);
    if (s.exclusiveMinimum !== undefined) out.push([`is ${s.exclusiveMinimum} (more than ${s.exclusiveMinimum})`, s.exclusiveMinimum]);
    if (s.maximum !== undefined) out.push([`is ${s.maximum + step} (at most ${s.maximum})`, s.maximum + step]);
    if (s.exclusiveMaximum !== undefined) out.push([`is ${s.exclusiveMaximum} (less than ${s.exclusiveMaximum})`, s.exclusiveMaximum]);
  }
  if (type === 'array' && s.minItems > 0) out.push([`has ${s.minItems - 1} items (at least ${s.minItems})`, Array.from({ length: s.minItems - 1 }, () => example(s.items))]);
  return out;
}
// Values exactly on a limit, which have to be accepted: [what, value].
function edgeValues(s) {
  const type = typeOf(s), out = [];
  if (s.enum || s.format || s.pattern) return out;
  if (type === 'string') {
    if (s.minLength > 0) out.push([`has ${s.minLength} character${s.minLength > 1 ? 's' : ''}, the fewest allowed`, 'x'.repeat(s.minLength)]);
    if (s.maxLength !== undefined && s.maxLength <= 100_000) out.push([`has ${s.maxLength} characters, the most allowed`, 'x'.repeat(s.maxLength)]);
  }
  if (type === 'integer' || type === 'number') {
    if (s.minimum !== undefined) out.push([`is ${s.minimum}, the lowest allowed`, s.minimum]);
    if (s.maximum !== undefined) out.push([`is ${s.maximum}, the highest allowed`, s.maximum]);
  }
  return out;
}
function fields(schema, path = [], depth = 0) {
  const s = plain(schema);
  if (typeOf(s) !== 'object' || depth > 2) return [];
  return Object.entries(s.properties ?? {}).map(([k, p]) => [k, plain(p)]).filter(([, p]) => !p.readOnly)
    .flatMap(([k, p]) => [{ path: [...path, k], schema: p, required: (s.required ?? []).includes(k) }, ...((s.required ?? []).includes(k) ? fields(p, [...path, k], depth + 1) : [])]);
}
// Every wrong body: { name: 'title has 61 characters (at most 60)', change: (validBody) => wrongBody }, or raw text.
export function wrongBodies(op) {
  if (!op.body || !/json/.test(op.body.type)) return [];
  const out = [], all = fields(op.body.schema);
  for (const f of all) {
    const name = f.path.join('.');
    if (f.required) out.push({ name: `${name} is missing`, change: set(f.path, undefined) });
    for (const [what, value] of wrongValues(f.schema, false)) out.push({ name: `${name} ${what}`, change: set(f.path, value) });
  }
  if (all.some((f) => f.required)) out.push({ name: 'the body is an empty object', change: () => ({}) });
  if (typeOf(op.body.schema) === 'object') out.push({ name: 'the body is a list, not an object', change: () => [] });
  out.push({ name: 'the body is not JSON', raw: '{"broken": ' });
  return out;
}
export const edgeBodies = (op) => (op.body && /json/.test(op.body.type) ? fields(op.body.schema).flatMap((f) => edgeValues(f.schema).map(([what, value]) => ({ name: `${f.path.join('.')} ${what}`, change: set(f.path, value) }))) : []);
const inQuery = (op) => op.params.filter((p) => p.in === 'query');
export const wrongQueries = (op) => inQuery(op).flatMap((p) => [...(p.required ? [{ name: `${p.name} is missing`, change: ({ [p.name]: _, ...q }) => q }] : []), ...wrongValues(p.schema, true).filter(([, v]) => v !== '').map(([what, v]) => ({ name: `${p.name} ${what}`, change: (q) => ({ ...q, [p.name]: String(v) }) }))]);
export const edgeQueries = (op) => inQuery(op).flatMap((p) => edgeValues(p.schema).map(([what, v]) => ({ name: `${p.name} ${what}`, change: (q) => ({ ...q, [p.name]: String(v) }) })));
export const validQuery = (op) => Object.fromEntries(inQuery(op).filter((p) => p.required).map((p) => [p.name, String(p.example ?? example(p.schema, p.name))]));

// The header parameters that every call needs, such as X-Tenant-Id. Signing in is support/endpoints.ts's.
export const validHeaders = (op) => Object.fromEntries(op.params.filter((p) => p.in === 'header' && p.required && !/^(authorization|accept|content-type)$/i.test(p.name)).map((p) => [p.name.toLowerCase(), String(p.example ?? example(p.schema, p.name))]));

const inPath = (op) => op.params.filter((p) => p.in === 'path');
export const hasPath = (op) => /\{[^}]+\}/.test(op.path);
// An ID nobody has, and one that is not an ID at all.
export const unknownPath = (op) => Object.fromEntries(inPath(op).map((p) => [p.name, typeOf(p.schema) === 'integer' || typeOf(p.schema) === 'number' ? 999_999_999 : p.schema.format === 'uuid' ? '00000000-0000-4000-8000-000000000000' : 'qa-does-not-exist']));
export const badPath = (op) => { const p = inPath(op).find((x) => typeOf(x.schema) !== 'string' || x.schema.format === 'uuid'); return p && { name: p.name, values: { ...unknownPath(op), [p.name]: 'not-an-id' } }; };
export const fill = (path, values = {}) => path.replace(/\{([^}]+)\}/g, (_, k) => { if (values[k] === undefined) throw new Error(`${path} needs a value for "${k}". Give "record" for this endpoint in support/endpoints.ts.`); return encodeURIComponent(values[k]); });

// ---------- other formats into OpenAPI 3 ----------
// Swagger 2.0: host and basePath become servers, body and formData parameters a requestBody, definitions components.
export function fromSwagger2(doc) {
  const d = JSON.parse(JSON.stringify(doc).replaceAll('#/definitions/', '#/components/schemas/').replaceAll('#/parameters/', '#/components/parameters/').replaceAll('#/responses/', '#/components/responses/'));
  const KEEP = ['name', 'in', 'required', 'description'];
  const param = (p) => { if (p.$ref || p.in === 'body' || p.in === 'formData') return p; const { type, ...s } = Object.fromEntries(Object.entries(p).filter(([k]) => !KEEP.includes(k))); return { ...Object.fromEntries(Object.entries(p).filter(([k]) => KEEP.includes(k))), schema: s.schema ?? { type, ...s } }; };
  const answer = (r, types) => { if (r.$ref || !r.schema) return r; const { schema, examples, ...rest } = r; return { ...rest, content: Object.fromEntries(types.map((t) => [t, { schema }])) }; };
  const shared = d.parameters ?? {};
  const out = { openapi: '3.0.3', info: d.info, servers: [{ url: d.host ? `${d.schemes?.includes('https') ? 'https' : d.schemes?.[0] ?? 'https'}://${d.host}${d.basePath ?? ''}` : d.basePath ?? '/' }], ...(d.security ? { security: d.security } : {}), ...(d.tags ? { tags: d.tags } : {}), paths: {},
    components: { schemas: d.definitions ?? {}, parameters: Object.fromEntries(Object.entries(shared).filter(([, p]) => !['body', 'formData'].includes(p.in)).map(([k, p]) => [k, param(p)])), responses: Object.fromEntries(Object.entries(d.responses ?? {}).map(([k, r]) => [k, answer(r, d.produces ?? ['application/json'])])),
      securitySchemes: Object.fromEntries(Object.entries(d.securityDefinitions ?? {}).map(([k, s]) => [k, s.type === 'basic' ? { type: 'http', scheme: 'basic' } : s.type === 'oauth2' ? { type: 'http', scheme: 'bearer' } : s])) } };
  for (const [path, item] of Object.entries(d.paths ?? {})) {
    const to = (out.paths[path] = {});
    for (const [m, op] of Object.entries(item)) {
      if (!METHODS.includes(m)) continue;
      const all = [...(item.parameters ?? []), ...(op.parameters ?? [])].map((p) => (p.$ref ? shared[p.$ref.split('/').pop()] ?? p : p));
      const body = all.find((p) => p.in === 'body'), form = all.filter((p) => p.in === 'formData');
      const { consumes, produces, schemes, parameters, responses, ...rest } = op, takes = consumes ?? d.consumes ?? ['application/json'], gives = produces ?? d.produces ?? ['application/json'];
      to[m] = { ...rest, parameters: all.filter((p) => !['body', 'formData'].includes(p.in)).map(param), responses: Object.fromEntries(Object.entries(responses ?? {}).map(([c, r]) => [c, answer(r, gives)])) };
      if (body) to[m].requestBody = { required: !!body.required, content: Object.fromEntries(takes.map((t) => [t, { schema: body.schema }])) };
      if (form.length) to[m].requestBody = { required: form.some((p) => p.required), content: { [form.some((p) => p.type === 'file') ? 'multipart/form-data' : 'application/x-www-form-urlencoded']: { schema: { type: 'object', required: form.filter((p) => p.required).map((p) => p.name), properties: Object.fromEntries(form.map((p) => [p.name, param({ ...p, in: 'query' }).schema])) } } } };
    }
  }
  return out;
}

const shapeOf = (v) => (v === null ? {} : Array.isArray(v) ? { type: 'array', items: v.length ? shapeOf(v[0]) : {} } : isObject(v) ? { type: 'object', properties: Object.fromEntries(Object.entries(v).map(([k, x]) => [k, shapeOf(x)])) } : { type: Number.isInteger(v) ? 'integer' : typeof v });
const parse = (t) => { try { return JSON.parse(t); } catch { return undefined; } };
// A Postman collection (v2): a draft. It has examples, not rules: what is required and allowed is for a developer to add.
export function fromPostman(col) {
  const vars = Object.fromEntries((col.variable ?? []).map((v) => [v.key, v.value]));
  const doc = { openapi: '3.0.3', info: { title: col.info?.name ?? 'API', version: 'draft', 'x-draft': 'Made from a Postman collection: which fields are required, their limits and the error answers are not in it.' }, servers: [{ url: '/' }], paths: {}, components: { securitySchemes: { auth: { type: 'http', scheme: 'bearer' } } } };
  const walk = (items, folder, auth) => {
    for (const i of items ?? []) {
      const a = i.auth ?? i.request?.auth ?? auth;
      if (i.item) { walk(i.item, i.name, a); continue; }
      const r = i.request;
      if (!r) continue;
      const raw = typeof r.url === 'string' ? r.url : r.url?.raw ?? '';
      let path = raw.split('?')[0].replace(/^\{\{[^}]+\}\}/, (m) => { const v = vars[m.slice(2, -2)]; try { return new URL(v).pathname.replace(/\/$/, ''); } catch { return ''; } }).replace(/^https?:\/\/[^/]+/, '');
      path = (path || '/').replace(/\{\{([^}]+)\}\}/g, '{$1}').replace(/\/:(\w+)/g, '/{$1}');
      const body = parse(r.body?.raw ?? ''), method = (r.method ?? 'GET').toLowerCase();
      const op = { tags: [folder ?? 'API'], summary: i.name, ...(a && a.type !== 'noauth' ? { security: [{ auth: [] }] } : {}),
        parameters: [...[...path.matchAll(/\{([^}]+)\}/g)].map((m) => ({ name: m[1], in: 'path', required: true, schema: { type: 'string' } })), ...(r.url?.query ?? []).map((q) => ({ name: q.key, in: 'query', schema: { type: 'string' }, example: q.value }))],
        ...(body !== undefined ? { requestBody: { required: true, content: { 'application/json': { schema: shapeOf(body), example: body } } } } : {}),
        responses: Object.fromEntries((i.response?.length ? i.response : [{ code: 200, status: 'OK' }]).map((x) => { const b = parse(x.body ?? ''); return [String(x.code ?? 200), { description: x.name ?? x.status ?? '', ...(b !== undefined ? { content: { 'application/json': { schema: shapeOf(b), example: b } } } : {}) }]; })) };
      (doc.paths[path] ??= {})[method] ??= op;
    }
  };
  walk(col.item, undefined, col.auth);
  return doc;
}

// The collection QA opens in Postman to try the API by hand. {{baseUrl}} and {{token}} are filled in there, never here.
export function toPostman(doc, name = doc.info?.title ?? 'API') {
  const folders = new Map(), base = basePath(doc), key = Object.values(resolve(doc, doc.components?.securitySchemes ?? {})).find((s) => s.type === 'apiKey');
  for (const op of operations(doc)) {
    let body;
    try { body = validBody(op); } catch { body = {}; }
    const query = inQuery(op).map((p) => ({ key: p.name, value: String(p.example ?? p.schema.default ?? p.schema.enum?.[0] ?? ''), disabled: !p.required }));
    const path = `${base}${op.path}`.replace(/\{([^}]+)\}/g, ':$1'), ok = Object.keys(op.responses).filter((c) => /^2/.test(c)).map((c) => (c === '2XX' ? 200 : +c));
    const request = { method: op.method, header: body !== undefined ? [{ key: 'Content-Type', value: 'application/json' }] : [], description: [op.description, `Answers: ${Object.entries(op.responses).map(([c, r]) => `${c} ${r.description}`).join('; ')}`].filter(Boolean).join('\n\n'),
      url: { raw: `{{baseUrl}}${path}`, host: ['{{baseUrl}}'], path: path.split('/').filter(Boolean), ...(query.length ? { query } : {}), ...(hasPath(op) ? { variable: inPath(op).map((p) => ({ key: p.name, value: '' })) } : {}) },
      ...(body !== undefined ? { body: { mode: 'raw', raw: JSON.stringify(body, null, 2), options: { raw: { language: 'json' } } } } : {}), ...(op.secured ? {} : { auth: { type: 'noauth' } }) };
    const exec = ok.length ? [`pm.test('answers ${ok.join(' or ')}, as the spec says', () => pm.expect(pm.response.code).to.be.oneOf([${ok.join(', ')}]));`] : [];
    if (!folders.has(op.group)) folders.set(op.group, []);
    folders.get(op.group).push({ name: `${op.key}${op.summary ? ` · ${op.summary}` : ''}`, event: [{ listen: 'test', script: { type: 'text/javascript', exec } }], request });
  }
  return { info: { name, schema: 'https://schema.getpostman.com/json/collection/v2.1.0/collection.json', description: 'Made from the API spec by the api-spec-to-tests skill, for trying the API by hand. Fill in baseUrl and token under Variables; do not save a real token in a shared collection.' },
    item: [...folders].map(([n, item]) => ({ name: n, item })), variable: [{ key: 'baseUrl', value: '' }, { key: 'token', value: '' }],
    auth: key ? { type: 'apikey', apikey: [{ key: 'key', value: key.name }, { key: 'value', value: '{{token}}' }, { key: 'in', value: key.in }] } : { type: 'bearer', bearer: [{ key: 'token', value: '{{token}}', type: 'string' }] } };
}

// ---------- what is missing in the spec itself ----------
export function gaps(doc) {
  const out = [];
  if (doc.info?.['x-draft']) out.push(`The spec is a draft. ${doc.info['x-draft']}`);
  for (const op of operations(doc)) {
    const codes = Object.keys(op.responses), ok = codes.filter((c) => /^2/.test(c));
    if (!ok.length) out.push(`${op.key}: names no successful answer (2xx).`);
    for (const c of ok) {
      const s = op.responses[c].schema && plain(op.responses[c].schema), item = s && typeOf(s) === 'array' ? plain(s.items) : s;
      if (c !== '204' && op.method !== 'HEAD' && !s) out.push(`${op.key}: says nothing about the body of its ${c} answer, so a wrong one cannot be noticed.`);
      else if (item && typeOf(item) === 'object' && !(item.required ?? []).length) out.push(`${op.key}: its ${c} answer names no required field, so a missing one cannot be noticed.`);
    }
    if (op.secured && !answerFor(op, 401)) out.push(`${op.key}: needs a sign-in but does not name the answer 401.`);
    if (op.body && !['400', '422', '4XX', 'DEFAULT'].some((c) => codes.includes(c))) out.push(`${op.key}: takes input but does not name the answer for wrong input (400 or 422).`);
    if (op.body && typeOf(op.body.schema) === 'object' && !(op.body.schema.required ?? []).length) out.push(`${op.key}: its body names no required field.`);
    for (const f of op.body ? fields(op.body.schema) : []) if (typeOf(f.schema) === 'string' && !f.schema.enum && !f.schema.format && !f.schema.pattern && f.schema.maxLength === undefined) out.push(`${op.key}: "${f.path.join('.')}" has no longest length (maxLength), so a limit cannot be tested.`);
  }
  return out;
}

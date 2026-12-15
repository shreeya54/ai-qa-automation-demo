// What the API tests use. Import test and expect from here in an API test.
//   call('GET /invoices/{id}', { as: me, path: { id } })   the API under test: recorded for the report, and planted faults hit it
//   make.person('tenant')                                  a signed-in person to call it as; made and removed around the test
import { type APIRequestContext, type TestInfo } from '@playwright/test';
import { Ajv2020 } from 'ajv/dist/2020.js';
import addFormats from 'ajv-formats';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { test as base, expect } from './test';
import { isProduction } from './environment.mjs';
import { answerFor, basePath, fill, operations, validHeaders } from './spec.mjs';
import { signIn } from './endpoints';

export { expect };

export const doc = JSON.parse(readFileSync(join(import.meta.dirname, '../api/openapi.json'), 'utf8'));
export const ops: any[] = operations(doc);
const prefix = basePath(doc);
const ajv = new Ajv2020({ strict: false, allErrors: true, logger: false });
(addFormats as any)(ajv);

export type Person = { role: string; api: APIRequestContext; headers: Record<string, string>; [more: string]: any };
export type Make = {
  seed: APIRequestContext; // makes test data, as anybody
  cleanup: (undo: () => Promise<unknown>) => void; // runs also when the test fails, last one first
  person: (role: string, which?: number) => Promise<Person>; // which: 2 for somebody else with the same role
  url: (path: string) => string; // '/repairs' with the API's own prefix in front
};
export type Answer = { status: number; type: string; json: any; text: string; ms: number; differs: string[] };
export type Ask = { as?: Person; path?: Record<string, unknown>; query?: Record<string, string>; body?: unknown; raw?: string; headers?: Record<string, string> };
type Call = (op: string, ask?: Ask) => Promise<Answer>;

// ---------- masking: the report can be shared, so it holds no password, token or key ----------
const SECRET = /pass(word|wd|code)?$|token|secret|api[-_]?key|authorization|cookie|^otp$|^pin$|cvv|card/i;
const own = Object.entries(process.env).filter(([k, v]) => /^QA_.*(PASS|TOKEN|SECRET|KEY)/.test(k) && (v?.length ?? 0) > 3).map(([, v]) => v!);
const maskText = (s: string) => own.reduce((t, v) => t.split(v).join('[hidden]'), s).replace(/\beyJ[\w-]{10,}\.[\w-]+(\.[\w-]+)?/g, '[hidden]');
const mask = (v: any, key = ''): any =>
  Array.isArray(v) ? v.slice(0, 20).map((x) => mask(x)) : v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, mask(x, k)])) : SECRET.test(key) && typeof v === 'string' && v ? '[hidden]' : typeof v === 'string' ? maskText(v.length > 300 ? `${v.slice(0, 80)}... (${v.length} characters)` : v) : v;
export const short = (v: unknown, key = '') => { const s = JSON.stringify(mask(v, key)); return s === undefined ? 'nothing' : s.length > 400 ? `${s.slice(0, 400)}...` : s; };

// ---------- the answer against the spec ----------
const compiled = new Map<object, ReturnType<typeof ajv.compile>>();
export function differences(op: any, a: { status: number; type: string; json: any; text: string }): string[] {
  const said = answerFor(op, a.status);
  if (!said) return [`the answer ${a.status} is not in the spec`];
  if (!said.schema || op.method === 'HEAD') return [];
  if (a.json === undefined) return [/json/.test(said.type) ? `the spec promises JSON, the answer is ${a.text ? `${a.type || 'no type'}: ${maskText(a.text.slice(0, 60))}` : 'empty'}` : ''].filter(Boolean);
  if (!compiled.has(said.schema)) compiled.set(said.schema, ajv.compile(said.schema));
  const ok = compiled.get(said.schema)!;
  if (ok(a.json)) return [];
  const where = (e: any) => e.instancePath.slice(1).replace(/\/(\d+)(?=\/|$)/g, '[$1]').replaceAll('/', '.') || 'the answer';
  const at = (e: any) => { const keys = e.instancePath.split('/').slice(1); return short(keys.reduce((o: any, k: string) => o?.[k], a.json), keys.at(-1)); };
  return [...new Set((ok.errors ?? []).filter((e) => !['oneOf', 'anyOf', 'if'].includes(e.keyword)).map((e) =>
    e.keyword === 'required' ? `${where(e)} has no "${(e.params as any).missingProperty}"`
    : e.keyword === 'type' ? `${where(e)} is ${at(e)}, the spec says ${[(e.params as any).type].flat().join(' or ')}`
    : e.keyword === 'enum' ? `${where(e)} is ${at(e)}, the spec allows ${(e.params as any).allowedValues.join(', ')}`
    : `${where(e)} ${e.message}`))].slice(0, 5);
}

// ---------- planted faults (e2e.mjs prove): a test that passes although the fault hit it proves nothing ----------
// writes: the API does nothing. yes: it says yes to everything. shape: its answers have none of the promised fields.
const FAULT = process.env.FAULT;

export const test = base.extend<{ call: Call; make: Make }>({
  call: async ({ playwright, baseURL, hit }, use, info) => {
    const nobody = await playwright.request.newContext({ baseURL });
    const lower = (h: Record<string, string> = {}) => Object.fromEntries(Object.entries(h).map(([k, v]) => [k.toLowerCase(), v]));
    await use(async (key, ask = {}) => {
      const op = ops.find((o) => o.key === key);
      if (!op) throw new Error(`"${key}" is not an endpoint of the spec (e2e/api/openapi.json).`);
      if (isProduction(info.config.metadata.where) && !['GET', 'HEAD'].includes(op.method)) throw new Error(`Production is read-only: ${key} was not sent`);
      const url = prefix + fill(op.path, ask.path), started = Date.now();
      // Bytes, because Playwright puts quotes around text that is not JSON, and then it is JSON.
      const data = ask.raw !== undefined ? Buffer.from(ask.raw) : (ask.body === undefined ? undefined : JSON.stringify(ask.body));
      const form = op.body && /form/.test(op.body.type) && ask.raw === undefined ? { [/multipart/.test(op.body.type) ? 'multipart' : 'form']: ask.body as any } : { data };
      const r = FAULT === 'writes'
        ? (hit(), await nobody.get('/__planted-fault__'))
        : await (ask.as?.api ?? nobody).fetch(url, { method: op.method, params: ask.query, headers: { ...(data !== undefined && !('form' in form) && !('multipart' in form) ? { 'content-type': /json/.test(op.body?.type ?? '') ? op.body.type : 'application/json' } : {}), ...validHeaders(op), ...lower(ask.as?.headers), ...lower(ask.headers) }, ...form, maxRedirects: 0 });
      let status = r.status(), text = await r.text(), json: any;
      try { json = JSON.parse(text); } catch {}
      if (FAULT === 'yes' && status >= 400) { hit(); status = Number(Object.keys(op.responses).find((c) => /^2\d\d$/.test(c)) ?? 200); json = {}; text = '{}'; }
      if (FAULT === 'shape' && status < 300 && json && typeof json === 'object' && Object.keys(json).length) { hit(); json = Array.isArray(json) ? [{ planted: true }] : { planted: true }; text = JSON.stringify(json); }
      const answer = { status, type: (r.headers()['content-type'] ?? '').split(';')[0], json, text, ms: Date.now() - started };
      const differs = differences(op, answer);
      await info.attach('api-call', { contentType: 'application/json', body: JSON.stringify({ op: key, url: maskText(url), query: ask.query && Object.keys(ask.query).length ? mask(ask.query) : undefined, as: ask.as?.role ?? 'nobody', sent: ask.raw ?? mask(ask.body), status, ms: answer.ms, answer: json === undefined ? maskText(text.slice(0, 300)) : mask(json), differs }) });
      return { ...answer, differs };
    });
    await nobody.dispose();
  },

  make: async ({ playwright, baseURL, seed, cleanup }, use) => {
    const people = new Map<string, Promise<Person>>();
    const make: Make = {
      seed, cleanup, url: (path) => prefix + path,
      person: (role, which = 1) => {
        const key = `${role} ${which}`;
        if (!people.has(key)) people.set(key, (async () => {
          const api = await playwright.request.newContext({ baseURL });
          cleanup(() => api.dispose()); // first in, so last out: what the test made is removed with it before that
          // Signing in is not what is tested here: say so when it fails, and never print what was sent.
          const got = await signIn(role, { ...make, api }, which).catch((e) => { throw new Error(`Signing in as ${role}${which > 1 ? ` (person ${which})` : ''} did not work: ${maskText(String(e.message).split('\n')[0])}`); });
          return { ...got, role, api, headers: got.headers ?? {} };
        })());
        return people.get(key)!;
      },
    };
    await use(make);
  },
});

// One check of an every-endpoint test: what is expected, what was seen, both kept for the report.
export function expectAnswer(info: TestInfo, expected: string, ok: boolean, got: string) {
  info.annotations.push({ type: 'expected', description: expected }, { type: 'got', description: got });
  if (!ok) throw new Error(`The API answered something else\nExpected: ${expected}\nReceived: ${got}`);
}

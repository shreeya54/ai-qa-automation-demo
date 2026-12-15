// Runs the flows of flows.js with k6, as many users as perf.mjs says. Nothing here is about one project: change flows.js and
// plan.json instead. Started by perf.mjs, which checks the address and the agreed number of users first.
import http from 'k6/http';
import exec from 'k6/execution';
import { sleep } from 'k6';
import { Counter, Rate, Trend } from 'k6/metrics';
import { cleanup, flows, prepare } from './flows.js';

const plan = JSON.parse(open('./plan.json')), run = JSON.parse(__ENV.PERF_RUN || 'null');
if (!run) throw new Error('Start this with perf.mjs run: it checks the address and the number of users first.');
const took = new Trend('took', true), slow = new Rate('slow'), wrong = new Rate('wrong'), kinds = new Counter('wrong_kind'), broken = new Counter('broken_flows');
const STOP = 'the user gives up'; // a wrong answer ends the flow, as it would for a person
const KINDS = ['no answer', 'too many requests (429)', 'server error (5xx)', 'another answer than expected'];

const starts = run.steps.map((_, i) => run.steps.slice(0, i).reduce((t, s) => t + s.seconds, 0)); // in seconds
const metric = {}, keep = (m, t = 'count>=0') => { metric[m] = (metric[m] || []).concat(t); }; // k6 sums up by step and by name only what a threshold names
for (const tag of [...run.steps.map((_, i) => `step:${i}`), ...Object.keys(plan.requests).map((n) => `name:${n}`)]) { keep(`took{${tag}}`, 'max>=0'); keep(`slow{${tag}}`, 'rate>=0'); keep(`wrong{${tag}}`, 'rate>=0'); }
KINDS.forEach((_, i) => keep(`wrong_kind{kind:${i}}`));
// Stops by itself when the server is clearly in trouble: more than half of the answers are wrong.
keep('wrong', { threshold: 'rate<0.5', abortOnFail: true, delayAbortEval: '10s' });
// A breakpoint run stops at the first step that does not hold. It is judged from the middle of the step on.
if (run.type === 'breakpoint') run.steps.forEach((s, i) => { const at = { abortOnFail: true, delayAbortEval: `${Math.round(starts[i] + s.seconds / 2)}s` }; keep(`slow{step:${i}}`, { threshold: 'rate<=0.05', ...at }); keep(`wrong{step:${i}}`, { threshold: `rate<=${plan.wrongPercent / 100}`, ...at }); });

export const options = {
  scenarios: { users: { executor: 'ramping-vus', startVUs: 0, gracefulRampDown: '15s', gracefulStop: '15s', stages: run.steps.flatMap((s) => { const up = Math.min(Math.round(s.seconds / 4), run.type === 'spike' ? 2 : 20); return [{ duration: `${up}s`, target: s.users }, { duration: `${s.seconds - up}s`, target: s.users }]; }) } },
  batch: 20, batchPerHost: 6, // as a browser
  thresholds: metric, summaryTrendStats: ['count', 'med', 'p(95)', 'max'], dns: { policy: run.ipv6 ? 'preferIPv6' : 'preferIPv4' }, setupTimeout: '300s', teardownTimeout: '300s', insecureSkipTLSVerify: false,
  userAgent: 'qa-performance-test',
};

function ready(method, path, { body, headers = {}, timeout = '30s', form = false } = {}, name = 'test data') {
  if (!path.startsWith('/')) exec.test.abort(`"${path}" has to start with /. Only the address of the plan is tested, nobody else's server.`);
  const data = body === undefined || body === null ? null : form || typeof body === 'string' ? body : JSON.stringify(body);
  return [method, run.url + path, data, { headers: { ...(data && !form ? { 'Content-Type': 'application/json' } : {}), ...headers }, timeout, tags: { name } }];
}
const origin = (u) => u.split(/[/?#]/).slice(0, 3).join('/').toLowerCase();
const answer = (r) => {
  if (r.url && origin(r.url) !== origin(run.url)) exec.test.abort(`The server sent the request on to another address (${origin(r.url)}). Nobody agreed to a test there.`);
  return { status: r.status, ms: r.timings.duration, body: r.body, header: (n) => r.headers[n], json: () => { try { return r.json(); } catch { return undefined; } } };
};
const fine = (r, ok) => (ok ? !!ok(r) : r.status >= 200 && r.status < 300);
// For prepare and cleanup: not measured, and it stops the run when it does not work.
const must = (method, path, ask = {}) => { const r = answer(http.request(...ready(method, path, ask))); if (!fine(r, ask.ok)) throw new Error(`Test data: ${method} ${path.split('?')[0]} answered ${r.status}`); return r; };
// For flows: measured under its name in plan.json. ask.ok says what a right answer is; without it any 2xx is.
const call = (name, method, path, ask = {}) => together(name, [[method, path, ask]])[0];
// What a page asks for at the same moment: [[method, path, ask], ...]. Measured as one: a person waits for the slowest.
// A page that then asks for more, with what it got: (got) => [[method, path, ask], ...], where got[0] has the answers of the first step.
function together(name, ...steps) {
  const limit = plan.requests[name], i = step();
  if (limit === undefined) exec.test.abort(`"${name}" is not in the requests of plan.json.`);
  const tags = { name, step: String(i) }, got = [];
  let ms = 0, bad;
  for (const s of steps) {
    const list = typeof s === 'function' ? s(got) : s, all = list.length ? http.batch(list.map((l) => ready(...l, name))).map(answer) : [];
    got.push(all); ms += Math.max(0, ...all.map((r) => r.ms)); bad = all.find((r, n) => !fine(r, list[n][2]?.ok));
    if (bad) break;
  }
  const good = !bad;
  took.add(ms, { ...tags, ok: good ? '1' : '0' });
  wrong.add(!good, tags);
  if (typeof limit === 'number') slow.add(ms > limit, tags);
  if (good) return got.flat();
  kinds.add(1, { kind: String(bad.status === 0 ? 0 : bad.status === 429 ? 1 : bad.status >= 500 ? 2 : 3) });
  throw STOP;
}
const step = () => { const t = (Date.now() - exec.scenario.startTime) / 1000; for (let i = starts.length - 1; i > 0; i--) if (t >= starts[i]) return i; return 0; };
const pause = (from = 1, to = 3) => sleep(from + Math.random() * (to - from));

export const setup = () => prepare({ send: must, env: __ENV, rows: run.rows, users: Math.max(...run.steps.map((s) => s.users)) });
export default function (data) {
  const list = Object.values(flows), all = list.reduce((t, f) => t + f.share, 0);
  let x = Math.random() * all, flow = list[0];
  for (const f of list) { if (x < f.share) { flow = f; break; } x -= f.share; }
  if (run.type === 'smoke') flow = list[exec.vu.iterationInInstance % list.length]; // every flow once, so that a broken one is seen here
  try { flow.run({ call, together, pause, data, user: exec.vu.idInTest }); } catch (e) {
    if (e !== STOP) { broken.add(1); if (exec.vu.iterationInInstance === 0) console.error(`A flow stopped on a fault of its own: ${e.message || e}`); }
    sleep(2);
  }
}
export function teardown(data) { if (cleanup) cleanup({ send: must, env: __ENV, data }); }
export const handleSummary = (data) => ({ [run.out]: JSON.stringify(data) });

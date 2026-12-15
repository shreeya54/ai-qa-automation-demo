// The API tests need one address for the app and its API, but the API (Supabase) has its own. This gives them one on this
// computer: /rest/v1 and /auth/v1 go to the QA Supabase project, everything else to the app.
//   npx vite --mode qa --port 5198 --strictPort      the app, in the project's folder
//   node gateway.mjs                                 here; then BASE_URL=http://localhost:5199 npm run api (the QA address in qa/context.md)
// Where the API is and the app's public key come from tests/api-auth.setup.ts, which sees them in the app's own log in.
import http, { createServer } from 'node:http';
import https from 'node:https';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const APP = 'http://localhost:5198', QA = /^dlmc[a-z]+\.supabase\.co$/; // qa/context.md, Environments: the QA project, never production
const FILE = join(import.meta.dirname, '.auth', 'api.json');

// Sometimes a connection to the API gets no answer (15 Dec 2026). A request that was not sent yet is tried again on a
// new connection, a request that was sent never is: the API may have done it. Every slow one is written to the log.
const agent = new https.Agent({ keepAlive: true, timeout: 4000 });
const ask = (url, method, headers, body, tries = 3) => new Promise((ok, no) => {
  const api = url.startsWith('https'), started = Date.now();
  let open = !api, reused = false;
  const r = (api ? https : http).request(url, { method, headers: { ...headers, ...(body?.length ? { 'content-length': body.length } : {}) }, ...(api ? { agent } : {}) }, async (a) => {
    try { ok({ status: a.statusCode, headers: a.headers, body: Buffer.concat(await Array.fromAsync(a)) }); } catch (e) { return no(e); }
    if (Date.now() - started > 2000) console.log(`slow: ${Date.now() - started} ms, ${method}, ${reused ? 'used' : 'new'} connection`);
  });
  const late = setTimeout(() => { if (!open) r.destroy(new Error('no connection within 2 s')); }, 2000);
  r.on('socket', (c) => { reused = r.reusedSocket; if (!c.connecting) open = true; else c.once('secureConnect', () => { open = true; }); });
  r.on('error', (e) => { clearTimeout(late); console.log(`${e.message}, ${method}, ${reused ? 'used' : 'new'} connection, ${open ? 'sent' : 'not sent'}`); if (!open && tries > 1) ask(url, method, headers, body, tries - 1).then(ok, no); else no(e); });
  r.on('close', () => clearTimeout(late));
  r.end(body);
});

createServer(async (req, res) => {
  try {
    const isApi = /^\/(rest|auth)\/v1\//.test(req.url), api = isApi && existsSync(FILE) ? JSON.parse(readFileSync(FILE, 'utf8')) : null;
    if (isApi && !QA.test(api ? new URL(api.url).host : '')) return res.writeHead(503).end('The gateway has no address of the QA project. Nothing was sent.');
    const headers = Object.fromEntries(Object.entries(req.headers).filter(([k]) => !['host', 'connection', 'content-length', 'accept-encoding'].includes(k)));
    if (isApi) headers.apikey ??= api.key; // as the app does, also when nobody is signed in
    const body = ['GET', 'HEAD'].includes(req.method) ? undefined : Buffer.concat(await Array.fromAsync(req));
    const r = await ask((isApi ? api.url : APP) + req.url, req.method, headers, body);
    const out = Object.fromEntries(Object.entries(r.headers).filter(([k]) => !['content-length', 'transfer-encoding', 'connection', 'keep-alive'].includes(k)));
    res.writeHead(r.status, out).end(r.body);
  } catch (e) {
    res.writeHead(502).end(`The gateway could not reach ${/^\/(rest|auth)\/v1\//.test(req.url) ? 'the API' : 'the app'}: ${e.code ?? e.message}`);
  }
}).listen(5199, 'localhost', () => console.log('http://localhost:5199'));

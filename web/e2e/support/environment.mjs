// Which environment BASE_URL is, from the Environments table in qa/context.md. Anything else is refused,
// so that a wrong URL can never send test data to production or to somebody else's site.
import { existsSync, readFileSync } from 'node:fs';

export const isProduction = (name) => /prod|live/i.test(name);

export function environment(url, contextFile) {
  if (!url) throw new Error('BASE_URL is not set. Put it in e2e/.env or in the environment.');
  const { host, hostname } = new URL(url);
  const text = existsSync(contextFile) ? readFileSync(contextFile, 'utf8').replace(/\r/g, '') : '';
  const table = text.split(/^## /m).find((s) => s.startsWith('Environments')) ?? '';
  const found = table
    .split('\n')
    .map((line) => line.split('|').map((c) => c.trim()))
    .filter((c) => (c[2]?.match(/https?:\/\/[^\s)>\]`,]+/g) ?? []).some((u) => URL.canParse(u) && new URL(u).host === host))
    .map((c) => c[1]);
  const name = found.find(isProduction) ?? found[0];
  if (name) return name;
  if (['localhost', '127.0.0.1', '[::1]'].includes(hostname) || hostname.endsWith('.localhost')) return 'Local';
  throw new Error(`${host} is not in the Environments table of qa/context.md, so nothing was run.`);
}

// Reads the emails the app sends in the test environment, so a test can open a confirmation or reset link.
// Mailtrap Email Testing (a sandbox inbox) when MAILTRAP_API_TOKEN, MAILTRAP_ACCOUNT_ID and MAILTRAP_INBOX_ID are set
// in e2e/.env; otherwise Mailpit (MAILPIT_URL, or local Supabase's on port 54324). The test environment must send its
// emails there, never to real inboxes. A person fills in e2e/.env; this file only reads the names.
import { expect } from '@playwright/test';

export type Email = { subject: string; html: string };

const env = process.env;
const trap = !!(env.MAILTRAP_API_TOKEN && env.MAILTRAP_ACCOUNT_ID && env.MAILTRAP_INBOX_ID);
const TRAP = `https://mailtrap.io/api/accounts/${env.MAILTRAP_ACCOUNT_ID}/inboxes/${env.MAILTRAP_INBOX_ID}`;
const PIT = env.MAILPIT_URL ?? 'http://localhost:54324';
export const catcher = trap ? 'Mailtrap' : 'Mailpit';

async function get(url: string) {
  const r = await fetch(url, trap ? { headers: { 'Api-Token': env.MAILTRAP_API_TOKEN as string } } : {});
  if (!r.ok) throw new Error(`${catcher} answered ${r.status}`);
  return r;
}

// For test.skip(!(await inboxUp()), '...'): an email test without a reachable inbox is Blocked, not failed.
export async function inboxUp() {
  try {
    await get(trap ? `${TRAP}/messages?page=1` : `${PIT}/api/v1/messages?limit=1`);
    return true;
  } catch {
    return false;
  }
}

async function find(to: string, subject: RegExp, since: number): Promise<Email | undefined> {
  if (trap) {
    const list = await (await get(`${TRAP}/messages?search=${encodeURIComponent(to)}`)).json();
    const m = list.find((x: { created_at: string; to_email: string; subject: string }) => x.to_email === to && subject.test(x.subject) && Date.parse(x.created_at) >= since);
    return m && { subject: m.subject, html: await (await get(`${TRAP}/messages/${m.id}/body.html`)).text() };
  }
  const list = await (await get(`${PIT}/api/v1/search?query=${encodeURIComponent(`to:"${to}"`)}`)).json();
  const m = (list.messages ?? []).find((x: { Created: string; Subject: string }) => subject.test(x.Subject) && Date.parse(x.Created) >= since);
  if (!m) return undefined;
  const full = await (await get(`${PIT}/api/v1/message/${m.ID}`)).json();
  return { subject: full.Subject, html: full.HTML };
}

// Waits until an email to `to` whose subject matches arrives, and returns it. No fixed sleep: it asks again until then.
// since: only an email that came after this time (ms), when the address already has older ones.
export async function waitForEmail(to: string, subject: RegExp, timeout = 60_000, since = 0): Promise<Email> {
  let email: Email | undefined;
  await expect
    .poll(async () => (email = await find(to, subject, since)), { message: `No email to ${to} matching ${subject} in ${catcher}`, timeout, intervals: [1_000, 2_000, 5_000] })
    .toBeTruthy();
  return email as Email;
}

// The first link in the email whose address matches, e.g. linkIn(email, /\/auth\/v1\/verify/).
export function linkIn(email: Email, pattern: RegExp) {
  const href = [...email.html.matchAll(/href="([^"]+)"/g)].map((m) => m[1].replaceAll('&amp;', '&')).find((h) => pattern.test(h));
  if (!href) throw new Error(`No link matching ${pattern} in "${email.subject}"`);
  return href;
}

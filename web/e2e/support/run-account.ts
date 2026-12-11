// The landlord accounts the tests use ("landlord", and "landlord2" for the cases with two landlords): signed up and confirmed through the test inbox (support/email.ts) by
// tests/auth.setup.ts, so nobody has to create one by hand, and reused by later runs while it can still log in, so a
// run costs no email. Its made-up password is kept in .auth/, which is never committed.
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { randomUUID } from 'node:crypto';

export type Account = { email: string; password: string; name: string; phone: string };

export const accounts = ['landlord', 'landlord2'];
const file = (who: string) => join(import.meta.dirname, '../.auth', who === 'landlord' ? 'run-account.json' : `run-account-${who}.json`);

export function newAccount(): Account {
  const tag = `qa-e2e-${randomUUID().slice(0, 8)}`;
  // E2E_INBOX=you@gmail.com gives you+qa-e2e-xxxx@gmail.com; without it, a made-up address. Both land in the test inbox.
  const inbox = process.env.E2E_INBOX;
  const email = inbox ? inbox.replace('@', `+${tag}@`) : `${tag}@example.com`;
  return { email, password: `Pw-${randomUUID().slice(0, 12)}`, name: 'QA Landlord', phone: '9800000000' };
}

export function saveAccount(a: Account, who = 'landlord') {
  mkdirSync(dirname(file(who)), { recursive: true });
  writeFileSync(file(who), JSON.stringify(a));
}

// CI gives fixed, already confirmed accounts (QA_LANDLORD_EMAIL and QA_LANDLORD_PASSWORD, and the same for LANDLORD2), so
// a run sends no email.
export function fixedAccount(who = 'landlord'): Account | null {
  const [email, password] = ['EMAIL', 'PASSWORD'].map((k) => process.env[`QA_${who.toUpperCase()}_${k}`]);
  return email && password ? { email, password, name: 'QA Landlord', phone: '9800000000' } : null;
}

export const runAccount = (who = 'landlord'): Account => fixedAccount(who) ?? JSON.parse(readFileSync(file(who), 'utf8'));
export const savedAccount = (who = 'landlord'): Account | null => fixedAccount(who) ?? (existsSync(file(who)) ? runAccount(who) : null);

// The only place that types a real password. Rent Manage's log-in form.
import { test, type Locator, type Page } from '@playwright/test';
import { accounts, runAccount } from './run-account';

// Types a password so that the HTML report shows "Type a password (hidden)", never the password itself.
// fill() would print it in the report's steps: Fill "the password". The value is set as a browser would when a person
// types, so the app sees it (input and change events).
export async function typeSecret(field: Locator, value: string) {
  await test.step('Type a password (hidden)', async () => {
    await field.evaluate((el, v) => {
      const input = el as HTMLInputElement;
      input.focus();
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(input, v);
      input.dispatchEvent(new Event('input', { bubbles: true }));
      input.dispatchEvent(new Event('change', { bubbles: true }));
    }, value);
  });
}

export async function signIn(page: Page, role: string) {
  // The landlords of this run come from tests/auth.setup.ts; any other role from e2e/.env.
  const [email, password] = accounts.includes(role) ? [runAccount(role).email, runAccount(role).password] : ['EMAIL', 'PASSWORD'].map((k) => process.env[`QA_${role.toUpperCase()}_${k}`]);
  if (!email || !password) throw new Error(`No account for ${role}: QA_${role.toUpperCase()}_EMAIL and QA_${role.toUpperCase()}_PASSWORD are not set`);
  try {
    await page.goto('/login');
    await page.getByLabel('Email').fill(email);
    await typeSecret(page.getByTestId('login-password-input'), password);
    await page.getByRole('button', { name: 'Log in' }).click();
    await page.waitForURL((u) => !/login/.test(u.pathname), { timeout: 15_000 });
  } catch (e) {
    // What the app said, such as "That email or password isn't right." (its text, never the password).
    const box = page.getByTestId('auth-error');
    const said = (await box.isVisible()) ? await box.textContent() : null;
    // Playwright writes the fields of the open page next to a failure, the password too. So: no expect() above, and leave the page.
    await page.goto('about:blank');
    throw new Error(`Signing in as ${role} did not work: ${said ? `the app said "${said.trim()}"` : (e as Error).message.split('\n')[0]}`);
  }
}

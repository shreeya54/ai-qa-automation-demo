// Who may open which page. Built from `roles` and `refused` in support/routes.ts.
import { test, expect, signedIn, signedOut } from '../../support/test';
import { roles, routes } from '../../support/routes';

const open = process.env.FAULT === 'open'; // planted fault: the door is open

for (const r of routes) {
  const { signedOut: visitor, otherRole } = r.roles.length ? (r.refused ?? {}) : {};
  const who = [
    ...(visitor ? [{ name: 'a visitor who is signed out', state: signedOut, gets: visitor }] : []),
    ...(otherRole ? roles.filter((x) => !r.roles.includes(x)).map((x) => ({ name: x, state: signedIn(x), gets: otherRole })) : []),
  ];
  for (const w of who)
    test.describe(r.name, { tag: ['@every-page', '@security'] }, () => {
      test.use({ storageState: open ? signedIn(r.roles[0]) : w.state });

      test(`is refused to ${w.name}`, async ({ page, seed, cleanup, hit }) => {
        expect(w.gets.url ?? w.gets.text, 'routes.ts says what a refusal looks like').toBeTruthy();
        if (open) hit();
        await page.goto(r.at ? await r.at({ seed, me: page.request, cleanup }) : r.path);
        await expect(page).toHaveURL(w.gets.url ?? /./);
        await expect(w.gets.text ? page.getByText(w.gets.text).first() : page.locator('body')).toBeVisible();
        await expect(page.getByRole('heading', { name: r.heading })).toBeHidden();
      });
    });
}

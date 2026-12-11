// TC_032 uses up the log ins that the auth server allows from this network, those of other tests too. So it runs only on
// request, alone and last, without the sign-in setup:
//   QA_LOCKOUT=1 npx playwright test --grep @TC_032 --project=chromium --no-deps
// Types the run account's email and password: no trace, video or screenshot is kept.
import { test, expect, signedOut } from '../../support/test';
import { runAccount } from '../../support/run-account';
import { typeSecret } from '../../support/sign-in';
import { LoginPage, homeHeading } from '../../pages/auth';

test.use({ storageState: signedOut, trace: 'off', video: 'off', screenshot: 'off' });

test('Verify log in is refused after too many quick tries', { tag: ['@TC_032', '@R_011', '@security'] }, async ({ page }) => {
  test.skip(!process.env.QA_LOCKOUT, 'uses up the log ins allowed from this network: run it alone, with QA_LOCKOUT=1');
  test.setTimeout(4 * 60_000);
  const { email, password } = runAccount();
  const login = new LoginPage(page);
  // The server sometimes takes longer than the 7 s that a message gets; this case is not about speed.
  const nextAnswer = () => page.waitForResponse((r) => r.url().includes('/auth/v1/token') && r.request().method() === 'POST', { timeout: 30_000 });
  await login.open();

  // The first wrong try goes through the form. The next ones repeat its request, faster than a person can select Log in.
  const refused = nextAnswer();
  await login.logIn(email, 'Wrong-pass-1');
  const first = (await refused).request();
  await expect(login.error).toHaveText("That email or password isn't right.");
  const { apikey, authorization } = await first.allHeaders();

  try {
    // The correct password waits in the form, so that Log in can be selected at once.
    await typeSecret(login.password, password);
    const answers = await page.evaluate(async ({ url, headers, body }) => {
      const all: number[] = [];
      // Ends right after a try that was let through again: the server has just used its last free place, and the next
      // one comes about 2 seconds later.
      while (all.length < 99 && !(all.includes(429) && all.at(-1) !== 429)) all.push((await fetch(url, { method: 'POST', headers, body })).status);
      return all;
    }, { url: first.url(), headers: { apikey, authorization, 'content-type': 'application/json' }, body: first.postData()! });
    test.info().annotations.push({ type: 'tries', description: `first refused: try ${answers.indexOf(429) + 2}; answers from try 2: ${answers.join(' ')}` });
    expect(answers, 'within 100 quick tries the server refuses one as too many (429)').toContain(429);

    // Expected: the correct password is refused too, a message is shown and the user stays on /login.
    const answer = nextAnswer();
    await login.submit.click();
    expect((await answer).status(), 'log in with the correct password is refused as too many (429)').toBe(429);
    await expect(login.error).toHaveText("Couldn't log in. Try again.");
    await expect(page).toHaveURL(/\/login$/);

    // Expected: no lockout, the correct password works again within a minute.
    await expect(async () => {
      await login.submit.click();
      await expect(homeHeading(page)).toBeVisible();
    }).toPass({ timeout: 60_000 });
  } catch (e) {
    // Playwright writes the fields of the open page next to a failure, the password too. So: leave the page first.
    await page.goto('about:blank');
    throw e;
  }
});

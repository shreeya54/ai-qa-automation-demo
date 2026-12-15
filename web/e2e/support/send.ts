// Sending a form that makes the app send an email (sign up, password reset).
// The test inbox (Mailtrap's free sandbox) refuses an email sent seconds after the last one, and the app then says
// "Error sending ... email". That is the environment, not the app: send again, at most four times, 15 s apart, until
// the app shows that it sent it. No fixed sleep: expect.toPass waits between attempts.
import { expect, type Locator } from '@playwright/test';

export async function submitUntilSent(submit: Locator, sent: Locator) {
  await expect(async () => {
    await submit.click();
    await expect(sent).toBeVisible({ timeout: 20_000 });
  }, 'the app says the email was sent (the test inbox may refuse emails sent too close together)').toPass({ intervals: [15_000], timeout: 80_000 });
}

// The Help screen is a web page inside the app, which Maestro cannot read: Appium switches into it.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { session } from '../driver.mjs';

const THANKS = 'Thanks, we will answer within 2 working days';

async function openHelp() {
  const d = await session();
  await d.tap(await d.id('email'));
  await d.type(await d.id('email'), process.env.TENANT_EMAIL);
  await d.tap(await d.id('password'));
  await d.type(await d.id('password'), process.env.TENANT_PASSWORD);
  await d.tap(await d.id('sign_in'));
  await d.tap(await d.id('help', 20_000));
  await d.web();
  return d;
}

test('TC_032 Verify a tenant sends a question from Help [functional]', async () => {
  const d = await openHelp();
  try {
    await d.type(await d.css('#question'), 'When is the boiler checked?');
    await d.tap(await d.css('#send'));
    assert.equal(await d.read(await d.css('#msg')), THANKS);
  } finally { await d.quit(); }
});

test('TC_033 Verify an empty question is refused [functional]', async () => {
  const d = await openHelp();
  try {
    await d.tap(await d.css('#send'));
    const shown = await d.read(await d.css('#msg'));
    assert.equal(shown, 'Enter your question');
    assert.notEqual(shown, THANKS);
  } finally { await d.quit(); }
});

// A small WebDriver client for Appium, on Node's own fetch: no library to install.
// For the screens Maestro cannot read: web pages inside the app (hybrid) and real iPhones.
// mobile.mjs appium starts the server and sets APPIUM_URL, ANDROID_SERIAL, APP_ID and the values of mobile/.env.
import { writeFileSync } from 'node:fs';

const EL = 'element-6066-11e4-a52e-4f735466cecf';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function call(url, method, body) {
  const r = await fetch(url, { method, headers: { 'content-type': 'application/json' }, body: body && JSON.stringify(body) });
  const j = await r.json().catch(() => ({}));
  if (!r.ok || j.value?.error) throw new Error(`${method} ${url.replace(/^.*\/session\/[^/]+/, '')}: ${j.value?.message ?? r.status}`);
  return j.value;
}

export async function session({ appId = process.env.APP_ID, activity, udid = process.env.ANDROID_SERIAL, url = process.env.APPIUM_URL ?? 'http://127.0.0.1:4723', caps = {} } = {}) {
  const value = await call(`${url}/session`, 'POST', { capabilities: { alwaysMatch: {
    platformName: 'Android', 'appium:automationName': 'UiAutomator2', 'appium:udid': udid, 'appium:appPackage': appId,
    ...(activity ? { 'appium:appActivity': activity } : {}), 'appium:noReset': false, 'appium:autoGrantPermissions': true, 'appium:chromedriverAutodownload': true, ...caps,
  } } });
  const s = `${url}/session/${value.sessionId}`;
  const find = async (using, v) => (await call(`${s}/element`, 'POST', { using, value: v }))[EL];
  const d = {
    // Waits for what the user waits for, up to the timeout; never a fixed sleep.
    async el(using, v, timeout = 10_000) {
      const end = Date.now() + timeout;
      for (;;) {
        try { return await find(using, v); } catch (e) { if (Date.now() > end) throw new Error(`Not found within ${timeout / 1000} s: ${using} "${v}"`); }
        await sleep(300);
      }
    },
    id: (name, t) => d.el('id', `${appId}:id/${name}`, t), // a native element by its test ID
    text: (t, timeout) => d.el('-android uiautomator', `new UiSelector().textMatches("${t.replace(/"/g, '\\"')}")`, timeout),
    css: (sel, t) => d.el('css selector', sel, t), // in a web page, after d.web()
    tap: async (el) => call(`${s}/element/${el}/click`, 'POST', {}),
    type: async (el, text) => call(`${s}/element/${el}/value`, 'POST', { text }),
    clear: async (el) => call(`${s}/element/${el}/clear`, 'POST', {}),
    read: async (el) => call(`${s}/element/${el}/text`, 'GET'),
    // Switch into the web page of the app, or back to the native screen.
    async web(timeout = 15_000) {
      const end = Date.now() + timeout;
      for (;;) {
        const ctx = await call(`${s}/contexts`, 'GET');
        const w = ctx.find((c) => /^WEBVIEW/.test(c));
        if (w) return call(`${s}/context`, 'POST', { name: w });
        if (Date.now() > end) throw new Error(`No web page in the app within ${timeout / 1000} s (contexts: ${ctx.join(', ')})`);
        await sleep(500);
      }
    },
    native: () => call(`${s}/context`, 'POST', { name: 'NATIVE_APP' }),
    screenshot: async (file) => writeFileSync(file, Buffer.from(await call(`${s}/screenshot`, 'GET'), 'base64')),
    quit: () => call(s, 'DELETE').catch(() => {}),
  };
  return d;
}

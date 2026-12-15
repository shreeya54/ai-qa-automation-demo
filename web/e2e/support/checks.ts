import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page, type Playwright, type TestInfo } from '@playwright/test';

// Layout at the current size (framework section 8).
export async function expectLayout(page: Page, allow: Record<string, string> = {}) {
  const problems = await page.evaluate((skipped) => {
    const out: string[] = [];
    const root = document.documentElement;
    const W = root.clientWidth;
    const touch = navigator.maxTouchPoints > 0;
    const name = (el: Element) => {
      const id = el.getAttribute('data-testid') ?? el.id;
      const text = (el.getAttribute('aria-label') ?? el.textContent ?? '').trim().replace(/\s+/g, ' ').slice(0, 40);
      return `<${el.tagName.toLowerCase()}${id ? ` ${id}` : ''}>${text ? ` "${text}"` : ''}`;
    };
    const skip = (el: Element) => skipped.some((s) => el.closest(s));
    const hidden = (el: Element) => {
      const r = el.getBoundingClientRect();
      return r.width <= 1 || r.height <= 1 || !el.checkVisibility({ opacityProperty: true, visibilityProperty: true }); // 1 px: text for screen readers only
    };
    const scrolls = (el: Element | null): boolean => !!el && el !== document.body && el !== root && (/auto|scroll/.test(getComputedStyle(el).overflowX) || scrolls(el.parentElement));

    if (root.scrollWidth > W + 1) out.push(`The page scrolls sideways: ${root.scrollWidth} px wide on a ${W} px screen`);
    const off = new Set<Element>();
    for (const el of document.body.querySelectorAll('*')) {
      if (skip(el) || hidden(el)) continue;
      const r = el.getBoundingClientRect();
      const s = getComputedStyle(el);
      if ((r.right > W + 1 || r.left < -1) && !scrolls(el)) {
        if (!off.has(el.parentElement!)) out.push(`Off the screen: ${name(el)} (${Math.round(r.left)} to ${Math.round(r.right)} px on a ${W} px screen)`);
        off.add(el);
      }
      const text = [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent!.trim());
      const cut = /hidden|clip/;
      if (text && ((cut.test(s.overflowX) && el.scrollWidth > el.clientWidth + 1) || (cut.test(s.overflowY) && el.scrollHeight > el.clientHeight + 2))) out.push(`Text is cut off: ${name(el)}`);
      else if (text && s.overflowX === 'visible' && s.display !== 'inline' && el.clientWidth && el.scrollWidth > el.clientWidth + 1) out.push(`Text runs out of its box: ${name(el)}`);
      if (el instanceof HTMLImageElement && el.complete) {
        if (!el.naturalWidth) out.push(`Image does not load: ${el.getAttribute('src')}`);
        else if (s.objectFit === 'fill' && !/\.svg/.test(el.src) && Math.abs(r.width / r.height / (el.naturalWidth / el.naturalHeight) - 1) > 0.03) out.push(`Image is stretched: ${el.getAttribute('src')}`);
      }
    }
    const use = 'a[href],button,input:not([type=hidden]),select,textarea,[role=button],[role=link],[role=tab],[role=checkbox],[role=menuitem]';
    for (const el of document.body.querySelectorAll<HTMLElement>(use)) {
      if (skip(el) || hidden(el)) continue;
      el.scrollIntoView({ block: 'center', inline: 'nearest', behavior: 'instant' });
      const label = (el as HTMLInputElement).labels?.[0];
      const box = label && /checkbox|radio/.test((el as HTMLInputElement).type) ? label : el;
      const r = box.getBoundingClientRect();
      const inText = el.tagName === 'A' && getComputedStyle(el).display.startsWith('inline') && [...el.parentElement!.childNodes].some((n) => n.nodeType === 3 && n.textContent!.trim());
      if (touch && !inText && (r.width < 43.5 || r.height < 43.5)) out.push(`Too small to tap: ${name(el)} is ${Math.round(r.width)} x ${Math.round(r.height)} px, at least 44 x 44 is needed`);
      const top = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
      if (top && top !== el && !el.contains(top) && !top.contains(el) && !label?.contains(top)) out.push(`Covered: ${name(el)} is under ${name(top)}`);
    }
    scrollTo(0, 0);
    return [...new Set(out)];
  }, Object.keys(allow));
  expect(problems, `layout at ${page.viewportSize()?.width} px`).toEqual([]);
}

// WCAG 2.2 A and AA, as far as a machine can tell. A screen-reader pass stays human.
// What a developer needs to fix each one: where, what is wrong there (e.g. the colours and the contrast ratio), and how.
// impacts: only problems of these levels fail, e.g. ['serious', 'critical'] when a case asks for that; all are attached.
// With impacts (a case's own check) the failure is soft, so the case's next check (tap sizes) still runs and is reported.
export async function expectAccessible(page: Page, impacts?: string[]) {
  const { violations: all } = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze();
  const violations = impacts ? all.filter((v) => impacts.includes(v.impact ?? '')) : all;
  if (all.length) await test.info().attach('accessibility.json', { body: JSON.stringify(all, null, 2), contentType: 'application/json' });
  const where = (n: { target: unknown[]; any: { message: string }[]; all: { message: string }[] }) => `${n.target.join(' ')} (${[...n.any, ...n.all].map((c) => c.message).join('; ') || 'see accessibility.json'})`;
  (impacts ? expect.soft : expect)(violations.map((v) => `${v.id} (${v.impact}): ${v.help}. ${v.nodes.slice(0, 5).map(where).join(' | ')}${v.nodes.length > 5 ? ` | and ${v.nodes.length - 5} more` : ''}. How to fix: ${v.helpUrl}`), 'accessibility').toEqual([]);
}

// Measures the page that is open, and fails only on limits that a person set. Load on the server is k6, not this.
export async function expectFast(page: Page, info: TestInfo, limits: Record<string, number> = {}) {
  const measure = (): Promise<Record<string, number | null>> => page.evaluate(() => {
    // What the browser has recorded so far, at once: observing with buffered: true queues the earlier entries.
    const entries = (type: string): any[] => {
      if (!PerformanceObserver.supportedEntryTypes.includes(type)) return [];
      const o = new PerformanceObserver(() => {});
      o.observe({ type, buffered: true });
      const got = o.takeRecords();
      o.disconnect();
      return got;
    };
    const nav = performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming;
    const lcp = entries('largest-contentful-paint').at(-1)?.startTime ?? null;
    const cls = entries('layout-shift').filter((e) => !e.hadRecentInput).reduce((a, e) => a + e.value, 0);
    return { ttfb: Math.round(nav.responseStart), load: Math.round(nav.loadEventEnd), lcp: lcp === null ? null : Math.round(lcp), cls: Math.round(cls * 1000) / 1000 };
  });
  let got: Record<string, number | null> = {};
  // The largest paint is recorded a moment after the page is shown: measure again until each limit has its value.
  await expect.poll(async () => { got = await measure(); return Object.keys(limits).filter((k) => got[k] === null); }, 'limits that were not measured').toEqual([]);
  await info.attach('speed', { body: JSON.stringify(got), contentType: 'application/json' });
  for (const [k, max] of Object.entries(limits)) {
    expect(got[k], `${k} against its limit`).toBeLessThanOrEqual(max);
  }
}

// What the layout cases expect at a size: no sideways scroll, every field, button and link fully on the screen, no
// text over other text. Fails on a page without fields, buttons or links, so an empty page does not pass.
export async function expectFits(page: Page) {
  const { problems, controls } = await page.evaluate(() => {
    const out: string[] = [];
    const W = document.documentElement.clientWidth;
    const name = (el: Element) => `<${el.tagName.toLowerCase()}> "${(el.getAttribute('aria-label') ?? el.textContent ?? '').trim().replace(/\s+/g, ' ').slice(0, 40)}"`;
    if (document.documentElement.scrollWidth > W + 1) out.push(`The page scrolls sideways: ${document.documentElement.scrollWidth} px wide on a ${W} px screen`);
    const shown = [...document.querySelectorAll<HTMLElement>('input:not([type=hidden]),select,textarea,button,a[href]')].filter((el) => el.checkVisibility());
    for (const el of shown) {
      const r = el.getBoundingClientRect();
      if (r.left < -1 || r.right > W + 1) out.push(`Not fully on the screen: ${name(el)} (${Math.round(r.left)} to ${Math.round(r.right)} px on a ${W} px screen)`);
    }
    // Each piece of text, by the boxes of its letters, against every other piece of text.
    const texts: { el: Element; r: DOMRect }[] = [];
    const walk = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    for (let n = walk.nextNode(); n; n = walk.nextNode()) {
      const el = n.parentElement!;
      if (!n.textContent!.trim() || !el.checkVisibility({ opacityProperty: true, visibilityProperty: true })) continue;
      const range = document.createRange();
      range.selectNodeContents(n);
      // Only the part that can be seen: text that is scrolled out of its box lies over nothing.
      let top = -Infinity, bottom = Infinity, left = -Infinity, right = Infinity;
      for (let box: Element | null = el; box && box !== document.body; box = box.parentElement) {
        if (getComputedStyle(box).overflowY === 'visible') continue;
        const b = box.getBoundingClientRect();
        [top, bottom, left, right] = [Math.max(top, b.top), Math.min(bottom, b.bottom), Math.max(left, b.left), Math.min(right, b.right)];
      }
      for (const c of range.getClientRects()) {
        const x = Math.max(c.left, left), y = Math.max(c.top, top);
        const r = new DOMRect(x, y, Math.min(c.right, right) - x, Math.min(c.bottom, bottom) - y);
        if (r.width > 1 && r.height > 1) texts.push({ el, r });
      }
    }
    for (let i = 0; i < texts.length; i++)
      for (let j = i + 1; j < texts.length; j++) {
        const a = texts[i], b = texts[j];
        if (a.el === b.el) continue;
        const w = Math.min(a.r.right, b.r.right) - Math.max(a.r.left, b.r.left), h = Math.min(a.r.bottom, b.r.bottom) - Math.max(a.r.top, b.r.top);
        if (w > 2 && h > 2) out.push(`Text overlaps: ${name(a.el)} and ${name(b.el)}`);
      }
    return { problems: [...new Set(out)], controls: shown.length };
  });
  expect(controls, 'fields, buttons and links are shown').toBeGreaterThan(0);
  expect(problems, `layout at ${page.viewportSize()?.width} px`).toEqual([]);
}

// Every link and button at least min x min px, except links inside a sentence, as the accessibility cases ask.
export async function expectTapTargets(page: Page, min = 44) {
  const { small, measured } = await page.evaluate((min) => {
    const els = [...document.querySelectorAll<HTMLElement>('a[href],button,[role=button],[role=link]')].filter((el) => el.checkVisibility());
    const inText = (el: HTMLElement) => el.tagName === 'A' && getComputedStyle(el).display.startsWith('inline') && [...el.parentElement!.childNodes].some((n) => n.nodeType === 3 && n.textContent!.trim());
    const small = els
      .filter((el) => !inText(el))
      .map((el) => ({ el, r: el.getBoundingClientRect() }))
      .filter(({ r }) => r.width < min - 0.5 || r.height < min - 0.5)
      .map(({ el, r }) => `<${el.tagName.toLowerCase()}> "${(el.getAttribute('aria-label') ?? el.textContent ?? '').trim().slice(0, 40)}" is ${Math.round(r.width)} x ${Math.round(r.height)} px`);
    return { small, measured: els.length };
  }, min);
  expect(measured, 'links and buttons are shown').toBeGreaterThan(0);
  expect(small, `every link and button is at least ${min} x ${min} px, except links inside a sentence`).toEqual([]);
}

// "The layout is the same in each browser": the same page, signed in the same way, opened in Chromium at the same
// size; every heading, label, field, button and link must be there, in the same order, within 8 px across (or 3% of
// its width) and 16 px down. In Chromium itself there is nothing to compare.
const boxes = (p: Page) =>
  p.evaluate(() =>
    [...document.querySelectorAll<HTMLElement>('h1,h2,h3,label,input:not([type=hidden]),select,textarea,button,a[href]')]
      .filter((el) => el.checkVisibility())
      .map((el) => {
        const r = el.getBoundingClientRect();
        return { what: `<${el.tagName.toLowerCase()}> ${(el.getAttribute('aria-label') ?? el.getAttribute('name') ?? el.textContent ?? '').trim().replace(/\s+/g, ' ').slice(0, 40)}`, x: Math.round(r.left), y: Math.round(r.top + scrollY), w: Math.round(r.width) };
      }),
  );
export async function expectSameLayoutAsChromium(page: Page, playwright: Playwright, ready: (p: Page) => Promise<unknown>) {
  await ready(page); // ready: the page and its data are shown, here and in Chromium's copy
  const mine = await boxes(page);
  expect(mine.length, 'headings, fields, buttons and links are shown').toBeGreaterThan(0);
  if (page.context().browser()?.browserType().name() === 'chromium') return;
  const browser = await playwright.chromium.launch();
  try {
    const context = await browser.newContext({ viewport: page.viewportSize(), storageState: await page.context().storageState(), locale: 'en-US', timezoneId: 'UTC' });
    const ref = await context.newPage();
    await ref.goto(page.url());
    await ready(ref);
    let theirs = await boxes(ref);
    // Chromium's copy loads its data too: wait until it shows the same parts, or say which differ.
    await expect.poll(async () => (theirs = await boxes(ref)).map((b) => b.what), { message: 'the same headings, fields, buttons and links as in Chromium, in the same order', timeout: 10_000 }).toEqual(mine.map((b) => b.what));
    const moved = mine
      .map((b, i) => ({ b, c: theirs[i] }))
      .filter(({ b, c }) => Math.abs(b.x - c.x) > Math.max(8, c.w * 0.03) || Math.abs(b.w - c.w) > Math.max(8, c.w * 0.03) || Math.abs(b.y - c.y) > 16)
      .map(({ b, c }) => `${b.what}: x ${b.x}, y ${b.y}, width ${b.w} here; x ${c.x}, y ${c.y}, width ${c.w} in Chromium`);
    expect(moved, 'the layout is the same as in Chromium').toEqual([]);
  } finally {
    await browser.close();
  }
}

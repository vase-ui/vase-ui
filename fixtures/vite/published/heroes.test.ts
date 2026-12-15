import { resolve } from 'node:path';
import { chromium, firefox, webkit } from 'playwright-core';
import { expect, it, onTestFinished, vi } from 'vitest';
import { createSSRApp, version } from 'vue';
import { renderToString, type SSRContext } from 'vue/server-renderer';
import { heroes } from './heroes';
import Prehydration from './Prehydration.vue';

declare const PublishedHeroes: {
  version: string;
  mount(name: string, hydrate: boolean): () => void;
};

it.each(Object.entries({ chromium, firefox, webkit }))(
  'mounts and hydrates the hero demos in %s',
  { timeout: 120_000 },
  async (_name, engine) => {
    expect(version).toBe('3.6.0-rc.19');
    for (const variant of ['css-modules', 'tailwind']) {
      expect(heroes.filter(({ name }) => name.endsWith(`/${variant}/index.vue`))).toHaveLength(46);
    }
    const browser = await engine.launch();
    onTestFinished(() => browser.close());
    const page = await browser.newPage({ timezoneId: 'UTC' });
    await page.route('https://images.unsplash.com/**', (route) =>
      route.fulfill({
        contentType: 'image/svg+xml',
        body: '<svg xmlns="http://www.w3.org/2000/svg"/>',
      }),
    );
    const messages: string[] = [];
    page.on('console', (message) => {
      if (message.type() === 'error' || message.type() === 'warning') messages.push(message.text());
    });
    page.on('pageerror', (error) => messages.push(error.message));
    using warn = vi.spyOn(console, 'warn');
    using error = vi.spyOn(console, 'error');

    const html = await renderToString(createSSRApp(Prehydration));
    await page.setContent(`<div id="app">${html}</div>`);
    const indicator = await page.getByTestId('indicator').elementHandle();
    const width = () =>
      indicator.evaluate((node) => node.style.getPropertyValue('--active-tab-width'));
    expect(await width()).toBe('80px');
    await page.addScriptTag({ path: resolve(import.meta.dirname, 'dist/heroes.js') });
    expect(await page.evaluate(() => PublishedHeroes.version)).toBe(version);
    const unmount = await page.evaluateHandle(() => PublishedHeroes.mount('prehydration', true));
    expect(await page.locator('#app script').count()).toBe(0);
    await page.getByRole('tab', { name: 'B' }).click();
    await expect.poll(width).toBe('120px');
    await unmount.evaluate((stop) => stop());
    await unmount.dispose();
    expect(messages).toEqual([]);

    for (const { name, component } of heroes) {
      const context: SSRContext = {};
      const html = await renderToString(createSSRApp(component), context);
      expect(warn, name).not.toHaveBeenCalled();
      expect(error, name).not.toHaveBeenCalled();
      const teleports = Object.values(context.teleports ?? {}).join('');
      await page.evaluate((name) => {
        document.body.innerHTML = '<div id="app"></div>';
        const unmount = PublishedHeroes.mount(name, false);
        if (!document.querySelector('#app *')) throw new Error(`Empty demo: ${name}`);
        unmount();
      }, name);
      const hydrated = await page.evaluateHandle(
        ({ name, html, teleports }) => {
          document.body.innerHTML = `${teleports}<div id="app">${html}</div>`;
          const before = [...document.querySelectorAll('#app *')];
          if (!before.length) throw new Error(`Empty server HTML: ${name}`);
          const unmount = PublishedHeroes.mount(name, true);
          return { unmount, removed: before.filter((node) => !node.isConnected).length };
        },
        { name, html, teleports },
      );
      expect(await hydrated.evaluate((result) => result.removed), name).toBe(0);
      const closed = page.locator('#app [aria-expanded="false"]:visible').first();
      if (await closed.count()) {
        const trigger = await closed.elementHandle();
        if (await trigger.evaluate((element) => element.tagName === 'INPUT')) {
          await trigger.press('ArrowDown');
        } else {
          await trigger.click({ timeout: 3000 });
        }
        await expect
          .poll(() => trigger.getAttribute('aria-expanded'), { message: name })
          .toBe('true');
        await page.keyboard.press('Escape');
      }
      await hydrated.evaluate((result) => result.unmount());
      await hydrated.dispose();
      expect(messages, name).toEqual([]);
    }
  },
);

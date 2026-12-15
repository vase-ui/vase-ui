import { realpathSync } from 'node:fs';
import { resolve } from 'node:path';
import { setup, url } from '@nuxt/test-utils/e2e';
import { chromium, firefox, webkit } from 'playwright-core';
import { expect, it, onTestFinished } from 'vitest';

const rootDir = resolve(import.meta.dirname, '..');
if (!realpathSync(resolve(rootDir, 'node_modules/@vase-ui/vue')).includes('/node_modules/')) {
  throw new Error('Install the tarball of @vase-ui/vue in the fixture first.');
}

await setup({
  rootDir,
  dev: false,
  build: false,
  nuxtConfig: { nitro: { output: { dir: resolve(rootDir, '.output') } } },
  env: { NODE_ENV: 'production' },
});

it.each(Object.entries({ chromium, firefox, webkit }))(
  'renders Vapor tabs on the server and hydrates them in %s',
  async (_name, engine) => {
    const browser = await engine.launch();
    onTestFinished(() => browser.close());
    const page = await browser.newPage();
    const messages: string[] = [];
    page.on('console', (message) => {
      if (message.type() === 'error' || message.type() === 'warning') messages.push(message.text());
    });
    page.on('pageerror', (error) => messages.push(error.message));

    const response = await page.goto(url('/tabs'));
    expect(response?.status()).toBe(200);
    const html = await response?.text();
    expect(html).toContain('data-parts="vapor"');
    expect(html).toContain('document.currentScript');
    await page.waitForFunction(
      () =>
        (window as { useNuxtApp?: () => { isHydrating: boolean } }).useNuxtApp?.().isHydrating ===
        false,
    );
    const tabs = page.getByTestId('panels-after');
    expect(await tabs.locator('script').count()).toBe(0);
    await tabs.getByRole('tab', { name: 'C' }).click();
    expect(await tabs.getByRole('tabpanel').textContent()).toBe('Panel C');
    expect(messages).toEqual([]);
  },
);

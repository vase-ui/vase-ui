import { appendFileSync } from 'node:fs';
import { WindowsKeyCodes, WindowsModifiers } from '@guidepup/guidepup';
import { nvdaTest as test } from '@guidepup/playwright';
import { expect } from '@playwright/test';
import { serve } from './serve.ts';

test.use({ nvdaStartOptions: { capture: true } });

for (const priority of ['high', 'low']) {
  test(`toast of ${priority} priority`, async ({ page, nvda }, info) => {
    const server = await serve();
    try {
      await page.goto(`${server.resolvedUrls!.local[0]}?priority=${priority}`);
      const add = page.getByRole('button', { name: 'Add notification' });
      const viewport = page.getByRole('region', { name: 'Notifications' });
      await add.waitFor();
      await nvda.navigateToWebContent();
      await nvda.press('Tab');
      await expect(add).toBeFocused();

      async function speech(name: string, action: () => Promise<void>) {
        await nvda.clearSpokenPhraseLog();
        let log: string[];
        try {
          await action();
        } finally {
          log = await nvda.spokenPhraseLog();
          appendFileSync(
            'nvda.log',
            `${info.project.name} ${priority} ${name} ${JSON.stringify(log)}\n`,
          );
        }
        return log.join(' ').toLowerCase().replaceAll(/\s+/g, ' ');
      }

      const original = ['upload failed', 'disk full'];
      await test.step('A. Add', async () => {
        const heard = await speech('A', () => nvda.act());
        for (const text of original) expect.soft(heard.split(text).length - 1, text).toBe(1);
      });

      await test.step('B. Enter and leave with F6', async () => {
        const heard = await speech('B', async () => {
          await nvda.press('F6');
          await expect(viewport.and(page.locator(':focus-within'))).toHaveCount(1);
          await expect(page.locator(':focus')).toHaveAccessibleName('Notifications');
          await nvda.press('F6');
          await expect(add).toBeFocused();
        });
        expect.soft(heard).toContain('notifications');
        for (const text of original) expect.soft(heard).not.toContain(text);
      });

      await test.step('C. Read from the top in browse mode', async () => {
        await expect(page.getByRole('alert')).toHaveCount(0);
        await viewport.evaluate((element) => {
          element.addEventListener('focusin', () => element.setAttribute('data-visited', ''));
        });
        const heard = await speech('C', async () => {
          await nvda.perform({
            keyCode: [WindowsKeyCodes.Home],
            modifiers: [WindowsModifiers.Control],
          });
          for (let line = 0; line < 12; line++) {
            await nvda.next();
            if (/change message/i.test(await nvda.lastSpokenPhrase())) break;
          }
        });
        await expect.soft(viewport).not.toHaveAttribute('data-visited');
        expect.soft(heard).toContain('file status');
        for (const text of original) expect.soft(heard).toContain(text);
        expect.soft(heard).toContain('change message');
      });

      await test.step('D. Change the text', async () => {
        const heard = await speech('D', () => nvda.act());
        for (const text of ['transfer complete', 'document saved']) {
          expect.soft(heard.split(text).length - 1, text).toBe(1);
        }
      });
    } finally {
      await server.close();
    }
  });
}

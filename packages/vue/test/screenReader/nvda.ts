import { appendFileSync } from 'node:fs';
import { setTimeout as wait } from 'node:timers/promises';
import { WindowsKeyCodes, WindowsModifiers } from '@guidepup/guidepup';
import { nvdaTest as test } from '@guidepup/playwright';
import { expect } from '@playwright/test';
import { serve } from './serve.ts';

test.use({ nvdaStartOptions: { capture: true } });

const original = ['upload failed', 'disk full'];

function once(heard: string, labels: string[]) {
  for (const text of labels) expect.soft(heard.split(text).length - 1, text).toBe(1);
}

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

      async function quiet() {
        let log = await nvda.spokenPhraseLog();
        for (;;) {
          await wait(750);
          const next = await nvda.spokenPhraseLog();
          if (next.length === log.length) return next;
          log = next;
        }
      }

      async function phrases(name: string, action: () => Promise<void>) {
        await nvda.clearSpokenPhraseLog();
        let log: string[];
        try {
          await action();
        } finally {
          log = await quiet();
          appendFileSync(
            'nvda.log',
            `${info.project.name} ${priority} ${name} ${JSON.stringify(log)}\n`,
          );
        }
        return log.map((phrase) => phrase.toLowerCase().replaceAll(/\s+/g, ' '));
      }

      async function speech(name: string, action: () => Promise<void>) {
        return (await phrases(name, action)).join(' ');
      }

      async function browse(name: string) {
        await expect.soft(page.locator('[role="alert"], [role="status"]')).toHaveCount(0);
        await expect(viewport.and(page.locator(':focus-within'))).toHaveCount(0);
        await viewport.evaluate((element) => {
          element.removeAttribute('data-visited');
          element.addEventListener('focusin', () => element.setAttribute('data-visited', ''), {
            once: true,
          });
        });
        const heard = await speech(name, async () => {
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
        once(heard, original);
        expect.soft(heard).toContain('change message');
      }

      await quiet();
      await test.step('A. Add', async () => {
        once(await speech('A', () => nvda.act()), original);
      });
      await test.step('E. Repeat the same ID and text', async () => {
        once(await speech('E', () => nvda.act()), original);
      });
      await test.step('C. Browse before F6', () => browse('C-before'));

      for (const exit of ['F6', 'Tab']) {
        await test.step(`B-in. Focus the viewport before exit with ${exit}`, async () => {
          await add.focus();
          await quiet();
          const stop = await page.evaluateHandle(() => {
            const selector = '[role="alert"], [role="status"]';
            let added = false;
            const observer = new MutationObserver((records) => {
              for (const record of records) {
                for (const node of record.addedNodes) {
                  if (
                    node instanceof Element &&
                    (node.matches(selector) || node.querySelector(selector))
                  ) {
                    added = true;
                  }
                }
              }
            });
            observer.observe(document.body, { childList: true, subtree: true });
            return () => {
              observer.disconnect();
              return added;
            };
          });
          const log = await phrases(`B-in (${exit})`, () => nvda.press('F6'));
          expect.soft(await stop.evaluate((finish) => finish())).toBe(false);
          await stop.dispose();
          await expect(viewport).toBeFocused();
          once(log.join(' '), ['notifications']);
          // NVDA can include the group and its labels in the focused region's phrase.
          for (const phrase of log) {
            if (phrase.includes('notifications')) continue;
            for (const text of original) expect.soft(phrase).not.toContain(text);
          }
        });
        await test.step(`B-out. Leave with ${exit}`, async () => {
          if (exit === 'Tab') {
            await speech('Tab to toast', () => nvda.press('Tab'));
            await expect(viewport.locator(':focus')).toHaveCount(1);
          }
          const heard = await speech(`B-out (${exit})`, () => nvda.press(exit));
          await expect(add).toBeFocused();
          for (const text of original) expect.soft(heard).not.toContain(text);
        });
        await test.step(`C. Browse after exit with ${exit}`, () => browse(`C-after (${exit})`));
      }

      await test.step('D. Change both labels', async () => {
        await page.getByRole('button', { name: 'Change message' }).focus();
        await quiet();
        const heard = await speech('D', async () => {
          await nvda.act();
          await expect(viewport.getByRole('heading')).toHaveText('Transfer complete');
        });
        once(heard, ['transfer complete', 'document saved']);
        for (const text of original) expect.soft(heard).not.toContain(text);
      });
    } finally {
      await server.close();
    }
  });
}

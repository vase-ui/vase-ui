import { appendFileSync } from 'node:fs';
import { WindowsKeyCodes, WindowsModifiers } from '@guidepup/guidepup';
import { nvdaTest as test } from '@guidepup/playwright';
import { expect } from '@playwright/test';
import { serve } from './serve.ts';
import { outsideFocus, utterances, watchLiveRegions } from './speech.ts';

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

      function phrases(name: string, action: () => Promise<void>) {
        return utterances(nvda, action, (log) => {
          appendFileSync(
            'nvda.log',
            `${info.project.name} ${priority} ${name} ${JSON.stringify(log)}\n`,
          );
        });
      }

      async function speech(name: string, action: () => Promise<void>) {
        return (await phrases(name, action)).join(' ');
      }

      // On a new Windows runner, the click from `act()` can reach the page more than 2 s late. The
      // capture ends after 1 s of silence, so wait longer for the first phrase.
      const act = () => nvda.act({ captureOptions: { initialTimeout: 10_000 } });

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
        once(heard, [...original, 'retry', 'dismiss']);
        expect.soft(heard).toContain('change message');
      }

      await test.step('A. Add', async () => {
        once(await speech('A', act), original);
      });
      await test.step('E. Repeat the same ID and text', async () => {
        once(await speech('E', act), original);
      });
      await test.step('C. Browse before F6', () => browse('C-before'));

      for (const exit of ['F6', 'Tab']) {
        await test.step(`B-in. Focus the viewport before exit with ${exit}`, async () => {
          await add.focus();
          const stop = await page.evaluateHandle(watchLiveRegions);
          const log = await phrases(`B-in (${exit})`, () => nvda.press('F6'));
          expect.soft(await stop.evaluate((finish) => finish())).toBe(false);
          await stop.dispose();
          await expect(viewport).toBeFocused();
          once(log.join(' '), ['notifications']);
          for (const text of original) expect.soft(outsideFocus(log)).not.toContain(text);
        });
        await test.step(`B-out. Leave with ${exit}`, async () => {
          if (exit === 'Tab') {
            for (const stop of [
              viewport.getByRole('group'),
              viewport.getByRole('button', { name: 'Retry' }),
              viewport.getByRole('button', { name: 'Dismiss' }),
            ]) {
              await speech('Tab in the toast', () => nvda.press('Tab'));
              await expect(stop).toBeFocused();
            }
          }
          const heard = await speech(`B-out (${exit})`, () => nvda.press(exit));
          await expect(add).toBeFocused();
          for (const text of original) expect.soft(heard).not.toContain(text);
        });
        await test.step(`C. Browse after exit with ${exit}`, () => browse(`C-after (${exit})`));
      }

      await test.step('D. Change both labels', async () => {
        await page.getByRole('button', { name: 'Change message' }).focus();
        // DOM focus can move before NVDA finishes reporting the button.
        await nvda.perform(nvda.keyboardCommands.reportCurrentFocus);
        expect(await nvda.lastSpokenPhrase()).toMatch(/change message/i);
        const heard = await speech('D', async () => {
          await act();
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

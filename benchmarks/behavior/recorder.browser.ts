// The recorder of the behavior checks in Chromium. The name has no `.test`, because
// `pnpm test:benchmarks` runs in a job that has no browser.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { chromium } from 'playwright';
import { installRecorder } from './recorder.ts';

test('an element is ending in the last 2 ms of an animation of an element that holds it', async () => {
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage();
    await page.setContent('<div data-bench="box">Box</div>');
    await page.evaluate(installRecorder);
    const ending = await page.evaluate(() => {
      const marker = 'box';
      const read = () => window.behaviorRecorder.read([marker]).elements[marker]?.[0]?.ending;
      const animation = document.body.animate(
        { translate: ['0', '0 100px'] },
        { duration: 10_000, fill: 'forwards' },
      );
      animation.currentTime = 9_000;
      const running = read();
      animation.currentTime = 9_999;
      const atEnd = read();
      animation.finish();
      return { running, atEnd, finished: read() };
    });
    assert.deepEqual(ending, { running: false, atEnd: true, finished: false });
  } finally {
    await browser.close();
  }
});

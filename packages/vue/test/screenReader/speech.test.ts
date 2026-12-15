import { expect, onTestFinished, test, vi } from 'vitest';
import { outsideFocus, utterances, watchLiveRegions } from './speech';

const focus =
  'Notifications, region, Upload failed, grouping, Upload failed, heading, level 2, Disk full';
const replay = 'Upload failed Disk full';

test.each([`${replay}. ${focus}`, `${focus}. ${replay}`])(
  'F6 detects a separate replay in one Guidepup entry: %s',
  async (entry) => {
    const nvda = {
      clearSpokenPhraseLog: vi.fn().mockResolvedValue(undefined),
      spokenPhraseLog: vi.fn().mockResolvedValue([entry]),
    };
    const log = await utterances(nvda, vi.fn(), vi.fn());
    expect(outsideFocus(log)).toBe(replay.toLowerCase());
  },
);

test('F6 reads the completed log once and accepts the focus utterance', async () => {
  const log: string[] = [];
  const nvda = {
    clearSpokenPhraseLog: vi.fn().mockResolvedValue(undefined),
    spokenPhraseLog: vi.fn().mockResolvedValue(log),
  };
  const speech = await utterances(
    nvda,
    async () => {
      await Promise.resolve();
      log.push(focus);
    },
    vi.fn(),
  );
  expect(nvda.spokenPhraseLog).toHaveBeenCalledOnce();
  expect(speech).toEqual([focus.toLowerCase()]);
  expect(outsideFocus(speech)).toBe('');
});

test.each(['childList', 'characterData'])(
  'F6 detects a %s write to an existing polite region',
  async (type) => {
    const region = document.body.appendChild(document.createElement('div'));
    onTestFinished(() => region.remove());
    region.setAttribute('aria-live', 'polite');
    const text = region.appendChild(document.createTextNode(''));
    const stop = watchLiveRegions();
    if (type === 'characterData') text.data = replay;
    else region.textContent = replay;
    await Promise.resolve();
    expect(stop()).toBe(true);
  },
);

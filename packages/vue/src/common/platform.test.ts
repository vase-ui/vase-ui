import { server } from 'vitest/browser';
import { expect, describe, it } from 'vitest';
import { platform } from './platform';

describe('platform.engine', () => {
  it('names the engine that runs the test', () => {
    const { browser } = server;
    const { blink, webkit } = platform.engine;

    expect({ blink, webkit }).toEqual({
      blink: browser === 'chromium',
      webkit: browser === 'webkit',
    });
  });
});

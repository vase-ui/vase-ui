import { describe, expect, it, onTestFinished, vi } from 'vitest';
import { inject, onUnmounted, warn } from 'vue';
import { takeReportedMessages } from '#test-utils';
import CallInSetup from './fixtures/CallInSetup.vue';
import { createAppOf, mount } from './render';
import { recordVueWarnings } from './reportedMessages';

/** Mounts a component that calls `call` in its `setup`, and records the Vue warnings of its app. */
function mountRecorded(call: () => void) {
  const app = createAppOf(CallInSetup, { call }, false);
  recordVueWarnings(app);
  const root = document.body.appendChild(document.createElement('div'));
  onTestFinished(() => root.remove());
  app.mount(root);
  onTestFinished(() => app.unmount());
}

describe('reported messages', () => {
  it('fails a test in which a part makes Vue warn', { fails: true }, () => {
    mountRecorded(() => inject('missing'));
  });

  it.each([
    { name: 'console.warn', method: 'warn' },
    { name: 'console.error', method: 'error' },
  ] as const)(
    'fails a test in which a call to $name reaches the console',
    { fails: true },
    ({ method }) => {
      console[method]('text');
    },
  );

  it('fails a test in which the unmount makes Vue warn', { fails: true }, () => {
    mountRecorded(() => onUnmounted(() => warn('warning raised in the unmount')));
  });

  it(
    'fails a test in which the unmount calls console.warn while a spy replaces it',
    { fails: true },
    () => {
      vi.spyOn(console, 'warn').mockImplementation(() => {});
      mount(CallInSetup, { call: () => onUnmounted(() => console.warn('message of the unmount')) });
    },
  );

  it('gives the Vue warning to a test that takes it', () => {
    mountRecorded(() => inject('missing'));

    expect(takeReportedMessages()).toEqual([
      expect.stringMatching(/^Vue warning: injection "missing" not found/),
    ]);
  });

  it('gives no message when Vue does not warn', () => {
    mountRecorded(() => {});

    expect(takeReportedMessages()).toEqual([]);
  });

  it('records a Vue warning while a spy replaces console.warn', () => {
    const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});

    mountRecorded(() => inject('missing'));

    expect(takeReportedMessages()).toEqual([
      expect.stringMatching(/^Vue warning: injection "missing" not found/),
    ]);
    expect(warnSpy).not.toHaveBeenCalled();
  });

  // The case above leaves its spy on `console.warn`: `vi.resetAllMocks()` in the setup resets the
  // spy and does not remove it.
  it('records a console call after a test replaced console.warn', () => {
    console.warn('text');

    expect(takeReportedMessages()).toEqual(['console.warn: text']);
  });

  // A `setup` that throws leaves the current instance of Vue set, so this case is last.
  it('gives one warning when a part throws in setup', () => {
    expect(() =>
      mountRecorded(() => {
        throw new Error('error raised in the setup');
      }),
    ).toThrow('error raised in the setup');

    expect(takeReportedMessages()).toEqual([
      expect.stringMatching(/^Vue warning: Unhandled error during execution of setup function/),
    ]);
  });
});

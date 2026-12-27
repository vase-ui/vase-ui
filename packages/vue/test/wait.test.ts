import { afterEach, describe, expect, it, onTestFinished, vi } from 'vitest';
import { onMounted } from 'vue';
import { waitForLaterMillisecond } from '#test-utils';
import ClickTarget from './fixtures/ClickTarget.vue';
import { mount } from './render';

describe('waitForLaterMillisecond', () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  /**
   * Mounts an element with a capture listener and a bubble listener, and clicks it after the wait.
   * The component calls `call` in its `setup`.
   */
  async function mountAndClick(call?: () => void) {
    const capture = vi.fn();
    const bubble = vi.fn();
    const { root, unmount } = await waitForLaterMillisecond(() =>
      mount(ClickTarget, { call, capture, bubble }),
    );

    (root.firstElementChild as HTMLElement).click();
    unmount();

    return { capture: capture.mock.calls.length, bubble: bubble.mock.calls.length };
  }
  const BOTH = { capture: 1, bubble: 1 };

  async function countFailures() {
    let failures = 0;
    for (let index = 0; index < 100; index += 1) {
      const calls = await mountAndClick();
      if (calls.capture !== 1 || calls.bubble !== 1) failures += 1;
    }
    return failures;
  }

  describe('a click right after the mount', () => {
    it('runs the capture listener and the bubble listener of one element', async () => {
      expect(await countFailures()).toBe(0);
    });

    it('runs both listeners under fake timers, and the wait ends', async () => {
      vi.useFakeTimers();

      expect(await mountAndClick()).toEqual(BOTH);
    });

    it('runs both listeners under fake timers that leave Date real', async () => {
      vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });

      expect(await countFailures()).toBe(0);
    });

    it('runs both listeners with a mocked date and real timers, and the wait ends', async () => {
      vi.setSystemTime(new Date('2026-01-01T00:00:00Z'));

      expect(await mountAndClick()).toEqual(BOTH);
    });

    it('runs both listeners with a mocked date and a mount longer than one frame, and the wait ends', async () => {
      vi.setSystemTime(new Date('2026-01-01T00:00:00Z'));

      // The mocked date does not move while the mount holds the page for 20 ms of real time.
      const calls = await mountAndClick(() =>
        onMounted(() => {
          const end = performance.now() + 20;
          while (performance.now() < end) {
            // The loop holds the page.
          }
        }),
      );

      expect(calls).toEqual(BOTH);
    });

    describe('when the wall clock steps by 3 ms', () => {
      let offset = 0;
      let stepAfter = Number.POSITIVE_INFINITY;
      let lateReadAfter = Number.POSITIVE_INFINITY;

      function stepBack() {
        offset -= 3;
      }

      // Each read of `Date.now()` or `performance.now()` moves both clocks by 0.01 ms. The cases
      // thus do not depend on the timer resolution of the browser, which is 1 ms in Firefox and
      // WebKit. A click right after a mount comes in the millisecond of the mount, unless the helper
      // waits. `Date.now()` adds `offset`. At its first read that is later than `stepAfter`, it steps
      // back. At its first read after the time `lateReadAfter` of `performance.now()`, it gives a
      // time that is 3 ms later than the clock, one time. The clocks do not step.
      function mockClocks() {
        let microseconds = Date.now() * 1000;
        offset = 0;
        stepAfter = Number.POSITIVE_INFINITY;
        lateReadAfter = Number.POSITIVE_INFINITY;
        const read = () => {
          microseconds += 10;
          return microseconds / 1000;
        };
        const performanceNow = vi.spyOn(performance, 'now').mockImplementation(read);
        const dateNow = vi.spyOn(Date, 'now').mockImplementation(() => {
          const time = read();
          const now = Math.floor(time) + offset;
          if (time > lateReadAfter) {
            lateReadAfter = Number.POSITIVE_INFINITY;
            return now + 3;
          }
          if (now > stepAfter) {
            stepAfter = Number.POSITIVE_INFINITY;
            stepBack();
            return now - 3;
          }
          return now;
        });
        onTestFinished(() => {
          dateNow.mockRestore();
          performanceNow.mockRestore();
        });
      }

      // Vue calls `onMounted` after it attaches the listeners of the element.
      it('runs both listeners for a step back during the action', async () => {
        mockClocks();

        expect(await mountAndClick(() => onMounted(stepBack))).toEqual(BOTH);
      });

      // The step comes when the clock first gives a later millisecond than the mount.
      it('runs both listeners for a step back during the wait', async () => {
        mockClocks();
        const calls = await mountAndClick(() =>
          onMounted(() => {
            stepAfter = Date.now();
          }),
        );

        expect(calls).toEqual(BOTH);
      });

      // The helper reads each clock one time to find the latest stamp, and each read moves the
      // clocks by 0.01 ms. A late read that comes 0.05 ms after `onMounted` is thus a read of the
      // loop that waits, not a read of the latest stamp. A late read of the latest stamp only makes
      // the wait longer, so it does not test the loop.
      it('runs both listeners for one read during the wait that is 3 ms too late', async () => {
        mockClocks();
        const calls = await mountAndClick(() =>
          onMounted(() => {
            lateReadAfter = performance.now() + 0.05;
          }),
        );

        expect(calls).toEqual(BOTH);
      });

      // Vue runs `setup` before it attaches the listeners of the element.
      it('runs both listeners for a step forward during the action', async () => {
        mockClocks();
        const calls = await mountAndClick(() => {
          offset += 3;
        });

        expect(calls).toEqual(BOTH);
      });
    });
  });

  describe('under fake timers', () => {
    it('runs a frame callback of the action at the next frame', async () => {
      vi.useFakeTimers();
      const frame = vi.fn();

      await waitForLaterMillisecond(() => requestAnimationFrame(frame));
      expect(frame).not.toHaveBeenCalled();

      vi.advanceTimersToNextFrame();
      expect(frame).toHaveBeenCalledTimes(1);
    });

    it('runs no timer of the action, and each timer keeps its delay', async () => {
      vi.useFakeTimers();
      const immediate = vi.fn();
      const delayed = vi.fn();

      await waitForLaterMillisecond(() => {
        setTimeout(immediate, 0);
        setTimeout(delayed, 100);
      });
      expect(immediate).not.toHaveBeenCalled();

      vi.advanceTimersByTime(99);
      expect(immediate).toHaveBeenCalledTimes(1);
      expect(delayed).not.toHaveBeenCalled();

      vi.advanceTimersByTime(1);
      expect(delayed).toHaveBeenCalledTimes(1);
    });
  });
});

import { onTestFinished, vi } from 'vitest';

/**
 * Waits for the specified number of milliseconds.
 */
export async function wait(ms: number) {
  await new Promise((resolve) => {
    setTimeout(resolve, ms);
  });
}

/**
 * Waits for a single animation frame.
 */
export async function waitSingleFrame(): Promise<void> {
  return new Promise((resolve) => {
    requestAnimationFrame(() => {
      resolve();
    });
  });
}

/**
 * Resolves with the value of `read` `ms` milliseconds after the next `type` event of `target`. A
 * command of `userEvent` can take more time than a delay, so a wait that starts after the command
 * can end after the delay. The window gets the event in the capture phase, before the listeners of
 * the parts. A timer of `ms` or more that a part starts in that event or later runs after this one
 * (https://html.spec.whatwg.org/multipage/timers-and-user-prompts.html#run-steps-after-a-timeout).
 */
export function readAfter<T>(target: Element, type: string, ms: number, read: () => T) {
  return new Promise<T>((resolve) => {
    const remove = () => window.removeEventListener(type, listener, true);
    function listener(event: Event) {
      if (event.target !== target) return;
      remove();
      setTimeout(() => resolve(read()), ms);
    }
    window.addEventListener(type, listener, true);
    onTestFinished(remove);
  });
}

/**
 * Resolves with the value of `read` in the task of the first change of the DOM after which `ready`
 * gives `true`. A command of `userEvent` can end long after such a change, and a delay or a leave
 * that started at the change can end first. The callback of a `MutationObserver` runs in the task
 * of the change, after Vue rendered it.
 */
export function readWhen<T>(ready: () => boolean, read: () => T) {
  return new Promise<T>((resolve) => {
    const observer = new MutationObserver(() => {
      if (!ready()) return;
      observer.disconnect();
      resolve(read());
    });
    observer.observe(document, { subtree: true, childList: true, attributes: true });
    onTestFinished(() => observer.disconnect());
  });
}

// The fake clock of Vitest runs a frame each 16 ms from the time when fake timers start.
const FAKE_FRAME_DURATION = 16;

/** A reading of the wall clock and of the monotonic clock at one time. */
interface ClockMark {
  wall: number;
  monotonic: number;
}

function markClock(): ClockMark {
  return { wall: Date.now(), monotonic: performance.now() };
}

/**
 * Waits until `Date.now()` is later than each stamp that Vue can give a listener that it attaches
 * after `mark`. Vue stamps a listener with `Date.now()` when it attaches it.
 * No wait covers a step back of the wall clock between the end of the wait and the next event. In
 * Firefox and WebKit, `performance.now()` gives whole milliseconds, so the wait can end too early
 * when the wall clock steps back after `mark`. No wait covers a late read of `Date.now()`, as
 * `isWallClockLaterThan` describes it, when Vue stamps a listener.
 */
async function waitPastStampsSince(mark: ClockMark) {
  // The system can set the wall clock back by some milliseconds. `Date.now()` is then smaller than
  // the stamp of a listener that Vue attached before the step. The monotonic clock has no steps,
  // so the second value is the latest stamp that the wall clock gives with no step back.
  // `Date.now()` is the latest stamp after a step forward.
  const stamp = Math.max(Date.now(), mark.wall + Math.ceil(performance.now() - mark.monotonic));
  const mockedTime = vi.getMockedSystemTime()?.getTime();
  if (mockedTime !== undefined) {
    // Fake timers and a call of `vi.setSystemTime` with no fake timers both mock the clock. A
    // mocked clock does not move during the loop below, so the loop would not end.
    // `vi.setSystemTime` runs no timer and moves each pending timer with the clock, but the frames
    // stay at their times. A move of whole frames thus keeps each frame callback in its frame. A
    // frame callback that a part requested before the move runs at the next
    // `vi.advanceTimersToNextFrame()`.
    // With a mocked `Date` and a real `performance.now()`, the stamp can be more than one frame
    // after `Date.now()`.
    // Each move makes a mocked `Date.now()` at least 16 ms later. A part that measures a time with
    // `Date.now()` thus measures at least 16 ms more than its timers waited.
    const frames = Math.max(1, Math.ceil((stamp + 1 - Date.now()) / FAKE_FRAME_DURATION));
    vi.setSystemTime(mockedTime + frames * FAKE_FRAME_DURATION);
  }
  // Fake timers can leave `Date` real. The loop ends only at a later time, so a step back of the
  // wall clock during the loop does not end it. It waits in microtasks, because a case can assert
  // the state before the next task.
  while (!isWallClockLaterThan(stamp)) {
    await Promise.resolve();
  }
}

/**
 * Tells if the wall clock is later than `stamp` in two reads, one directly after the other. On
 * macOS, one read of `Date.now()` can give a time that is some milliseconds later than the read
 * before it and the read after it.
 */
function isWallClockLaterThan(stamp: number) {
  return Date.now() > stamp && Date.now() > stamp;
}

/**
 * Runs `action`, then waits until `Date.now()` is later than each stamp that Vue can give a
 * listener that it attached during `action`. Vue stamps an event with `Date.now()` in the first
 * listener that gets it. It skips each later listener that it attached in that millisecond or
 * after it. Give the action that mounts the target of the next event, so that the event reaches
 * each listener of the target.
 * The function reads the clocks before the action, because a step back during the action cannot
 * be seen after it.
 * @example await waitForLaterMillisecond(() => user.click(trigger));
 * @returns The result of `action`.
 */
export async function waitForLaterMillisecond<Result>(
  action: () => Result,
): Promise<Awaited<Result>> {
  const mark = markClock();
  const result = await action();
  await waitPastStampsSince(mark);
  return result;
}

import { afterAll, beforeEach, describe, expect, it, onTestFinished, vi } from 'vitest';
import { commands, server, userEvent } from 'vitest/browser';
import { takeReportedMessages, waitFor, waitSingleFrame } from '#test-utils';
import { wait } from './wait';

/** Adds an element to `<body>` until the test ends. */
function add<Name extends keyof HTMLElementTagNameMap>(name: Name, style = '') {
  const element = document.body.appendChild(document.createElement(name));
  element.style.cssText = style;
  onTestFinished(() => element.remove());
  return element;
}

describe('test setup', () => {
  it('gives toBeVisible the meaning of @testing-library/jest-dom: an empty element in the document is visible', () => {
    expect(add('div')).toBeVisible();
  });
});

describe('task boundary between tests', () => {
  // Vitest runs the tests of a file in order. In a pair, the first test only makes the state that
  // the second test reads.

  describe('a test that ends in a ResizeObserver callback', () => {
    function observeBox(onResize: () => void) {
      const observer = new ResizeObserver(onResize);
      observer.observe(add('div', 'width: 100px; height: 100px'));
      onTestFinished(() => observer.disconnect());
    }

    it('ends in the callback of the observer', async () => {
      await new Promise<void>((resolve) => observeBox(resolve));
    });

    it('gets no loop error from the observer of the last test', async () => {
      observeBox(() => {});
      await waitSingleFrame();

      expect(takeReportedMessages()).toEqual([]);
    });
  });

  describe('a test that leaves a 0 ms timer', () => {
    // A plain variable: `vi.resetAllMocks()` of the setup clears a `vi.fn()` between the two tests.
    let hasTimerRun = false;

    it('sets a 0 ms timer and ends', () => {
      setTimeout(() => {
        hasTimerRun = true;
      }, 0);
    });

    it('starts after the timer of the last test ran', () => {
      expect(hasTimerRun).toBe(true);
    });
  });

  describe('a test whose 0 ms timer writes to the console', () => {
    // The wait runs before the check of the messages. The check then sees the message of the timer
    // and fails the test. With the wait after the check, the message reaches the console, the test
    // passes, and `fails` reports an error.
    it('fails a test whose 0 ms timer writes to console.error', { fails: true }, () => {
      setTimeout(() => {
        console.error('text');
      }, 0);
    });
  });

  describe('a test that leaves fake timers on', () => {
    afterAll(() => {
      vi.useRealTimers();
    });

    it('turns fake timers on and ends', () => {
      vi.useFakeTimers();
    });

    it('keeps the fake timers of the last test', () => {
      expect(vi.isFakeTimers()).toBe(true);
    });
  });
});

describe('the page between tests', () => {
  // Vitest runs the tests of a file in order. In each pair, the first test fails, and the second test
  // reads the page.

  // The step after the wait adds an element to `<body>`.
  let isSecondTestRunning = false;
  it('times out in a wait that ends in the next test', { fails: true, timeout: 1 }, async () => {
    await waitFor(() => expect(isSecondTestRunning).toBe(true));
    document.body.append(document.createElement('output'));
  });

  it('gets no element of a step of the last test after its time-out', async () => {
    isSecondTestRunning = true;
    await waitSingleFrame();
    await waitSingleFrame();

    expect(document.body.children).toHaveLength(0);
  });

  it('fails by an element that it leaves in <body>', { fails: true }, () => {
    document.body.append(document.createElement('output'));
  });

  it('starts with an empty <body> after the test that left an element', () => {
    expect(document.body.children).toHaveLength(0);
  });
});

describe('real pointer between tests', () => {
  // Vitest runs the tests of a file in order. In each pair, the first test puts the real pointer on
  // a point. The element of the second test is at that point.
  const SPOT = 'position: fixed; left: 0; top: 0; width: 100px; height: 100px';

  function addSpot() {
    const onPointerover = vi.fn();
    const spot = add('div', SPOT);
    spot.addEventListener('pointerover', onPointerover);
    return { spot, onPointerover };
  }

  it('puts the real pointer on an element and ends', async () => {
    const { spot, onPointerover } = addSpot();
    await userEvent.hover(spot);

    expect(onPointerover).toHaveBeenCalled();
  });

  it('gets no hover event from the real pointer of the last test', async () => {
    const { onPointerover } = addSpot();
    // For a pointer that does not move, Chromium and Firefox send the hover events in two frames or
    // fewer. WebKit sends them later, so without the move this case fails only in the other two.
    await waitSingleFrame();
    await waitSingleFrame();

    expect(onPointerover).not.toHaveBeenCalled();
  });

  // The first test ends by a time-out while the browser still does its 50 moves.
  it('times out in a pointer move', { fails: true, timeout: 1 }, async () => {
    await userEvent.pointer(Array.from({ length: 50 }, () => ({ coords: { x: 50, y: 50 } })));
  });

  it('gets no hover event from the pointer move of the last test', async () => {
    const { onPointerover } = addSpot();
    await waitSingleFrame();
    await waitSingleFrame();

    expect(onPointerover).not.toHaveBeenCalled();
  });
});

// A probe for the popup would skip the first case if Firefox stopped opening it.
describe.runIf(server.browser === 'firefox')('validation popup of Firefox between tests', () => {
  const SPOT = 'position: fixed; left: 0; top: 0; width: 200px; height: 100px';
  // The next test presses below the input, where Firefox shows the popup.
  const PLACE_OF_POPUP = { position: { x: 50, y: 45 } };

  function reportInvalidForm() {
    const form = add('form');
    const spot = form.appendChild(document.createElement('div'));
    spot.style.cssText = SPOT;
    // A press on this element keeps the focus on the input, so it does not close the popup.
    spot.addEventListener('mousedown', (event) => event.preventDefault());
    const input = form.appendChild(document.createElement('input'));
    input.required = true;
    input.style.cssText = 'position: fixed; left: 0; top: 0';
    form.appendChild(document.createElement('button')).click();

    expect(input).toHaveFocus();
    return spot;
  }

  async function countLostPresses(pressCount: number) {
    const onPointerdown = vi.fn();
    const spot = add('div', SPOT);
    spot.addEventListener('pointerdown', onPointerdown);
    for (let press = 0; press < pressCount; press += 1) {
      await userEvent.click(spot, PLACE_OF_POPUP);
    }
    return pressCount - onPointerdown.mock.calls.length;
  }

  it('reports an invalid form and ends after the popup opens', async () => {
    const onPointerdown = vi.fn();
    const spot = reportInvalidForm();
    spot.addEventListener('pointerdown', onPointerdown);

    // The page gets no press that the open popup takes.
    let isPopupOpen = false;
    for (let press = 0; press < 200 && !isPopupOpen; press += 1) {
      onPointerdown.mockClear();
      await userEvent.click(spot, PLACE_OF_POPUP);
      isPopupOpen = onPointerdown.mock.calls.length === 0;
    }

    expect(isPopupOpen).toBe(true);
  });

  it('gets a real press at the place of the open popup of the last test', async () => {
    expect(await countLostPresses(1)).toBe(0);
  });

  it('ends as soon as it reports an invalid form', () => {
    reportInvalidForm();
  });

  // A pending popup can let the first press through and take a later one.
  it('gets each real press at the place of the popup that the last test started', async () => {
    expect(await countLostPresses(40)).toBe(0);
  });

  describe('a synthetic invalid event', () => {
    const events: Event[] = [];
    function recordInvalid(event: Event) {
      events.push(event);
    }
    afterAll(() => window.removeEventListener('invalid', recordInvalid, true));

    it('dispatches the event', () => {
      // A repeat of this case starts a new list.
      events.length = 0;
      window.addEventListener('invalid', recordInvalid, true);
      add('input').dispatchEvent(new Event('invalid'));
    });

    it('starts without a validation report from the synthetic event', () => {
      expect(events.map((event) => event.isTrusted)).toEqual([false]);
    });
  });
});

describe('real keyboard between tests', () => {
  // Vitest runs the tests of a file in order. In each pair, the first test ends by a time-out while
  // the browser still does its key command.

  // The record starts with the test, so it also gets the keys of an earlier command.
  async function typeKeyInNewInput() {
    const keydowns: { key: string; shiftKey: boolean }[] = [];
    function recordKeydown({ key, shiftKey }: KeyboardEvent) {
      keydowns.push({ key, shiftKey });
    }
    window.addEventListener('keydown', recordKeydown, { capture: true });
    onTestFinished(() => {
      window.removeEventListener('keydown', recordKeydown, { capture: true });
    });
    add('input').focus();
    await userEvent.keyboard('a');
    return keydowns;
  }

  // The command holds Shift when it ends.
  it('times out in a key command', { fails: true, timeout: 1 }, async () => {
    await userEvent.keyboard(`{Shift>}${'{End}'.repeat(200)}`);
  });

  it('gets no key of the last test and no Shift that it held', async () => {
    expect(await typeKeyInNewInput()).toEqual([{ key: 'a', shiftKey: false }]);
  });

  // The second command is a step of the function after its time-out.
  it('times out in the first of two key commands', { fails: true, timeout: 1 }, async () => {
    await userEvent.keyboard('{End}'.repeat(50));
    await userEvent.keyboard('{End}'.repeat(200));
  });

  it('gets no key of a step of the last test after its time-out', async () => {
    expect(await typeKeyInNewInput()).toEqual([{ key: 'a', shiftKey: false }]);
  });
});

describe('pointer lock', () => {
  // A browser can give a pointer lock to a request that comes in a real press.
  it('gets no pointer lock for a real press', async () => {
    let refusal: Promise<unknown> | undefined;
    const button = add('button');
    button.addEventListener('pointerdown', () => {
      refusal = document.body.requestPointerLock().then(
        () => null,
        (error: unknown) => error,
      );
    });
    await userEvent.click(button);

    expect(await refusal).toBeInstanceOf(DOMException);
    expect(document.pointerLockElement).toBe(null);
  });
});

describe('real clipboard across parallel test files', () => {
  // Vitest runs the tests of a file in order. Each second test checks that the first test released
  // the clipboard lock.

  it('waits for another holder before a real copy, and ignores a stale unlock token', async () => {
    const stale = await commands.lockClipboard();
    await commands.unlockClipboard(stale);

    const input = add('input');
    input.value = 'abc';
    input.focus();
    input.select();

    const other = await commands.lockClipboard();
    let copied = false;
    const copy = userEvent.copy().then(() => {
      copied = true;
    });
    try {
      await commands.unlockClipboard(stale);
      await wait(30);
      expect(copied).toBe(false);
      await commands.unlockClipboard(other);
      await copy;
      expect(copied).toBe(true);
    } finally {
      await commands.unlockClipboard(other);
    }
  });

  it('releases the clipboard lock when the last test ended', async () => {
    const token = await commands.lockClipboard();
    await commands.unlockClipboard(token);
  });

  describe('a test that times out while it waits for the clipboard', () => {
    let other: number | undefined;
    beforeEach(async () => {
      other = await commands.lockClipboard();
    });

    it('times out while it waits for the clipboard', { fails: true, timeout: 1 }, async () => {
      const held = other!;
      other = undefined;
      // Unlock after the test times out and `setup.ts` counts it as ended.
      onTestFinished(() => {
        setTimeout(() => {
          void commands.unlockClipboard(held);
        }, 0);
      });
      await userEvent.copy();
    });
  });

  it('gets the clipboard lock after the timed-out waiter ended', async () => {
    const token = await commands.lockClipboard();
    await commands.unlockClipboard(token);
  });
});

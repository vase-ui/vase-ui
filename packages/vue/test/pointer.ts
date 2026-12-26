import type { CDPSession } from '@vitest/browser-playwright';
import { createEvent } from '@testing-library/dom';
import { onTestFinished, vi } from 'vitest';
import { server, userEvent } from 'vitest/browser';
import { fireEvent } from './fireEvent';

export async function moveMouse(from: HTMLElement, to: HTMLElement) {
  await fireEvent.pointerLeave(from, {
    pointerType: 'mouse',
    relatedTarget: to,
  });
  await fireEvent.mouseLeave(from, { relatedTarget: to });
  await fireEvent.pointerEnter(to, {
    pointerType: 'mouse',
    relatedTarget: from,
  });
  await fireEvent.mouseEnter(to, { relatedTarget: from });
  await fireEvent.mouseMove(to);
}

// `timeStamp` is required. Without it, the event gets the real clock of the browser, which is the
// dependency that these helpers remove.
type PointerInit = PointerEventInit & { timeStamp: number };

function firePointerEvent(
  type: 'pointerDown' | 'pointerMove' | 'pointerUp' | 'pointerCancel',
  element: Element,
  init: PointerInit,
) {
  const { timeStamp, ...eventInit } = init;

  if (!(timeStamp > 0)) {
    // An event of the browser has a stamp greater than 0.
    throw new Error(`firePointer: timeStamp must be greater than 0, received ${timeStamp}.`);
  }

  const event = createEvent[type](element, eventInit);

  // `timeStamp` is read-only and is not a member of `PointerEventInit`, so a browser stamps the
  // event with its own monotonic clock. The event then carries the real time between two calls,
  // which differs from run to run.
  Object.defineProperty(event, 'timeStamp', { value: timeStamp });

  return fireEvent(element, event);
}

/**
 * Fires pointer events that carry the `timeStamp` that they get, so that a test of the gesture
 * speed describes a fixed timeline.
 */
export const firePointer = {
  down: (element: Element, init: PointerInit) => firePointerEvent('pointerDown', element, init),
  move: (element: Element, init: PointerInit) => firePointerEvent('pointerMove', element, init),
  up: (element: Element, init: PointerInit) => firePointerEvent('pointerUp', element, init),
  cancel: (element: Element, init: PointerInit) => firePointerEvent('pointerCancel', element, init),
};

/**
 * Returns the client point of the center of `element` as the init of a mouse event. A dispatched
 * mouse event with no point has the point (0, 0).
 */
export function clientCenter(element: Element) {
  const rect = element.getBoundingClientRect();
  return { clientX: rect.left + rect.width / 2, clientY: rect.top + rect.height / 2 };
}

/**
 * Presses the main button of the real pointer at the center of `element` and holds it. `release`
 * lets the button go at the same point, or at `to`. A case that does not call it gets the release
 * at the same point when it ends.
 */
export async function holdPress(element: Element) {
  const { clientX, clientY } = clientCenter(element);
  const point = { x: clientX, y: clientY };
  let held = true;
  async function release(to: ClientPoint = point) {
    held = false;
    await userEvent.pointer({ coords: to, keys: '[/MouseLeft]' });
  }
  onTestFinished(async () => {
    if (held) {
      await release();
    }
  });
  await userEvent.pointer({ coords: point, keys: '[MouseLeft>]' });
  return { point, release };
}

/**
 * Sends the events of a press of a screen reader. The mouse pointer is 1 by 1 pixel with no pressure
 * in Chromium. In Firefox and WebKit, `startFastPress` has those values, so the pointer has no size.
 */
export function pressWithScreenReader(element: Element) {
  const size = server.browser === 'chromium' ? 1 : 0;
  const init = { bubbles: true, cancelable: true, detail: 0 };
  const pointer = { ...init, pointerType: 'mouse', width: size, height: size, pressure: 0 };
  element.dispatchEvent(new PointerEvent('pointerdown', pointer));
  element.dispatchEvent(new MouseEvent('mousedown', init));
  element.dispatchEvent(new PointerEvent('pointerup', pointer));
  element.dispatchEvent(new MouseEvent('mouseup', init));
  element.dispatchEvent(new MouseEvent('click', init));
}

/**
 * Starts a press of a mouse whose button is up again before the browser handles the press. On
 * macOS, WebKit and Firefox then give a `pointerdown` with no pressed button and no pressure.
 * `move` sends a move over an element, and `release` the release on `element` with its `click`, or
 * the release on another element.
 */
export function startFastPress(element: Element) {
  const at = (target: Element) => {
    const init = { ...clientCenter(target), bubbles: true, cancelable: true, composed: true };
    return {
      pointer: { ...init, pointerType: 'mouse', width: 1, height: 1, pressure: 0, buttons: 0 },
      mouse: { ...init, detail: 1 },
    };
  };
  const start = at(element);
  element.dispatchEvent(new PointerEvent('pointerdown', { ...start.pointer, detail: 1 }));
  element.dispatchEvent(new MouseEvent('mousedown', start.mouse));
  return {
    move(target: Element) {
      target.dispatchEvent(new PointerEvent('pointermove', at(target).pointer));
    },
    release(target = element) {
      const { pointer, mouse } = at(target);
      target.dispatchEvent(new PointerEvent('pointerup', { ...pointer, detail: 1 }));
      target.dispatchEvent(new MouseEvent('mouseup', mouse));
      if (target === element) {
        target.dispatchEvent(new PointerEvent('click', { ...pointer, detail: 1 }));
      }
    },
  };
}

/**
 * Drags with the real pointer, as `userEvent.dragAndDrop`. Vitest runs later test files in the
 * same page, so the helper removes what the drag leaves when the case ends.
 *
 * WebKit ends the drag of a draggable element with no `pointerup` and no `pointercancel`. The page
 * then keeps the button pressed, and its next press gives no `pointerdown`. In WebKit, the helper
 * releases the button off the page.
 *
 * Playwright sends the drag events of Firefox with pointer 0, and its mouse with another pointer.
 * Firefox keeps pointer 0 at the drop point. After each change of the layout, Firefox gives
 * `pointerover` and `:hover` to the element under that point. In Firefox, the helper ends a second
 * drag on the edge of the page, where pointer 0 is over no element that a test renders.
 */
export async function dragAndDrop(...args: Parameters<typeof userEvent.dragAndDrop>) {
  if (server.browser === 'webkit') {
    onTestFinished(() => userEvent.pointer({ coords: { x: -1, y: -1 }, keys: '[/MouseLeft]' }));
  }
  if (server.browser === 'firefox') {
    onTestFinished(dropOnEdge);
  }
  // eslint-disable-next-line no-restricted-properties -- This helper is the one call of the command.
  await userEvent.dragAndDrop(...args);
}

async function dropOnEdge() {
  const handle = document.body.appendChild(document.createElement('div'));
  handle.draggable = true;
  handle.style.cssText =
    'position: fixed; z-index: 2147483647; left: 0; top: 0; width: 20px; height: 20px';
  try {
    // Playwright ignores a release past the edge of the page.
    await userEvent.pointer([
      { coords: { x: 10, y: 10 }, keys: '[MouseLeft>]' },
      { coords: { x: 30, y: 30 } },
      { coords: { x: innerWidth, y: innerHeight }, keys: '[/MouseLeft]' },
    ]);
  } finally {
    handle.remove();
  }
}

interface ClientPoint {
  x: number;
  y: number;
}

// The protocol takes the coordinates of the top-level page, and the tester renders inside a scaled
// iframe.
function getProtocolPoint(point: ClientPoint): ClientPoint {
  const frameRect = window.frameElement?.getBoundingClientRect() ?? new DOMRect();
  const scale = frameRect.width / window.innerWidth || 1;
  return { x: frameRect.left + point.x * scale, y: frameRect.top + point.y * scale };
}

function getPointOnLine(from: ClientPoint, to: ClientPoint, step: number, steps: number) {
  return {
    x: from.x + ((to.x - from.x) * step) / steps,
    y: from.y + ((to.y - from.y) * step) / steps,
  };
}

/**
 * The time that a drag holds the pointer at its last point: a number of milliseconds, or a function
 * that runs while the pointer is down. A case with fake timers gives a function that moves the fake
 * clock.
 */
type Rest = number | (() => unknown);

async function holdFor(rest: Rest) {
  if (typeof rest === 'function') await rest();
  else if (rest > 0) await new Promise((resolve) => setTimeout(resolve, rest));
}

// One 60 Hz frame.
const TOUCH_STEP_SECONDS = 0.016;

/**
 * Drags a real touch from one client point of the test page to another, in `steps` moves, and lifts
 * it at the last point after `rest`. With no moves, it taps. Each move advances the protocol
 * timestamp by 16 ms. The lift advances it by `rest` when `rest` is greater than 0, else by 16 ms.
 * A stall on a busy machine then does not stretch the gesture. Only Chromium has the protocol that
 * the helper uses: guard a case that calls it with `it.skipIf(!platform.engine.blink)`.
 */
export async function touchDrag(from: ClientPoint, to: ClientPoint, steps = 6, rest: Rest = 0) {
  // Each engine loads this file, and only Chromium has a session. The import is lazy, as in the
  // other cases that call `cdp()`.
  const { cdp } = await import('vitest/browser');
  const session = cdp() as CDPSession;
  let timestamp = vi.getRealSystemTime() / 1000;
  const send = (
    type: 'touchStart' | 'touchMove' | 'touchEnd',
    point?: ClientPoint,
    advance = 0,
  ) => {
    timestamp += advance;
    return session.send('Input.dispatchTouchEvent', {
      type,
      touchPoints: point ? [getProtocolPoint(point)] : [],
      timestamp,
    });
  };
  await send('touchStart', from);
  try {
    for (let step = 1; step <= steps; step += 1) {
      await send('touchMove', getPointOnLine(from, to, step, steps), TOUCH_STEP_SECONDS);
    }
    await holdFor(rest);
  } finally {
    await send(
      'touchEnd',
      undefined,
      typeof rest === 'number' && rest > 0 ? rest / 1000 : TOUCH_STEP_SECONDS,
    );
  }
}

/**
 * Sends one real touch event at the client points that touch the page after it. Only Chromium has
 * the protocol that the helper uses: guard a case that calls it with `it.skipIf(!platform.engine.blink)`.
 */
export async function sendTouch(
  type: 'touchStart' | 'touchMove' | 'touchEnd' | 'touchCancel',
  points: ClientPoint[],
) {
  const { cdp } = await import('vitest/browser');
  await (cdp() as CDPSession).send('Input.dispatchTouchEvent', {
    type,
    touchPoints: points.map(getProtocolPoint),
  });
}

/**
 * Stops the fling that a real touch drag can start in Chromium. The touch starts at the top left of
 * the test page, and it ends with `touchCancel`, so it gives no `click`. Only Chromium has the
 * protocol that the helper uses.
 */
export async function stopFling() {
  await sendTouch('touchStart', [{ x: 0, y: 0 }]);
  await sendTouch('touchCancel', []);
}

/**
 * Drags a real pen from one client point of the test page to another, in `steps` moves, and lifts it
 * at the last point after `rest`. The pen then moves out of the test page, so it hovers over no
 * element that a later test renders. Only Chromium has the protocol that the helper uses: guard a
 * case that calls it with `it.skipIf(!platform.engine.blink)`.
 */
export async function penDrag(from: ClientPoint, to: ClientPoint, steps = 4, rest: Rest = 0) {
  const { cdp } = await import('vitest/browser');
  const session = cdp() as CDPSession;
  const send = (
    type: 'mouseMoved' | 'mousePressed' | 'mouseReleased',
    point: ClientPoint,
    buttons: number,
  ) =>
    session.send('Input.dispatchMouseEvent', {
      type,
      ...getProtocolPoint(point),
      button: type === 'mouseMoved' && buttons === 0 ? 'none' : 'left',
      buttons,
      clickCount: type === 'mouseMoved' ? 0 : 1,
      pointerType: 'pen',
    });
  await send('mouseMoved', from, 0);
  await send('mousePressed', from, 1);
  try {
    for (let step = 1; step <= steps; step += 1) {
      await send('mouseMoved', getPointOnLine(from, to, step, steps), 1);
    }
    await holdFor(rest);
  } finally {
    await send('mouseReleased', to, 0);
    await send('mouseMoved', { x: -10, y: -10 }, 0);
  }
}

function pathOf(element: Element | null) {
  const path: Element[] = [];
  for (let node = element; node; node = node.parentElement) path.push(node);
  return path;
}

/**
 * Moves a mouse pointer from `from` through the points, as a browser does: the boundary events of
 * each element that the pointer leaves or enters, then `pointermove`. `buttons` is the mask of the
 * buttons that a press holds down during the moves.
 */
export async function movePointerThrough(from: ClientPoint, points: ClientPoint[], buttons = 0) {
  let under = document.elementFromPoint(from.x, from.y);
  for (const point of points) {
    const target = document.elementFromPoint(point.x, point.y) ?? document.documentElement;
    const init = { pointerType: 'mouse', clientX: point.x, clientY: point.y, buttons };
    if (target !== under) {
      const left = pathOf(under);
      const entered = pathOf(target);
      for (const element of left) {
        if (!entered.includes(element))
          element.dispatchEvent(new PointerEvent('pointerleave', init));
      }
      for (const element of entered.reverse()) {
        if (!left.includes(element)) element.dispatchEvent(new PointerEvent('pointerenter', init));
      }
      under = target;
    }
    target.dispatchEvent(
      new PointerEvent('pointermove', { ...init, bubbles: true, composed: true }),
    );
    await new Promise((resolve) => setTimeout(resolve, 10));
  }
}

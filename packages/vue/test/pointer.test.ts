import { afterEach, expect, describe, it, vi } from 'vitest';
import { firePointer, penDrag, touchDrag, waitFor } from '#test-utils';
import { platform } from '../src/common/platform';

/** Adds an element that gives `onEvent` each press, move and release. */
function addTarget(onEvent: (event: PointerEvent) => void) {
  const target = document.body.appendChild(document.createElement('div'));
  target.style.cssText = 'width: 300px; height: 100px; touch-action: none';
  for (const type of ['pointerdown', 'pointermove', 'pointerup'] as const) {
    target.addEventListener(type, onEvent);
  }
  return target;
}

afterEach(() => document.body.replaceChildren());

describe('firePointer', () => {
  // `timeStamp` is read-only and not a valid `PointerEventInit` member, so `fireEvent` drops it and
  // the event gets the real monotonic clock of the browser. Every gesture test that asserts on
  // velocity depends on this helper putting the requested value back. Without it, such a test
  // reverts to real-clock timing and does not fail.
  it('reports the requested timeStamp to React handlers', async () => {
    const seen: number[] = [];
    const target = addTarget((event) => seen.push(event.timeStamp));

    await firePointer.down(target, { pointerId: 1, timeStamp: 1000 });
    await firePointer.move(target, { pointerId: 1, timeStamp: 1050 });
    await firePointer.up(target, { pointerId: 1, timeStamp: 1100 });

    expect(seen).toEqual([1000, 1050, 1100]);
  });

  // The rest of the init reaches the event through the constructor of `createEvent`. It is only as
  // good as the `PointerEvent` of the browser. A `window.PointerEvent = window.MouseEvent` shim
  // drops `pointerId` and `pointerType` with no failure: each consumer keys on `'touch'` and
  // `'pen'`, so `undefined` falls the same way as `'mouse'`.
  it('delivers the rest of the init alongside the timeStamp', async () => {
    const seen: Record<string, unknown>[] = [];
    const target = addTarget((event) =>
      seen.push({
        pointerId: event.pointerId,
        pointerType: event.pointerType,
        clientX: event.clientX,
        clientY: event.clientY,
        buttons: event.buttons,
        timeStamp: event.timeStamp,
      }),
    );

    await firePointer.move(target, {
      pointerId: 1,
      pointerType: 'mouse',
      clientX: 120,
      clientY: 40,
      buttons: 1,
      timeStamp: 1050,
    });

    expect(seen).toEqual([
      {
        pointerId: 1,
        pointerType: 'mouse',
        clientX: 120,
        clientY: 40,
        buttons: 1,
        timeStamp: 1050,
      },
    ]);
  });

  it('rejects a non-positive timeStamp instead of falling back to the real clock', () => {
    const seen: number[] = [];
    const target = addTarget((event) => seen.push(event.timeStamp));

    expect(() => firePointer.down(target, { pointerId: 1, timeStamp: 0 })).toThrow(
      /timeStamp must be greater than 0/,
    );
    expect(seen).toEqual([]);
  });
});

// Only Chromium has the protocol that the two helpers use.
describe('touchDrag and penDrag', () => {
  function recordTarget() {
    const seen: { type: string; pointerType: string; clientX: number; clientY: number }[] = [];
    const target = addTarget((event) => {
      seen.push({
        type: event.type,
        pointerType: event.pointerType,
        clientX: Math.round(event.clientX),
        clientY: Math.round(event.clientY),
      });
    });
    const rect = target.getBoundingClientRect();
    return { seen, from: { x: rect.left + 20, y: rect.top + 30 } };
  }

  it.skipIf(!platform.engine.blink)('drags a real touch between two client points', async () => {
    const { seen, from } = recordTarget();

    await touchDrag(from, { x: from.x + 60, y: from.y + 20 }, 3);

    await waitFor(() => {
      expect(seen.at(-1)?.type).toBe('pointerup');
    });
    expect(seen.every(({ pointerType }) => pointerType === 'touch')).toBe(true);
    expect(seen[0]).toMatchObject({ type: 'pointerdown', clientX: from.x, clientY: from.y });
    expect(seen.at(-1)).toMatchObject({ clientX: from.x + 60, clientY: from.y + 20 });
  });

  it.skipIf(!platform.engine.blink)(
    'advances touch timestamps by fixed steps and numeric rest, also across a stall or under fake timers',
    async () => {
      const stamps: { type: string; timeStamp: number }[] = [];
      let stall = true;
      const target = addTarget((event) => {
        stamps.push({ type: event.type, timeStamp: event.timeStamp });
        if (stall && event.type === 'pointerdown') {
          stall = false;
          const until = performance.now() + 1100;
          while (performance.now() < until) {
            // Block the page between protocol calls.
          }
        }
      });
      const rect = target.getBoundingClientRect();
      const point = { x: rect.left + 20, y: rect.top + 30 };

      await touchDrag(point, point, 0);
      await waitFor(() => {
        expect(stamps.at(-1)?.type).toBe('pointerup');
      });
      const [tapDown, tapUp] = stamps;
      expect(tapDown?.type).toBe('pointerdown');
      expect(tapUp?.type).toBe('pointerup');
      const tapDuration = (tapUp?.timeStamp ?? 0) - (tapDown?.timeStamp ?? 0);
      expect(tapDuration).toBeGreaterThan(0);
      expect(tapDuration).toBeLessThan(100);

      stamps.length = 0;
      await touchDrag(point, { x: point.x + 20, y: point.y }, 2);
      await waitFor(() => {
        expect(stamps.at(-1)?.type).toBe('pointerup');
      });
      expect(stamps.length).toBeGreaterThanOrEqual(4);
      for (let index = 1; index < stamps.length; index += 1) {
        const step = (stamps[index]?.timeStamp ?? 0) - (stamps[index - 1]?.timeStamp ?? Infinity);
        expect(step).toBeGreaterThan(0);
        expect(step).toBeLessThan(50);
      }
      const dragDuration = (stamps.at(-1)?.timeStamp ?? 0) - (stamps[0]?.timeStamp ?? 0);
      expect(dragDuration).toBeLessThan(100);

      stamps.length = 0;
      await touchDrag(point, point, 0, 200);
      await waitFor(() => {
        expect(stamps.at(-1)?.type).toBe('pointerup');
      });
      const [restDown, restUp] = stamps;
      expect(restDown?.type).toBe('pointerdown');
      expect(restUp?.type).toBe('pointerup');
      const restDuration = (restUp?.timeStamp ?? 0) - (restDown?.timeStamp ?? 0);
      expect(restDuration).toBeGreaterThanOrEqual(190);
      expect(restDuration).toBeLessThan(300);

      stamps.length = 0;
      await touchDrag(point, point, 0, () => {});
      await waitFor(() => {
        expect(stamps.at(-1)?.type).toBe('pointerup');
      });
      const [fnRestDown, fnRestUp] = stamps;
      expect(fnRestDown?.type).toBe('pointerdown');
      expect(fnRestUp?.type).toBe('pointerup');
      const fnRestDuration = (fnRestUp?.timeStamp ?? 0) - (fnRestDown?.timeStamp ?? 0);
      expect(fnRestDuration).toBeGreaterThan(0);
      expect(fnRestDuration).toBeLessThan(100);

      stamps.length = 0;
      try {
        vi.useFakeTimers({ now: 0 });
        await touchDrag(point, point, 0);
      } finally {
        vi.useRealTimers();
      }
      await waitFor(() => {
        expect(stamps.at(-1)?.type).toBe('pointerup');
      });
      const [fakeDown, fakeUp] = stamps;
      expect(fakeDown?.type).toBe('pointerdown');
      expect(fakeUp?.type).toBe('pointerup');
      const fakeDuration = (fakeUp?.timeStamp ?? 0) - (fakeDown?.timeStamp ?? 0);
      expect(fakeDuration).toBeGreaterThan(0);
      expect(fakeDuration).toBeLessThan(100);
    },
  );

  it.skipIf(!platform.engine.blink)('drags a real pen between two client points', async () => {
    const { seen, from } = recordTarget();

    await penDrag(from, { x: from.x + 60, y: from.y + 20 }, 3);

    await waitFor(() => {
      expect(seen.at(-1)?.type).toBe('pointerup');
    });
    expect(seen.every(({ pointerType }) => pointerType === 'pen')).toBe(true);
    expect(seen.find(({ type }) => type === 'pointerdown')).toMatchObject({
      clientX: from.x,
      clientY: from.y,
    });
    expect(seen.at(-1)).toMatchObject({ clientX: from.x + 60, clientY: from.y + 20 });
  });
});

import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { Frame } from './recorder.ts';
import { moveOf } from './toasts.ts';

/** A frame with the time since the frame before, or in which an animation of the toast ends. */
interface Step {
  top: number;
  gap?: number;
  ending?: boolean;
}

/** The verdict of a toast with these top edges. The frames are 16 ms apart, unless a step gives a gap. */
function verdictOf(...steps: (number | Step)[]) {
  let time = 0;
  const frames: Frame[] = steps.map((step, index) => {
    const { top, gap = 16, ending = false } = typeof step === 'number' ? { top: step } : step;
    time += index === 0 ? 0 : gap;
    return {
      time,
      elements: {
        toast: [
          {
            id: 0,
            visible: true,
            opacity: 1,
            rect: { x: 0, y: top, width: 360, height: 70 },
            ending,
          },
        ],
      },
      focus: {},
      focusInLayer: {},
      active: 'body',
    };
  });
  return moveOf({ frames, inputs: [] }, 0).verdict;
}

test('a wrong read in a frame in which an animation of the toast ends is not read', () => {
  // WebKit can give the place near the start of the animation in that frame.
  assert.equal(verdictOf(444, 456, 480, 505, 525, 530, { top: 456, ending: true }, 530), 'pass');
});

test('a jump in one frame fails', () => {
  assert.equal(verdictOf(444, 444, 530, 530), 'fail');
});

test('a jump at the end of an animation fails', () => {
  // The toast does not move in its animation, and then it is at its end place.
  assert.equal(verdictOf(444, 444, { top: 444, ending: true }, 530, 530), 'fail');
  assert.equal(verdictOf(444, 444, { top: 530, ending: true }), 'fail');
});

test('a long move over a slow frame gives no pass and no fail', () => {
  assert.equal(verdictOf(444, { top: 500, gap: 80 }, 530), 'not-valid');
});

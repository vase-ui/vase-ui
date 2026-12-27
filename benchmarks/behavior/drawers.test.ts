import assert from 'node:assert/strict';
import { test } from 'node:test';
import { largestMove, SETTLE_LONG_DRAG } from './drawers.ts';
import type { Frame } from './recorder.ts';
import { verdictOfMove } from './samples.ts';

const VIEWPORT_HEIGHT = 720;
/** The top edge of drawer 1 at its place: the drawer is 400 px high. */
const PLACE = VIEWPORT_HEIGHT - 400;

/** A frame with the time since the frame before, or in which an animation of the drawer ends. */
interface Step {
  top: number | null;
  gap?: number;
  ending?: boolean;
}

/**
 * Frames of the marker `drawer`, with the top edge of the drawer in each frame, or none. The frames
 * are 16 ms apart, unless a step gives another gap.
 */
function frames(...steps: (number | null | Step)[]): Frame[] {
  let time = 0;
  return steps.map((step, index) => {
    const {
      top,
      gap = 16,
      ending = false,
    } = step === null || typeof step === 'number' ? { top: step } : step;
    time += index === 0 ? 0 : gap;
    return {
      time,
      elements: {
        drawer:
          top === null
            ? []
            : [
                {
                  id: 0,
                  visible: true,
                  opacity: 1,
                  rect: { x: 0, y: top, width: 1280, height: 400 },
                  ending,
                },
              ],
      },
      focus: {},
      focusInLayer: {},
      active: 'body',
    };
  });
}

function moveOf(...steps: (number | null | Step)[]) {
  const move = largestMove(frames(...steps), 'drawer', VIEWPORT_HEIGHT);
  assert.ok(move !== undefined);
  return { distance: move.distance, verdict: verdictOfMove(move) };
}

test('the largest move is the largest change of the top edge between two frames', () => {
  assert.deepEqual(moveOf(420, 400, 360, 330, 320), { distance: 40, verdict: 'pass' });
});

test('a recording whose first frame shows no drawer has no move', () => {
  // The first frame comes before the release, so it must show the drawer.
  assert.equal(largestMove(frames(null, null), 'drawer', VIEWPORT_HEIGHT), undefined);
  assert.equal(largestMove(frames(730, null), 'drawer', VIEWPORT_HEIGHT), undefined);
});

test('a drawer that leaves the screen moves its edge to the bottom of the viewport', () => {
  // A removal at 620 px moves the edge 100 px, and a removal below the viewport moves it 0 px.
  assert.equal(moveOf(620, null).distance, 100);
  assert.equal(moveOf(700, 730, null).distance, 20);
});

test('a removal at the release of the long drag fails', () => {
  assert.deepEqual(moveOf(PLACE + SETTLE_LONG_DRAG, null), { distance: 150, verdict: 'fail' });
});

test('a long move over a slow frame gives no pass and no fail', () => {
  const release = PLACE + SETTLE_LONG_DRAG;
  // A smooth drawer that moves 50 px each 16 ms, and a removal.
  assert.deepEqual(moveOf(release, { top: VIEWPORT_HEIGHT, gap: 50 }), {
    distance: 150,
    verdict: 'not-valid',
  });
  assert.deepEqual(moveOf(release, { top: null, gap: 90 }), {
    distance: 150,
    verdict: 'not-valid',
  });
});

test('a jump fails also when a slow frame holds a longer move', () => {
  assert.deepEqual(moveOf(420, { top: 600, gap: 60 }, 480), { distance: 120, verdict: 'fail' });
});

test('a frame in which an animation of the drawer ends is not read', () => {
  // WebKit can give the place near the start of the animation in that frame.
  const closed = VIEWPORT_HEIGHT;
  assert.deepEqual(moveOf(640, 690, closed, { top: 581, ending: true }, closed), {
    distance: 50,
    verdict: 'pass',
  });
});

test('a removal after the end of an animation still fails', () => {
  // The frame that is not read does not make the gap of the move long.
  assert.deepEqual(moveOf(420, { top: 420, gap: 20 }, { top: 420, gap: 20, ending: true }, null), {
    distance: 300,
    verdict: 'fail',
  });
});

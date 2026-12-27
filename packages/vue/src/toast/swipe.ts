import { computed, nextTick, shallowRef, type CSSProperties } from 'vue';
import { getElementTransform } from '../common/getElementTransform';
import { usePointerPress } from '../common/pointerPress';

export type SwipeDirection = 'up' | 'down' | 'left' | 'right';

/** A release closes the toast after a movement of more pixels than this in a direction. */
const CLOSE_DISTANCE = 40;
/** A release this many pixels behind the furthest place of the swipe keeps the toast. */
const TURN_DISTANCE = 10;
const IGNORE_SELECTOR = 'button, a, input, textarea, [role="button"], [data-vase-ui-swipe-ignore]';

interface Swipe {
  readonly x: number;
  readonly y: number;
  /** With directions on the two axes, the first move of 1 px or more gives the axis. */
  axis: 'x' | 'y' | undefined;
  toward: SwipeDirection | undefined;
  /** The greatest distance toward `toward`, and the least one after it. */
  furthest: number;
  nearest: number;
}

/** The distance of a movement in a direction. */
function along(direction: SwipeDirection, { x, y }: { x: number; y: number }) {
  const distance = direction === 'left' || direction === 'right' ? x : y;
  return direction === 'up' || direction === 'left' ? -distance : distance;
}

/** The swipe that closes a toast. */
export function useToastSwipe(options: {
  directions: () => readonly SwipeDirection[];
  close: () => void;
}) {
  const direction = shallowRef<SwipeDirection>();
  const movement = shallowRef({ x: 0, y: 0 });
  /** The transform of the root at the start of the swipe that runs. */
  const origin = shallowRef<ReturnType<typeof getElementTransform>>();
  const swiping = computed(() => origin.value !== undefined);

  const has = (each: SwipeDirection) => options.directions().includes(each);
  const horizontal = computed(() => has('left') || has('right'));
  const vertical = computed(() => has('up') || has('down'));

  /** Against the directions, a movement grows as its square root. */
  function damp(distance: number, negative: SwipeDirection, positive: SwipeDirection) {
    return has(distance < 0 ? negative : positive)
      ? distance
      : Math.sign(distance) * Math.sqrt(Math.abs(distance));
  }

  function move(swipe: Swipe, event: PointerEvent) {
    const x = event.clientX - swipe.x;
    const y = event.clientY - swipe.y;
    if (!swipe.axis) {
      if (Math.hypot(x, y) < 1) return;
      swipe.axis = Math.abs(x) > Math.abs(y) ? 'x' : 'y';
    }
    movement.value =
      swipe.axis === 'x'
        ? { x: damp(x, 'left', 'right'), y: 0 }
        : { x: 0, y: damp(y, 'up', 'down') };
    swipe.toward ??= options.directions().find((each) => along(each, movement.value) > 0);
    if (!swipe.toward) return;
    direction.value = swipe.toward;
    const distance = along(swipe.toward, movement.value);
    swipe.nearest = Math.min(swipe.nearest, distance);
    // After a move back, the distance of a close permits the close again.
    if (distance > swipe.furthest || distance - swipe.nearest > CLOSE_DISTANCE) {
      swipe.furthest = swipe.nearest = distance;
    }
  }

  /** The user moved back to keep the toast. With two opposite directions, a move back closes too. */
  function turnedBack({ toward, furthest }: Swipe) {
    if (!toward || (has('left') && has('right')) || (has('up') && has('down'))) return false;
    return furthest - along(toward, movement.value) >= TURN_DISTANCE;
  }

  const { listeners } = usePointerPress<Swipe>({
    start(event) {
      if (!horizontal.value && !vertical.value) return undefined;
      if ((event.target as Element).closest(IGNORE_SELECTOR)) return undefined;
      origin.value = getElementTransform(event.currentTarget as HTMLElement);
      movement.value = { x: 0, y: 0 };
      return {
        x: event.clientX,
        y: event.clientY,
        axis: horizontal.value && vertical.value ? undefined : horizontal.value ? 'x' : 'y',
        toward: undefined,
        furthest: 0,
        nearest: 0,
      };
    },
    move,
    end(swipe, event, released) {
      // A move with no button down is the release too, and it has its own place.
      if (event?.type === 'pointermove') move(swipe, event);
      origin.value = undefined;
      direction.value =
        released && !turnedBack(swipe)
          ? options.directions().find((each) => along(each, movement.value) > CLOSE_DISTANCE)
          : undefined;
      // Vue does not patch an element that leaves, so the direction and the movement reach the
      // element before the close (test/measurements/toast.test.ts).
      if (direction.value) void nextTick(options.close);
      else movement.value = { x: 0, y: 0 };
    },
  });

  const style = computed<CSSProperties>(() => {
    const { x, y } = movement.value;
    return {
      '--toast-swipe-movement-x': `${x}px`,
      '--toast-swipe-movement-y': `${y}px`,
      // The browser starts no pan on the axis of the swipe, so it sends no `pointercancel`
      // (test/measurements/toast.test.ts).
      touchAction: horizontal.value
        ? vertical.value
          ? 'none'
          : 'pan-y'
        : vertical.value
          ? 'pan-x'
          : undefined,
      ...(origin.value && {
        transition: 'none',
        transform: `translateX(${origin.value.x + x}px) translateY(${origin.value.y + y}px) scale(${origin.value.scale})`,
        // Firefox and WebKit select text in the drag (test/measurements/toast.test.ts).
        'user-select': 'none',
        '-webkit-user-select': 'none',
      }),
    };
  });

  return { swiping, direction, style, listeners };
}

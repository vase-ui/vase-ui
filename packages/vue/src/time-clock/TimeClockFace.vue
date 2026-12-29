<script setup lang="ts">
import {
  computed,
  mergeProps,
  nextTick,
  onBeforeUnmount,
  onMounted,
  shallowRef,
  useAttrs,
} from 'vue';
import { createChangeEventDetails } from '../common/changeEventDetails';
import { getDisplayNames } from '../common/displayNames';
import { useElement } from '../common/element';
import { formatNumber } from '../common/formatNumber';
import { withGivenLabels } from '../common/name';
import { usePointerPress } from '../common/pointerPress';
import { visuallyHiddenInput } from '../common/visuallyHidden';
import { writeAttributes } from '../common/writeAttributes';
import { clockAttributes, injectClock } from './clock';
import type { TimeClockFaceProps, TimeClockFaceState } from './types';
import {
  angleOfPoint,
  faceNumber,
  faceNumberOfPoint,
  outerRingRadius,
  pagePlaces,
  ratioOfPoint,
  type TimeClockFaceNumber,
} from './views';

/** A press on the face, from its `pointerdown` to its end. */
interface Press {
  /** The radius of the outer ring at the press. */
  radius: number;
  /** The press selected a number. */
  selected: boolean;
}

defineOptions({ inheritAttrs: false });

const props = defineProps<TimeClockFaceProps>();
defineSlots<{
  default?(scope: { state: TimeClockFaceState }): unknown;
  /** Renders one number of the face. The face has no numbers without it. */
  number?(scope: { number: TimeClockFaceNumber; index: number }): unknown;
}>();

// The range input has the box of the face, so the focus ring of a screen reader fits the face. The
// face handles each press, so the input takes no pointer.
const INPUT_STYLE = {
  ...visuallyHiddenInput,
  inset: 0,
  margin: 0,
  width: '100%',
  height: '100%',
  pointerEvents: 'none',
};

const attrs = useAttrs();
const clock = injectClock();
const { element, setElement } = useElement<HTMLElement>();
const inputElement = shallowRef<HTMLInputElement | null>(null);
const state = computed<TimeClockFaceState>(() => clock.state);

// The attributes of the range input: the `id` and each ARIA attribute of the developer, and the
// rest for the face.
const inputAttrs = computed(() =>
  Object.fromEntries(
    Object.entries(attrs).filter(([name]) => name === 'id' || name.startsWith('aria-')),
  ),
);
const faceAttrs = computed(() =>
  Object.fromEntries(
    Object.entries(attrs).filter(([name]) => name !== 'id' && !name.startsWith('aria-')),
  ),
);

function valueText() {
  const { selectedNumber, view } = clock;
  return (
    props.getAriaValueText?.(selectedNumber.value, view) ??
    formatNumber(selectedNumber.value, clock.locale, {
      style: 'unit',
      unit: view,
      unitDisplay: 'long',
    })
  );
}

function inputProps() {
  const { grid, view, state: current } = clock;
  return mergeProps(
    {
      type: 'range',
      min: grid.first,
      max: grid.first + grid.count - 1,
      step: grid.step,
      value: clock.selectedNumber.value,
      disabled: current.disabled,
      'aria-label': getDisplayNames(clock.locale, { type: 'dateTimeField' }).of(view),
      'aria-valuetext': valueText(),
      'aria-readonly': current.readonly ? 'true' : undefined,
      // A server with other `Intl` data has another hour cycle and other names.
      'data-allow-mismatch': 'attribute',
      style: INPUT_STYLE,
      onInput,
    },
    withGivenLabels(inputAttrs.value),
  );
}

function setInput(target: unknown) {
  inputElement.value = target as HTMLInputElement | null;
  clock.setRangeInput(inputElement.value);
}

function onInput(event: Event) {
  const input = event.currentTarget as HTMLInputElement;
  clock.selectNumber(
    faceNumber(clock.view, clock.hourCycle, input.valueAsNumber),
    createChangeEventDetails('input-change', event),
  );
  // The input shows the value of the clock again after a change that the clock did not take.
  nextTick(() => {
    const shown = String(clock.selectedNumber.value);
    if (input.value !== shown) input.value = shown;
  });
}

function selectAt(press: Press, event: PointerEvent) {
  const rect = (event.currentTarget as HTMLElement).getBoundingClientRect();
  const point = { x: event.clientX, y: event.clientY };
  const number = faceNumberOfPoint(
    clock.view,
    clock.hourCycle,
    clock.grid.step,
    angleOfPoint(point, rect),
    ratioOfPoint(point, rect, press.radius),
  );
  if (clock.selectNumber(number, createChangeEventDetails('drag', event))) press.selected = true;
}

const pointer = usePointerPress<Press>({
  start(event) {
    const { disabled, readonly } = clock.state;
    if (disabled || readonly) return undefined;
    // The style sheet of the developer places the numbers, so the press measures the outer ring.
    const radius = outerRingRadius(
      (event.currentTarget as HTMLElement).getBoundingClientRect(),
      clock.outerNumbers.map((number) => number.getBoundingClientRect()),
    );
    const press = { radius, selected: false };
    clock.setDragging(true);
    // The browser would move the focus and select text.
    event.preventDefault();
    inputElement.value?.focus({ preventScroll: true });
    selectAt(press, event);
    return press;
  },
  move: selectAt,
  end(press, event, released) {
    clock.setDragging(false);
    if (event && released && press.selected) clock.commit({ reason: 'drag', event });
  },
});

// The browsers differ in the keys of a range input: the size of a page, the wrap, the direction and
// Enter (test/measurements/time-clock.test.ts). The face handles each key itself.
function onKeydown(event: KeyboardEvent) {
  if (
    event.defaultPrevented ||
    event.target !== inputElement.value ||
    event.altKey ||
    event.ctrlKey ||
    event.metaKey
  ) {
    return;
  }
  const details = () => createChangeEventDetails('keyboard', event);
  const page = pagePlaces(clock.view, clock.grid.step);
  switch (event.key) {
    case 'ArrowRight':
    case 'ArrowUp':
      clock.stepNumber(1, details());
      break;
    case 'ArrowLeft':
    case 'ArrowDown':
      clock.stepNumber(-1, details());
      break;
    case 'PageUp':
      clock.stepNumber(page, details());
      break;
    case 'PageDown':
      clock.stepNumber(-page, details());
      break;
    case 'Home':
      clock.selectEdge('first', details());
      break;
    case 'End':
      clock.selectEdge('last', details());
      break;
    case 'Enter':
    case ' ':
      clock.commit({ reason: 'keyboard', event });
      break;
    default:
      return;
  }
  event.preventDefault();
}

// No event of the pointer reaches a face that goes away.
onBeforeUnmount(pointer.cancel);

onMounted(() => {
  if (inputElement.value) writeAttributes(inputElement.value, inputProps());
});

defineExpose({
  element,
  /** The range input of the face, or `null` while it is not mounted. */
  inputElement,
});

// The attributes of the template, for `as`.
function elementProps() {
  return mergeProps(
    {
      ...clockAttributes(clock.state),
      style: { touchAction: 'none' },
      onKeydown,
      ...pointer.listeners,
    },
    faceAttrs.value,
  );
}
</script>

<template>
  <component :is="as" v-if="as" v-bind="elementProps()" :ref="setElement">
    <slot :state="state" />
    <template v-if="$slots.number">
      <template v-for="(number, index) in clock.numbers" :key="number.value">
        <slot name="number" :number="number" :index="index" />
      </template>
    </template>
    <input v-bind="inputProps()" :ref="setInput" />
  </component>
  <div
    v-else
    :data-view="state.view"
    :data-disabled="state.disabled ? '' : undefined"
    :data-readonly="state.readonly ? '' : undefined"
    :data-dragging="state.dragging ? '' : undefined"
    :data-empty="state.empty ? '' : undefined"
    :style="{ touchAction: 'none' }"
    :onKeydown="onKeydown"
    :onPointerdown="pointer.listeners.onPointerdown"
    :onPointermove="pointer.listeners.onPointermove"
    :onPointerup="pointer.listeners.onPointerup"
    :onPointercancel="pointer.listeners.onPointercancel"
    :onLostpointercapture="pointer.listeners.onLostpointercapture"
    v-bind="faceAttrs"
    :ref="setElement"
  >
    <slot :state="state" />
    <template v-if="$slots.number">
      <template v-for="(number, index) in clock.numbers" :key="number.value">
        <slot name="number" :number="number" :index="index" />
      </template>
    </template>
    <input v-bind="inputProps()" :ref="setInput" />
  </div>
</template>

<script setup lang="ts">
import { computed, onUnmounted, provide, reactive, shallowReactive, shallowRef, watch } from 'vue';
import { checkVisibility } from '../common/checkVisibility';
import MergedProps from '../common/MergedProps.vue';
import { useElement, useOwnBinding, type ElementSlotProps } from '../common/element';
import { register } from '../common/registry';
import StyleDisableScrollbar from './StyleDisableScrollbar.vue';
import { useStyleDisableScrollbar } from '../common/styles';
import { edgeDistances, thumbLength, thumbPlace } from './geometry';
import {
  readRange,
  readTrack,
  scrollAreaKey,
  stateAttributes,
  type ScrollAreaAxisPart,
  type ScrollAreaOverflowState,
  type ScrollAreaPress,
  type ScrollAreaViewportPart,
} from './root';
import type { ScrollAreaRootProps, ScrollAreaRootState } from './types';

const props = withDefaults(defineProps<ScrollAreaRootProps>(), { overflowEdgeThreshold: 0 });
defineSlots<{
  default?(scope: { state: ScrollAreaRootState }): unknown;
  element?(scope: ElementSlotProps<ScrollAreaRootState>): unknown;
}>();

const { element, setElement } = useElement<HTMLElement>();
const own = useOwnBinding();
useStyleDisableScrollbar(element);

// The last part of a list serves, so a `v-if` that replaces a part gives the new part in each order
// of mount and unmount.
const viewports = shallowReactive<ScrollAreaViewportPart[]>([]);
const scrollbars = shallowReactive<ScrollAreaAxisPart[]>([]);
const thumbs = shallowReactive<ScrollAreaAxisPart[]>([]);
const corners = shallowReactive<object[]>([]);

function serving(list: readonly ScrollAreaAxisPart[], vertical: boolean) {
  return list.findLast((part) => (part.orientation === 'vertical') === vertical)?.element ?? null;
}

const viewport = computed(() => viewports.at(-1)?.element ?? null);
const scrollbarX = computed(() => serving(scrollbars, false));
const scrollbarY = computed(() => serving(scrollbars, true));
const thumbX = computed(() => serving(thumbs, false));
const thumbY = computed(() => serving(thumbs, true));

const overflow = reactive({
  x: false,
  y: false,
  xStart: false,
  xEnd: false,
  yStart: false,
  yEnd: false,
});
const scrolling = reactive({ x: false, y: false });
const cornerSize = reactive({ width: 0, height: 0 });
const thumbLengths = reactive({ x: 0, y: 0 });
const measured = shallowRef(false);
const press = shallowRef<ScrollAreaPress | null>(null);
let touch = false;

const thresholds = computed(() => {
  const given = props.overflowEdgeThreshold;
  const read = (value: number | undefined) => Math.max(0, value ?? 0);
  return typeof given === 'number'
    ? { xStart: read(given), xEnd: read(given), yStart: read(given), yEnd: read(given) }
    : {
        xStart: read(given.xStart),
        xEnd: read(given.xEnd),
        yStart: read(given.yStart),
        yEnd: read(given.yEnd),
      };
});

// A state is a new object when a value that it reads changes, and a new object renders the parts.
// So a state reads only the values that it gives.
const scrollingAnyAxis = computed(() => scrolling.x || scrolling.y);
const overflowState = computed<ScrollAreaOverflowState>(() => ({
  hasOverflowX: overflow.x,
  hasOverflowY: overflow.y,
  overflowXStart: overflow.xStart,
  overflowXEnd: overflow.xEnd,
  overflowYStart: overflow.yStart,
  overflowYEnd: overflow.yEnd,
  cornerHidden: !overflow.x || !overflow.y,
}));
const state = computed<ScrollAreaRootState>(() => ({
  scrolling: scrollingAnyAxis.value,
  ...overflowState.value,
}));

function readAxis(target: HTMLElement, vertical: boolean) {
  const range = readRange(target, vertical);
  const scrollbar = vertical ? scrollbarY.value : scrollbarX.value;
  const thumb = vertical ? thumbY.value : thumbX.value;
  return {
    ...range,
    scroll: vertical ? target.scrollHeight : target.scrollWidth,
    client: vertical ? target.clientHeight : target.clientWidth,
    distances: edgeDistances(range.position, range.max),
    thumb,
    track: scrollbar && thumb ? readTrack(scrollbar, thumb, vertical).length : undefined,
    // The thickness of the scrollbar gives the corner its size.
    thickness: (vertical ? scrollbar?.offsetWidth : scrollbar?.offsetHeight) ?? 0,
  };
}

let measureFrame = 0;

function cancelMeasureFrame() {
  if (!measureFrame) return;
  cancelAnimationFrame(measureFrame);
  measureFrame = 0;
}

function scheduleMeasure() {
  if (measureFrame) return;
  measureFrame = requestAnimationFrame(() => {
    measureFrame = 0;
    measure();
  });
}

function measure() {
  cancelMeasureFrame();
  const target = viewport.value;
  if (!target) return;
  // With no box there are no sizes to read. Under `content-visibility: hidden`, a read makes the
  // browser lay out the hidden content, so the first measurement waits. A later one does not: the
  // observer gives no report when the viewport shows again with the same size.
  const readable = measured.value ? target.getClientRects().length > 0 : checkVisibility(target);
  if (!readable) return;
  const x = readAxis(target, false);
  const y = readAxis(target, true);

  const [xStart, xEnd] = x.distances;
  const [yStart, yEnd] = y.distances;
  for (const [edge, distance] of [
    ['x-start', xStart],
    ['x-end', xEnd],
    ['y-start', yStart],
    ['y-end', yEnd],
  ] as const) {
    target.style.setProperty(`--scroll-area-overflow-${edge}`, `${distance}px`);
  }
  for (const [axis, read] of [
    ['x', x],
    ['y', y],
  ] as const) {
    if (read.track === undefined || !read.thumb) continue;
    const length = thumbLength(read.track, read.client, read.scroll);
    const place = thumbPlace(read.position, read.max, read.track, length, read.scroll);
    // Out of the range the thumb is shorter than the length of the state.
    read.thumb.style.setProperty(
      axis === 'y' ? '--scroll-area-thumb-height' : '--scroll-area-thumb-width',
      `${place.length}px`,
    );
    read.thumb.style.translate =
      axis === 'y' ? `0 ${place.offset}px` : `${read.rtl ? -place.offset : place.offset}px 0`;
    thumbLengths[axis] = length;
  }

  const threshold = thresholds.value;
  measured.value = true;
  overflow.x = x.max > 0;
  overflow.y = y.max > 0;
  overflow.xStart = xStart > threshold.xStart;
  overflow.xEnd = xEnd > threshold.xEnd;
  overflow.yStart = yStart > threshold.yStart;
  overflow.yEnd = yEnd > threshold.yEnd;
  const cornered = corners.length > 0 && overflow.x && overflow.y;
  cornerSize.width = cornered ? y.thickness : 0;
  cornerSize.height = cornered ? x.thickness : 0;
  viewports.at(-1)?.measured();
}

// A part that mounts or leaves, a new overflow and a new corner size change the tracks. The
// measurement runs before the next paint.
watch(
  viewport,
  (target) => {
    if (target) measure();
  },
  { flush: 'post' },
);
watch(thresholds, measure, { flush: 'post' });
watch(
  [
    scrollbarX,
    scrollbarY,
    thumbX,
    thumbY,
    () => corners.length > 0,
    () => overflow.x,
    () => overflow.y,
    () => cornerSize.width,
    () => cornerSize.height,
  ],
  () => {
    if (
      scrollbarX.value ||
      scrollbarY.value ||
      corners.length > 0 ||
      cornerSize.width > 0 ||
      cornerSize.height > 0
    ) {
      measure();
    }
  },
  { flush: 'post' },
);

let observer: ResizeObserver | undefined;
const timers: { x?: ReturnType<typeof setTimeout>; y?: ReturnType<typeof setTimeout> } = {};

function stopScroll(axis: 'x' | 'y') {
  clearTimeout(timers[axis]);
  scrolling[axis] = false;
}

function scroll(vertical: boolean) {
  const axis = vertical ? 'y' : 'x';
  clearTimeout(timers[axis]);
  scrolling[axis] = true;
  timers[axis] = setTimeout(() => (scrolling[axis] = false), 500);
}

function endPress() {
  const ended = press.value;
  if (ended) stopScroll(ended.vertical ? 'y' : 'x');
  press.value = null;
  return ended;
}

provide(scrollAreaKey, {
  get state() {
    return state.value;
  },
  get overflowState() {
    return overflowState.value;
  },
  get scrollingX() {
    return scrolling.x;
  },
  get scrollingY() {
    return scrolling.y;
  },
  get measured() {
    return measured.value;
  },
  thumbLengths,
  get touch() {
    return touch;
  },
  get press() {
    return press.value;
  },
  get viewport() {
    return viewport.value;
  },
  scrollbar: (vertical) => (vertical ? scrollbarY.value : scrollbarX.value),
  thumb: (vertical) => (vertical ? thumbY.value : thumbX.value),
  measure,
  scheduleMeasure,
  observe(target) {
    // jsdom has no `ResizeObserver`.
    if (typeof ResizeObserver === 'undefined') return () => {};
    // A measure during observer delivery can change an ancestor attribute or corner variable.
    // That change can resize an observed element and cause a ResizeObserver loop error.
    observer ??= new ResizeObserver(scheduleMeasure);
    observer.observe(target);
    return () => observer?.unobserve(target);
  },
  scroll,
  scrollTo(vertical, position) {
    const target = viewport.value;
    if (!target) return;
    const key = vertical ? 'scrollTop' : 'scrollLeft';
    const before = target[key];
    target[key] = position;
    if (target[key] !== before) scroll(vertical);
  },
  startPress(event, vertical) {
    const target = viewport.value;
    const thumb = vertical ? thumbY.value : thumbX.value;
    if (event.button !== 0 || press.value || !target || !thumb) return null;
    press.value = {
      pointerId: event.pointerId,
      vertical,
      start: vertical ? event.clientY : event.clientX,
      startPosition: vertical ? target.scrollTop : target.scrollLeft,
    };
    thumb.setPointerCapture(event.pointerId);
    return press.value;
  },
  endPress,
  addViewport(part) {
    const remove = register(viewports, part);
    return () => {
      remove();
      // The thumb keeps the capture of a press whose viewport leaves.
      const ended = endPress();
      if (ended) {
        (ended.vertical ? thumbY.value : thumbX.value)?.releasePointerCapture(ended.pointerId);
      }
    };
  },
  addScrollbar: (part) => register(scrollbars, part),
  addThumb(part) {
    const remove = register(thumbs, part);
    return () => {
      remove();
      if (press.value?.vertical === (part.orientation === 'vertical')) endPress();
    };
  },
  addCorner: () => register(corners, {}),
});

onUnmounted(() => {
  cancelMeasureFrame();
  observer?.disconnect();
  clearTimeout(timers.x);
  clearTimeout(timers.y);
});

defineExpose({ element });

// A pointer that enters the root also moves over it.
function readPointer(event: PointerEvent) {
  touch = event.pointerType === 'touch';
}

const style = () =>
  ({
    position: 'relative',
    '--scroll-area-corner-width': `${cornerSize.width}px`,
    '--scroll-area-corner-height': `${cornerSize.height}px`,
  }) as const;

// The attributes of the template, for `as` and the `element` slot.
const ownProps = () => ({
  style: style(),
  ...stateAttributes(state.value),
  onPointermove: readPointer,
  onPointerdown: readPointer,
});
</script>

<template>
  <MergedProps v-if="$slots.element" v-slot="{ props: merged }" :ownProps="ownProps">
    <slot name="element" :props="merged" :elementRef="setElement" :state="state" />
  </MergedProps>
  <component :is="as" v-else-if="as" v-bind="own(ownProps())" :ref="setElement">
    <StyleDisableScrollbar />
    <slot :state="state" />
  </component>
  <div
    v-else
    :style="style()"
    :data-scrolling="own(state.scrolling ? '' : undefined)"
    :data-has-overflow-x="state.hasOverflowX ? '' : undefined"
    :data-has-overflow-y="state.hasOverflowY ? '' : undefined"
    :data-overflow-x-start="state.overflowXStart ? '' : undefined"
    :data-overflow-x-end="state.overflowXEnd ? '' : undefined"
    :data-overflow-y-start="state.overflowYStart ? '' : undefined"
    :data-overflow-y-end="state.overflowYEnd ? '' : undefined"
    :onPointermove="readPointer"
    :onPointerdown="readPointer"
    :ref="setElement"
  >
    <StyleDisableScrollbar />
    <slot :state="state" />
  </div>
</template>

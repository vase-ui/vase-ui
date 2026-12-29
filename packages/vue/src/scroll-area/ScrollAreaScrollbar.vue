<script setup lang="ts">
import { computed, mergeProps, nextTick, provide, useAttrs } from 'vue';
import { useElement, type ElementSlotProps } from '../common/element';
import { trackPressPosition, wheelPosition } from './geometry';
import {
  useScrollAreaPart,
  injectScrollArea,
  readRange,
  readTrack,
  scrollbarKey,
  stateAttributes,
} from './root';
import type { ScrollAreaScrollbarProps, ScrollAreaScrollbarState } from './types';

defineOptions({ inheritAttrs: false });

const props = withDefaults(defineProps<ScrollAreaScrollbarProps>(), {
  orientation: 'vertical',
  keepMounted: false,
});
defineSlots<{
  default?(scope: { state: ScrollAreaScrollbarState }): unknown;
  element?(scope: ElementSlotProps<ScrollAreaScrollbarState>): unknown;
}>();

const root = injectScrollArea('Scrollbar');
const attrs = useAttrs();
const { element, setElement } = useElement<HTMLElement>();
const vertical = computed(() => props.orientation === 'vertical');

useScrollAreaPart(() =>
  root.addScrollbar({
    get orientation() {
      return props.orientation;
    },
    get element() {
      return element.value;
    },
  }),
);
provide(scrollbarKey, {
  get orientation() {
    return props.orientation;
  },
});

const state = computed<ScrollAreaScrollbarState>(() => ({
  ...root.overflowState,
  scrolling: vertical.value ? root.scrollingY : root.scrollingX,
  orientation: props.orientation,
}));
const rendered = computed(
  () => props.keepMounted || (vertical.value ? state.value.hasOverflowY : state.value.hasOverflowX),
);

// The thumb gets the `pointerdown` first. A press on the thumb is then in progress, and
// `startPress` starts no other.
async function onPointerDown(event: PointerEvent) {
  const viewport = root.viewport;
  const thumb = root.thumb(vertical.value);
  const track = element.value;
  if (!viewport || !thumb || !track) return;
  const { rtl, max } = readRange(viewport, vertical.value);
  const { start, length } = readTrack(track, thumb, vertical.value);
  const rect = track.getBoundingClientRect();
  const point = vertical.value
    ? event.clientY - rect.top - start
    : rtl
      ? rect.right - event.clientX - start
      : event.clientX - rect.left - start;
  const thumbLength = vertical.value ? thumb.offsetHeight : thumb.offsetWidth;
  const distance = trackPressPosition(point, length, thumbLength, max);
  if (distance === undefined) return;
  const press = root.startPress(event, vertical.value);
  if (!press) return;
  // The jump comes after the render that turns scroll snap off.
  await nextTick();
  root.scrollTo(vertical.value, rtl ? -distance : distance);
  press.startPosition = vertical.value ? viewport.scrollTop : viewport.scrollLeft;
}

function onWheel(event: WheelEvent) {
  const viewport = root.viewport;
  // Ctrl with the wheel is the zoom of the browser.
  if (!viewport || event.ctrlKey) return;
  const { rtl, position, max } = readRange(viewport, vertical.value);
  const delta = vertical.value ? event.deltaY : event.deltaX;
  const next = wheelPosition(position, rtl ? -delta : delta, max);
  if (next === undefined) return;
  event.preventDefault();
  root.scrollTo(vertical.value, rtl ? -next : next);
}

// A native scrollbar keeps the focus where it is for each button, and a drag selects no text.
const onMousedown = (event: MouseEvent) => event.preventDefault();

const style = () =>
  ({
    position: 'absolute',
    touchAction: 'none',
    ...(vertical.value
      ? {
          top: 0,
          bottom: 'var(--scroll-area-corner-height)',
          insetInlineEnd: 0,
          '--scroll-area-thumb-height': `${root.thumbLengths.y}px`,
        }
      : {
          bottom: 0,
          insetInlineStart: 0,
          insetInlineEnd: 'var(--scroll-area-corner-width)',
          '--scroll-area-thumb-width': `${root.thumbLengths.x}px`,
        }),
  }) as const;

// The attributes of the template with those of the developer, for `as` and the `element` slot.
const elementProps = () =>
  mergeProps(
    {
      'aria-hidden': 'true',
      'data-orientation': props.orientation,
      ...stateAttributes(state.value),
      style: style(),
      onPointerdown: onPointerDown,
      onMousedown,
      onWheel,
    },
    attrs,
  );

defineExpose({ element });
</script>

<template>
  <slot
    v-if="rendered && $slots.element"
    name="element"
    :props="elementProps()"
    :elementRef="setElement"
    :state="state"
  />
  <component :is="as" v-else-if="rendered && as" v-bind="elementProps()" :ref="setElement">
    <slot :state="state" />
  </component>
  <div
    v-else-if="rendered"
    aria-hidden="true"
    :data-orientation="orientation"
    :data-scrolling="state.scrolling ? '' : undefined"
    :data-has-overflow-x="state.hasOverflowX ? '' : undefined"
    :data-has-overflow-y="state.hasOverflowY ? '' : undefined"
    :data-overflow-x-start="state.overflowXStart ? '' : undefined"
    :data-overflow-x-end="state.overflowXEnd ? '' : undefined"
    :data-overflow-y-start="state.overflowYStart ? '' : undefined"
    :data-overflow-y-end="state.overflowYEnd ? '' : undefined"
    :style="style()"
    :onPointerdown="onPointerDown"
    :onMousedown="onMousedown"
    :onWheel="onWheel"
    v-bind="attrs"
    :ref="setElement"
  >
    <slot :state="state" />
  </div>
</template>

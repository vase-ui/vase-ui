<script setup lang="ts">
import { computed } from 'vue';
import MergedProps from '../common/MergedProps.vue';
import { useElement, useOwnBinding, type ElementSlotProps } from '../common/element';
import { dragPosition } from './geometry';
import { useScrollAreaPart, injectScrollArea, injectScrollbar, readRange, readTrack } from './root';
import type { ScrollAreaThumbProps, ScrollAreaThumbState } from './types';

defineProps<ScrollAreaThumbProps>();
defineSlots<{
  default?(scope: { state: ScrollAreaThumbState }): unknown;
  element?(scope: ElementSlotProps<ScrollAreaThumbState>): unknown;
}>();

const scrollbar = injectScrollbar();
const root = injectScrollArea('Thumb');
const { element, setElement } = useElement<HTMLElement>();
const own = useOwnBinding();
const vertical = computed(() => scrollbar.orientation === 'vertical');

useScrollAreaPart(() =>
  root.addThumb({
    get orientation() {
      return scrollbar.orientation;
    },
    get element() {
      return element.value;
    },
  }),
);

const state = computed<ScrollAreaThumbState>(() => ({
  scrolling: vertical.value ? root.scrollingY : root.scrollingX,
  orientation: scrollbar.orientation,
}));

function onPointerDown(event: PointerEvent) {
  root.startPress(event, vertical.value);
}

function onPointerMove(event: PointerEvent) {
  const press = root.press;
  if (event.pointerId !== press?.pointerId) return;
  const viewport = root.viewport;
  const track = root.scrollbar(press.vertical);
  const thumb = root.thumb(press.vertical);
  if (!viewport || !track || !thumb) return;
  const { max } = readRange(viewport, press.vertical);
  const distance = (press.vertical ? event.clientY : event.clientX) - press.start;
  const length = press.vertical ? thumb.offsetHeight : thumb.offsetWidth;
  const free = readTrack(track, thumb, press.vertical).length;
  root.scrollTo(press.vertical, dragPosition(press.startPosition, distance, free, length, max));
}

// The browser releases the capture after `pointerup` and `pointercancel`, and then sends
// `lostpointercapture`, also to a thumb with `display: none`.
function onLostPointerCapture(event: PointerEvent) {
  if (event.pointerId === root.press?.pointerId) root.endPress();
}

// The root writes `translate`, so `transform` stays free for the developer.
const style = () =>
  ({
    [vertical.value ? 'height' : 'width']: vertical.value
      ? 'var(--scroll-area-thumb-height)'
      : 'var(--scroll-area-thumb-width)',
    visibility: root.measured ? undefined : 'hidden',
  }) as const;

// The attributes of the template, for `as` and the `element` slot.
const ownProps = () => ({
  'data-orientation': scrollbar.orientation,
  'data-scrolling': state.value.scrolling ? '' : undefined,
  style: style(),
  onPointerdown: onPointerDown,
  onPointermove: onPointerMove,
  onLostpointercapture: onLostPointerCapture,
});

defineExpose({ element });
</script>

<template>
  <MergedProps v-if="$slots.element" v-slot="{ props: merged }" :ownProps="ownProps">
    <slot name="element" :props="merged" :elementRef="setElement" :state="state" />
  </MergedProps>
  <component :is="as" v-else-if="as" v-bind="own(ownProps())" :ref="setElement">
    <slot :state="state" />
  </component>
  <div
    v-else
    :data-orientation="own(scrollbar.orientation)"
    :data-scrolling="state.scrolling ? '' : undefined"
    :style="style()"
    :onPointerdown="onPointerDown"
    :onPointermove="onPointerMove"
    :onLostpointercapture="onLostPointerCapture"
    :ref="setElement"
  >
    <slot :state="state" />
  </div>
</template>

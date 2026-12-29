<script setup lang="ts">
import { watch } from 'vue';
import MergedProps from '../common/MergedProps.vue';
import { useElement, useOwnBinding, type ElementSlotProps } from '../common/element';
import { styleDisableScrollbar } from '../common/styles';
import { injectScrollArea, injectViewport, stateAttributes } from './root';
import type { ScrollAreaContentProps, ScrollAreaContentState } from './types';

defineProps<ScrollAreaContentProps>();
defineSlots<{
  default?(scope: { state: ScrollAreaContentState }): unknown;
  element?(scope: ElementSlotProps<ScrollAreaContentState>): unknown;
}>();

const viewport = injectViewport();
const root = injectScrollArea('Content');
const { element, setElement } = useElement<HTMLElement>();
const own = useOwnBinding();

// The content can change its size with no change of the size of the viewport.
watch(
  element,
  (target, _, onCleanup) => {
    if (!target) return;
    onCleanup(viewport.addContent());
    onCleanup(root.observe(target));
  },
  { flush: 'post' },
);

const style = { minWidth: 'fit-content' } as const;

// The attributes of the template, for `as` and the `element` slot.
const ownProps = () => ({
  class: styleDisableScrollbar.contentClassName,
  style,
  ...stateAttributes(root.state),
});

defineExpose({ element });
</script>

<template>
  <MergedProps v-if="$slots.element" v-slot="{ props: merged }" :ownProps="ownProps">
    <slot name="element" :props="merged" :elementRef="setElement" :state="root.state" />
  </MergedProps>
  <component :is="as" v-else-if="as" v-bind="own(ownProps())" :ref="setElement">
    <slot :state="root.state" />
  </component>
  <div
    v-else
    :class="styleDisableScrollbar.contentClassName"
    :style="style"
    :data-scrolling="own(root.state.scrolling ? '' : undefined)"
    :data-has-overflow-x="root.state.hasOverflowX ? '' : undefined"
    :data-has-overflow-y="root.state.hasOverflowY ? '' : undefined"
    :data-overflow-x-start="root.state.overflowXStart ? '' : undefined"
    :data-overflow-x-end="root.state.overflowXEnd ? '' : undefined"
    :data-overflow-y-start="root.state.overflowYStart ? '' : undefined"
    :data-overflow-y-end="root.state.overflowYEnd ? '' : undefined"
    :ref="setElement"
  >
    <slot :state="root.state" />
  </div>
</template>

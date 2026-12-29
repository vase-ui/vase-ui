<script setup lang="ts">
import { computed, watch } from 'vue';
import MergedProps from '../common/MergedProps.vue';
import { useElement, useOwnBinding, type ElementSlotProps } from '../common/element';
import { observeResize } from '../common/observeResize';
import { injectToastRoot } from './root';
import type { ToastContentProps, ToastContentState } from './types';

defineProps<ToastContentProps>();
defineSlots<{
  default?(scope: { state: ToastContentState }): unknown;
  element?(scope: ElementSlotProps<ToastContentState>): unknown;
}>();

const root = injectToastRoot('Content');
const { element, setElement } = useElement<HTMLElement>();
const own = useOwnBinding();

// A content with a fixed height gets no resize when its text grows, so a mutation also measures
// the root (test/measurements/toast.test.ts).
watch(
  element,
  (content, _, onCleanup) => {
    if (!content) return;
    const measure = () => root.measure();
    measure();
    onCleanup(observeResize([content], measure));
    const mutation = new MutationObserver(measure);
    mutation.observe(content, { childList: true, characterData: true, subtree: true });
    onCleanup(() => mutation.disconnect());
  },
  { immediate: true, flush: 'post' },
);

const state = computed<ToastContentState>(() => ({
  expanded: root.expanded,
  behind: root.behind,
}));

// The attributes of the template, for `as` and the `element` slot.
function ownProps() {
  return {
    'data-expanded': state.value.expanded ? '' : undefined,
    'data-behind': state.value.behind ? '' : undefined,
  };
}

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
    :data-expanded="own(state.expanded ? '' : undefined)"
    :data-behind="state.behind ? '' : undefined"
    :ref="setElement"
  >
    <slot :state="state" />
  </div>
</template>

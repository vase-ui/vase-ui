<script setup lang="ts">
import { computed, mergeProps, shallowRef, useAttrs, watch } from 'vue';
import { useElement, type ElementSlotProps } from '../common/element';
import { useIsHydrated } from '../common/hydration';
import { usePopupElement } from '../popup/root';
import { visuallyHidden } from '../common/visuallyHidden';
import { injectNavigationMenuRoot, injectPositionerIfAny } from './root';
import type { NavigationMenuViewportProps, NavigationMenuViewportState } from './types';

defineOptions({ inheritAttrs: false });

defineProps<NavigationMenuViewportProps>();
defineSlots<{
  default?(scope: { state: NavigationMenuViewportState }): unknown;
  element?(scope: ElementSlotProps<NavigationMenuViewportState>): unknown;
}>();

const root = injectNavigationMenuRoot('Viewport');
// With no positioner, the viewport is in place, as in a nested menu.
const inline = !injectPositionerIfAny();
const attrs = useAttrs();
const { element, setElement } = useElement<HTMLElement>();
const state: NavigationMenuViewportState = {};

// In place, the contents go in a `<div>` between two sentinels, because a `<Teleport>` puts them at
// the end of its target. The `<div>` is the popup of the root, for the hover and the focus.
const contents = shallowRef<HTMLElement | null>(null);
const before = shallowRef<HTMLElement | null>(null);
const after = shallowRef<HTMLElement | null>(null);
const mounted = useIsHydrated();
// A closed nested menu adds no tab stop to the content around it.
const sentinels = computed(() => inline && mounted.value && root.popup.open);

const target = computed(() => (inline ? (contents.value ?? element.value) : element.value));
watch(
  target,
  (current, _, onCleanup) => {
    if (current) onCleanup(root.setTarget(current));
  },
  { flush: 'post' },
);
if (inline) {
  usePopupElement(root.popup, target);
  watch(
    [before, after],
    (pair, _, onCleanup) => {
      if (pair[0] || pair[1]) onCleanup(root.setSentinels(pair));
    },
    { flush: 'post' },
  );
}

const setContents = (target: unknown) => (contents.value = target as HTMLElement | null);
const setBefore = (target: unknown) => (before.value = target as HTMLElement | null);
const setAfter = (target: unknown) => (after.value = target as HTMLElement | null);

function elementProps() {
  return mergeProps({}, attrs);
}

defineExpose({ element });
</script>

<template>
  <slot
    v-if="$slots.element"
    name="element"
    :props="elementProps()"
    :elementRef="setElement"
    :state="state"
  />
  <component :is="as" v-else-if="as" v-bind="elementProps()" :ref="setElement">
    <template v-if="inline">
      <span
        v-if="sentinels"
        :ref="setBefore"
        tabindex="0"
        aria-hidden="true"
        :style="visuallyHidden"
        @focus="root.onSentinelFocus('before', $event)"
      />
      <div :ref="setContents"><slot :state="state" /></div>
      <span
        v-if="sentinels"
        :ref="setAfter"
        tabindex="0"
        aria-hidden="true"
        :style="visuallyHidden"
        @focus="root.onSentinelFocus('after', $event)"
      />
    </template>
    <slot v-else :state="state" />
  </component>
  <div v-else v-bind="elementProps()" :ref="setElement">
    <template v-if="inline">
      <span
        v-if="sentinels"
        :ref="setBefore"
        tabindex="0"
        aria-hidden="true"
        :style="visuallyHidden"
        @focus="root.onSentinelFocus('before', $event)"
      />
      <div :ref="setContents"><slot :state="state" /></div>
      <span
        v-if="sentinels"
        :ref="setAfter"
        tabindex="0"
        aria-hidden="true"
        :style="visuallyHidden"
        @focus="root.onSentinelFocus('after', $event)"
      />
    </template>
    <slot v-else :state="state" />
  </div>
</template>

<script setup lang="ts">
import { computed, shallowRef, watchEffect } from 'vue';
import MergedProps from '../common/MergedProps.vue';
import { useElement, type ElementSlotProps } from '../common/element';
import { injectAvatarRoot } from './root';
import type { AvatarFallbackProps, AvatarFallbackState } from './types';

const props = withDefaults(defineProps<AvatarFallbackProps>(), { delay: 0 });
defineSlots<{
  default?(scope: { state: AvatarFallbackState }): unknown;
  element?(scope: ElementSlotProps<AvatarFallbackState>): unknown;
}>();

const root = injectAvatarRoot('Fallback');
const { element, setElement } = useElement<HTMLSpanElement>();
const waited = shallowRef(false);
const shown = computed(() => waited.value && root.state.imageLoadingStatus !== 'loaded');

// A server stops the effect after its first run, and the cleanup clears the timer.
watchEffect((onCleanup) => {
  if (props.delay === 0) {
    waited.value = true;
    return;
  }
  const timer = setTimeout(() => (waited.value = true), props.delay);
  onCleanup(() => clearTimeout(timer));
});

defineExpose({ element });
</script>

<template>
  <MergedProps v-if="shown && $slots.element" v-slot="{ props: merged }" :ownProps="() => ({})">
    <slot name="element" :props="merged" :elementRef="setElement" :state="root.state" />
  </MergedProps>
  <component :is="as" v-else-if="shown && as" :ref="setElement">
    <slot :state="root.state" />
  </component>
  <span v-else-if="shown" :ref="setElement">
    <slot :state="root.state" />
  </span>
</template>

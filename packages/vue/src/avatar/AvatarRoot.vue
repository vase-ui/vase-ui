<script setup lang="ts">
import { computed, provide, shallowRef, useAttrs } from 'vue';
import { useElement, type ElementSlotProps } from '../common/element';
import { avatarKey } from './root';
import type { AvatarRootProps, AvatarRootState, ImageLoadingStatus } from './types';

defineOptions({ inheritAttrs: false });

defineProps<AvatarRootProps>();
defineSlots<{
  default?(scope: { state: AvatarRootState }): unknown;
  element?(scope: ElementSlotProps<AvatarRootState>): unknown;
}>();

const attrs = useAttrs();
const { element, setElement } = useElement<HTMLSpanElement>();
let owner: symbol | undefined;
const status = shallowRef<ImageLoadingStatus>('idle');
const state = computed<AvatarRootState>(() => ({ imageLoadingStatus: status.value }));

provide(avatarKey, {
  get state() {
    return state.value;
  },
  setStatus(image, value) {
    if (value === 'idle' && owner !== image) return;
    owner = image;
    status.value = value;
  },
});

defineExpose({ element });

function elementProps() {
  return { ...attrs };
}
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
    <slot :state="state" />
  </component>
  <span v-else v-bind="elementProps()" :ref="setElement">
    <slot :state="state" />
  </span>
</template>

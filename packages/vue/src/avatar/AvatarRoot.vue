<script setup lang="ts">
import { computed, provide, shallowRef } from 'vue';
import MergedProps from '../common/MergedProps.vue';
import { useElement, type ElementSlotProps } from '../common/element';
import { avatarKey } from './root';
import type { AvatarRootProps, AvatarRootState, ImageLoadingStatus } from './types';

defineProps<AvatarRootProps>();
defineSlots<{
  default?(scope: { state: AvatarRootState }): unknown;
  element?(scope: ElementSlotProps<AvatarRootState>): unknown;
}>();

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
</script>

<template>
  <MergedProps v-if="$slots.element" v-slot="{ props: merged }" :ownProps="() => ({})">
    <slot name="element" :props="merged" :elementRef="setElement" :state="state" />
  </MergedProps>
  <component :is="as" v-else-if="as" :ref="setElement">
    <slot :state="state" />
  </component>
  <span v-else :ref="setElement">
    <slot :state="state" />
  </span>
</template>

<script setup lang="ts">
import MergedProps from '../common/MergedProps.vue';
import { useElement, type ElementSlotProps } from '../common/element';
import { injectDrawer } from './root';
import type { DrawerContentProps, DrawerContentState } from './types';

defineProps<DrawerContentProps>();
defineSlots<{
  default?(scope: { state: DrawerContentState }): unknown;
  element?(scope: ElementSlotProps<DrawerContentState>): unknown;
}>();

const drawer = injectDrawer('Content');
const { element, setElement } = useElement<HTMLElement>();
const state: DrawerContentState = {};

// A mouse selects text in the content, so a press there starts no swipe.
const onPointerdown = drawer.markContentPress;
const ownProps = () => ({ onPointerdown });

defineExpose({ element });
</script>

<template>
  <MergedProps v-if="$slots.element" v-slot="{ props: merged }" :ownProps="ownProps">
    <slot name="element" :props="merged" :elementRef="setElement" :state="state" />
  </MergedProps>
  <component :is="as" v-else-if="as" :onPointerdown="onPointerdown" :ref="setElement">
    <slot :state="state" />
  </component>
  <div v-else :onPointerdown="onPointerdown" :ref="setElement">
    <slot :state="state" />
  </div>
</template>

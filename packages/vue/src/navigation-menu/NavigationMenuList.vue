<script setup lang="ts">
import { computed } from 'vue';
import MergedProps from '../common/MergedProps.vue';
import { useElement, type ElementSlotProps } from '../common/element';
import { useKeyGroup } from './keys';
import { injectNavigationMenuRoot } from './root';
import type { NavigationMenuListProps, NavigationMenuListState } from './types';

defineProps<NavigationMenuListProps>();
defineSlots<{
  default?(scope: { state: NavigationMenuListState }): unknown;
  element?(scope: ElementSlotProps<NavigationMenuListState>): unknown;
}>();

const root = injectNavigationMenuRoot('List');
const { element, setElement } = useElement<HTMLElement>();
// The triggers and the links of a nested list are items of the content above it.
const onKeydown = root.nested ? undefined : useKeyGroup({ orientation: () => root.orientation });

const state = computed<NavigationMenuListState>(() => ({ open: root.popup.open }));

const ownProps = () => ({ onKeydown });

defineExpose({ element });
</script>

<template>
  <MergedProps v-if="$slots.element" v-slot="{ props: merged }" :ownProps="ownProps">
    <slot name="element" :props="merged" :elementRef="setElement" :state="state" />
  </MergedProps>
  <component :is="as" v-else-if="as" :onKeydown="onKeydown" :ref="setElement">
    <slot :state="state" />
  </component>
  <ul v-else :onKeydown="onKeydown" :ref="setElement">
    <slot :state="state" />
  </ul>
</template>

<script setup lang="ts">
import MergedProps from '../common/MergedProps.vue';
import { useElement, type ElementSlotProps } from '../common/element';
import { useKeyGroupItem } from './keys';
import { injectNavigationMenuRoot } from './root';
import type { NavigationMenuLinkProps, NavigationMenuLinkState } from './types';

const props = withDefaults(defineProps<NavigationMenuLinkProps>(), { closeOnClick: false });
defineSlots<{
  default?(scope: { state: NavigationMenuLinkState }): unknown;
  element?(scope: ElementSlotProps<NavigationMenuLinkState>): unknown;
}>();

const root = injectNavigationMenuRoot('Link');
const { element, setElement } = useElement<HTMLElement>();
const state: NavigationMenuLinkState = {};
useKeyGroupItem(element);

function onClick(event: MouseEvent) {
  if (props.closeOnClick) root.close('link-press', event);
}

const ownProps = () => ({ onClick });

defineExpose({ element });
</script>

<template>
  <MergedProps v-if="$slots.element" v-slot="{ props: merged }" :ownProps="ownProps">
    <slot name="element" :props="merged" :elementRef="setElement" :state="state" />
  </MergedProps>
  <component :is="as" v-else-if="as" :onClick="onClick" :ref="setElement">
    <slot :state="state" />
  </component>
  <a v-else :onClick="onClick" :ref="setElement">
    <slot :state="state" />
  </a>
</template>

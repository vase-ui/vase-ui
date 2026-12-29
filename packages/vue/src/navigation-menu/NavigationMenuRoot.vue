<script setup lang="ts" generic="Value = unknown">
import { computed, watch } from 'vue';
import MergedProps from '../common/MergedProps.vue';
import { useElement, type ElementSlotProps } from '../common/element';
import { useNavigationMenuRoot } from './root';
import type {
  NavigationMenuRootEmits,
  NavigationMenuRootProps,
  NavigationMenuRootState,
} from './types';

const props = withDefaults(defineProps<NavigationMenuRootProps<Value>>(), {
  modelValue: undefined,
  defaultValue: null,
  delay: 50,
  closeDelay: 50,
  orientation: 'horizontal',
});
const emit = defineEmits<NavigationMenuRootEmits<Value>>();
defineSlots<{
  default?(scope: { state: NavigationMenuRootState }): unknown;
  element?(scope: ElementSlotProps<NavigationMenuRootState>): unknown;
}>();

const { element, setElement } = useElement<HTMLElement>();
const { root, close } = useNavigationMenuRoot(
  props,
  emit as Parameters<typeof useNavigationMenuRoot>[1],
);
watch(element, (value) => root.setElement(value), { immediate: true, flush: 'sync' });

const state = computed<NavigationMenuRootState>(() => ({
  open: root.popup.open,
  nested: root.nested,
}));

// The part has no attribute of its own.
const ownProps = () => ({});

defineExpose({
  element,
  /** Closes the open item. */
  close,
});
</script>

<template>
  <MergedProps v-if="$slots.element" v-slot="{ props: merged }" :ownProps="ownProps">
    <slot name="element" :props="merged" :elementRef="setElement" :state="state" />
  </MergedProps>
  <component :is="as" v-else-if="as" :ref="setElement">
    <slot :state="state" />
  </component>
  <div v-else-if="root.nested" :ref="setElement">
    <slot :state="state" />
  </div>
  <nav v-else :ref="setElement">
    <slot :state="state" />
  </nav>
</template>

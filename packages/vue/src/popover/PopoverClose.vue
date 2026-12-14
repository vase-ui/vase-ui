<script setup lang="ts">
import { computed, onScopeDispose, useAttrs } from 'vue';
import { useButton } from '../common/button';
import { useAsTag, useElement, type ElementSlotProps } from '../common/element';
import { injectPopoverRoot } from './root';
import type { PopoverCloseProps, PopoverCloseState } from './types';

defineOptions({ inheritAttrs: false });

const props = withDefaults(defineProps<PopoverCloseProps>(), { disabled: false });
defineSlots<{
  default?(scope: { state: PopoverCloseState }): unknown;
  element?(scope: ElementSlotProps<PopoverCloseState>): unknown;
}>();

const context = injectPopoverRoot('Close');
const attrs = useAttrs();
const { element, setElement } = useElement<HTMLElement>();
const button = useButton({
  element,
  disabled: () => props.disabled,
  type: 'button',
  tag: useAsTag(() => props.as, 'button'),
});
const state = computed<PopoverCloseState>(() => ({ disabled: button.disabled.value }));

const unregister = context.addClose();
onScopeDispose(unregister);

function elementProps() {
  return button.mergeAttributes(
    {
      onClick: (event: MouseEvent) => context.root.request(false, 'close-press', event),
    },
    attrs,
  );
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
    <slot :state="state" />
  </component>
  <button v-else v-bind="elementProps()" :ref="setElement">
    <slot :state="state" />
  </button>
</template>

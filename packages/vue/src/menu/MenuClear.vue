<script setup lang="ts">
import { computed } from 'vue';
import { useButton } from '../common/button';
import MergedProps from '../common/MergedProps.vue';
import { useAsTag, useElement, useOwnBinding, type ElementSlotProps } from '../common/element';
import { injectFilter } from './filter';
import { injectMenu } from './root';
import type { MenuClearProps, MenuClearState } from './types';

const props = withDefaults(defineProps<MenuClearProps>(), { disabled: false });
defineSlots<{
  default?(scope: { state: MenuClearState }): unknown;
  element?(scope: ElementSlotProps<MenuClearState>): unknown;
}>();

const menu = injectMenu('Clear');
const filter = injectFilter(menu, 'Clear');
const { element, setElement } = useElement<HTMLElement>();
const own = useOwnBinding();
const button = useButton({
  element,
  disabled: () => props.disabled || menu.disabled,
  type: 'button',
  tag: useAsTag(() => props.as, 'button'),
});
const shown = computed(() => filter.query !== '');
const state = computed<MenuClearState>(() => ({ disabled: button.disabled.value }));

function onClick(event: MouseEvent) {
  if (button.stopWhileDisabled(event)) return;
  filter.setQuery('', 'clear-press', event);
  filter.input.value?.focus();
}

// Vapor writes a literal in a template only once. A value of an object comes back when the developer
// removes theirs.
const hidden = { tabindex: -1, 'aria-hidden': 'true' } as const;

// The attributes of the template, for `as` and the `element` slot.
function ownProps() {
  return button.mergeAttributes({ ...hidden, onClick });
}

defineExpose({ element });
</script>

<template>
  <MergedProps v-if="shown && $slots.element" v-slot="{ props: merged }" :ownProps="ownProps">
    <slot name="element" :props="merged" :elementRef="setElement" :state="state" />
  </MergedProps>
  <component :is="as" v-else-if="shown && as" v-bind="own(ownProps())" :ref="setElement">
    <slot :state="state" />
  </component>
  <button
    v-else-if="shown"
    :disabled="state.disabled"
    :type="own('button')"
    :tabindex="hidden.tabindex"
    :aria-hidden="hidden['aria-hidden']"
    :onClick="onClick"
    :onMousedown="button.stopWhileDisabled"
    :onMouseup="button.stopWhileDisabled"
    :ref="setElement"
  >
    <slot :state="state" />
  </button>
</template>

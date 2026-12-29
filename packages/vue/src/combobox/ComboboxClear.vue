<script setup lang="ts">
import { computed, onScopeDispose } from 'vue';
import { useButton } from '../common/button';
import MergedProps from '../common/MergedProps.vue';
import { useAsTag, useElement, useOwnBinding, type ElementSlotProps } from '../common/element';
import { createComboboxDetails, injectComboboxRoot } from './root';
import type { ComboboxClearProps, ComboboxClearState } from './types';

const props = withDefaults(defineProps<ComboboxClearProps>(), {
  disabled: false,
  keepMounted: false,
});
defineSlots<{
  default?(scope: { state: ComboboxClearState }): unknown;
  element?(scope: ElementSlotProps<ComboboxClearState>): unknown;
}>();

const context = injectComboboxRoot('Clear');
const { element, setElement } = useElement<HTMLElement>();
const own = useOwnBinding();
onScopeDispose(context.addInside(() => element.value));
const button = useButton({
  element,
  disabled: () => context.disabled || props.disabled,
  type: 'button',
  tag: useAsTag(() => props.as, 'button'),
});

/** There is a value or a text to clear. */
const visible = computed(() => (context.mode === 'none' ? context.text !== '' : context.hasValue));
const shown = computed(() => props.keepMounted || visible.value);

const state = computed<ComboboxClearState>(() => ({
  open: context.root.open,
  disabled: button.disabled.value,
  visible: visible.value,
}));

// The input keeps the focus (test/measurements/combobox.test.ts, "a press in a popup while a text
// input has the focus").
function onMousedown(event: MouseEvent) {
  if (!button.stopWhileDisabled(event)) event.preventDefault();
}

function onClick(event: MouseEvent) {
  if (button.stopWhileDisabled(event) || context.readonly) return;
  const details = createComboboxDetails('clear-press', event);
  context.setText('', details);
  // A press can come while there is no value: in the leave of the button, or with `keepMounted`.
  if (context.mode !== 'none' && context.hasValue) {
    context.setValue(
      context.mode === 'multiple' ? [] : null,
      createComboboxDetails('clear-press', event),
    );
  }
  context.list.highlight(null, 'none', event);
  context.input?.focus();
}

// The attributes of the template, for `as` and the `element` slot.
function ownProps() {
  return button.mergeAttributes({
    tabindex: -1,
    'data-popup-open': context.root.open ? '' : undefined,
    hidden: visible.value ? undefined : true,
    onMousedown,
    onClick,
  });
}

defineExpose({ element });
</script>

<template>
  <MergedProps v-if="shown && $slots.element" v-slot="{ props: merged }" :ownProps="ownProps">
    <slot name="element" :props="merged" :elementRef="setElement" :state="state" />
  </MergedProps>
  <component :is="as" v-else-if="shown && as" v-bind="own(ownProps())" :ref="setElement">
    <slot :state="state">x</slot>
  </component>
  <button
    v-else-if="shown"
    :disabled="state.disabled"
    :type="own('button')"
    :tabindex="own(-1)"
    :data-popup-open="context.root.open ? '' : undefined"
    :hidden="visible ? undefined : true"
    :onClick="onClick"
    :onMousedown="onMousedown"
    :onMouseup="button.stopWhileDisabled"
    :ref="setElement"
  >
    <slot :state="state">x</slot>
  </button>
</template>

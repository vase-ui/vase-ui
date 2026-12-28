<script setup lang="ts">
import { computed, inject, useId, watch, watchPostEffect } from 'vue';
import MergedProps from '../common/MergedProps.vue';
import { useButton } from '../common/button';
import { createChangeEventDetails } from '../common/changeEventDetails';
import { useAsTag, useElement, useOwnBinding, type ElementSlotProps } from '../common/element';
import { error } from '../common/error';
import { useModel } from '../common/model';
import { toggleGroupKey } from '../toggle-group/toggle';
import { toolbarKey, useToolbarItem } from '../toolbar/item';
import type { ToggleEmits, ToggleProps, ToggleState } from './types';

const props = withDefaults(defineProps<ToggleProps>(), {
  modelValue: undefined,
  defaultPressed: false,
  disabled: false,
  focusableWhenDisabled: false,
});
const emit = defineEmits<ToggleEmits>();
defineSlots<{
  default?(scope: { state: ToggleState }): unknown;
  element?(scope: ElementSlotProps<ToggleState>): unknown;
}>();

const group = inject(toggleGroupKey, null);
const toolbar = inject(toolbarKey, null);
const generatedValue = useId();
const { element, setElement } = useElement<HTMLElement>();
const own = useOwnBinding();
const {
  disabled: isDisabled,
  focusable,
  stopWhileDisabled,
  mergeAttributes,
} = useButton({
  element,
  disabled: () => props.disabled || !!group?.disabled,
  focusableWhenDisabled: () => props.focusableWhenDisabled,
  type: 'button',
  tag: useAsTag(() => props.as, 'button'),
});

const { value: ownPressed, setOwn } = useModel(
  () => props.modelValue,
  props.modelValue ?? props.defaultPressed,
);
// A toggle with no value still takes its own place in the value of its group.
const itemValue = computed(() => props.value || generatedValue);
const pressed = computed(() => (group ? group.value.includes(itemValue.value) : ownPressed.value));
const state = computed<ToggleState>(() => ({ pressed: pressed.value, disabled: isDisabled.value }));

// A toggle of a group in a toolbar is an item of the toolbar. A toggle with no group is an item
// only through `Toolbar.Button`.
const toolbarTabindex =
  group && toolbar
    ? useToolbarItem(toolbar, element, {
        disabled: () => isDisabled.value,
        focusable,
      })
    : undefined;

if (group) {
  watch(
    element,
    (el, _, onCleanup) => {
      if (!el) return;
      onCleanup(
        group.addToggle({
          get value() {
            return itemValue.value;
          },
          element: el,
          get disabled() {
            return isDisabled.value;
          },
          get focusable() {
            return focusable();
          },
        }),
      );
    },
    { flush: 'post' },
  );
  if (process.env.NODE_ENV !== 'production') {
    watchPostEffect(() => {
      if (props.value === undefined && group.hasValue) {
        error(
          'A `<Toggle>` component rendered in a `<ToggleGroup>` has no explicit `value` prop.',
          'This will cause issues between the Toggle Group and Toggle values.',
          'Give `<Toggle>` a `value` of the same type as an item in the `<ToggleGroup>` model.',
        );
      }
    });
  }
}

function tabindex() {
  if (toolbarTabindex?.value !== undefined) return toolbarTabindex.value;
  const tabStop = group?.tabStop;
  return tabStop && (tabStop.element === element.value ? 0 : -1);
}

// The attributes of the template, for `as` and the `element` slot.
function ownProps() {
  const base = { 'aria-pressed': pressed.value ? 'true' : 'false', onClick };
  const index = tabindex();
  return mergeAttributes(index === undefined ? base : { ...base, tabindex: index });
}

defineExpose({ element });

function onClick(event: MouseEvent) {
  if (stopWhileDisabled(event)) return;
  const next = !pressed.value;
  const details = createChangeEventDetails('none', event);
  emit('pressedChange', next, details);
  if (details.isCanceled || (group && !group.press(itemValue.value, next, details))) return;
  setOwn(next);
  emit('update:modelValue', next);
}
</script>

<template>
  <MergedProps v-if="$slots.element" v-slot="{ props: merged }" :ownProps="ownProps">
    <slot name="element" :props="merged" :elementRef="setElement" :state="state" />
  </MergedProps>
  <component :is="as" v-else-if="as" v-bind="own(ownProps())" :ref="setElement">
    <slot :state="state" />
  </component>
  <button
    v-else
    :type="own('button')"
    :tabindex="tabindex()"
    :disabled="isDisabled && !focusable()"
    :aria-disabled="isDisabled && focusable() ? 'true' : undefined"
    :aria-pressed="pressed ? 'true' : 'false'"
    :onClick="onClick"
    :onMousedown="stopWhileDisabled"
    :onMouseup="stopWhileDisabled"
    :ref="setElement"
  >
    <slot :state="state" />
  </button>
</template>

<script setup lang="ts">
import type { ElementSlotProps } from '../common/element';
import { useNavigationButton } from './navigation';
import type { CalendarPreviousButtonProps, CalendarPreviousButtonState } from './types';

defineOptions({ inheritAttrs: false });

const props = withDefaults(defineProps<CalendarPreviousButtonProps>(), { disabled: false });
defineSlots<{
  default?(scope: { state: CalendarPreviousButtonState }): unknown;
  element?(scope: ElementSlotProps<CalendarPreviousButtonState>): unknown;
}>();

const { element, setElement, state, button, label, hold, onClick, given, elementProps } =
  useNavigationButton(props, -1);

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
  <button
    v-else
    type="button"
    :aria-label="label"
    :disabled="state.disabled && !button.focusable()"
    :aria-disabled="state.disabled && button.focusable() ? 'true' : undefined"
    :data-readonly="state.readonly ? '' : undefined"
    :data-invalid="state.invalid ? '' : undefined"
    :data-empty="state.empty ? '' : undefined"
    :onPointerdown="hold.onPointerdown"
    :onPointerleave="hold.onPointerleave"
    :onPointerenter="hold.onPointerenter"
    :onClick="onClick"
    :onMousedown="button.stopWhileDisabled"
    :onMouseup="button.stopWhileDisabled"
    v-bind="given()"
    :ref="setElement"
  >
    <slot :state="state" />
  </button>
</template>

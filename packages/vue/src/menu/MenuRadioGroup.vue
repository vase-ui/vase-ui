<script setup lang="ts" generic="Value = unknown">
import { computed, mergeProps, provide, useAttrs } from 'vue';
import { createChangeEventDetails } from '../common/changeEventDetails';
import { useElement, type ElementSlotProps } from '../common/element';
import { useModel } from '../common/model';
import { withGivenLabels } from '../common/name';
import { useGroupLabel } from '../common/registry';
import { sameIdentity } from '../common/values';
import { useGroupItems } from './filter';
import { groupLabelKey } from './group';
import { radioGroupKey } from './radio';
import type { MenuRadioGroupEmits, MenuRadioGroupProps, MenuRadioGroupState } from './types';

defineOptions({ inheritAttrs: false });

const props = withDefaults(defineProps<MenuRadioGroupProps<Value>>(), {
  modelValue: undefined,
  defaultValue: undefined,
  disabled: false,
});
const emit = defineEmits<MenuRadioGroupEmits<Value>>();
defineSlots<{
  default?(scope: { state: MenuRadioGroupState }): unknown;
  element?(scope: ElementSlotProps<MenuRadioGroupState>): unknown;
}>();

const attrs = useAttrs();
const { element, setElement } = useElement<HTMLElement>();
const model = useModel(() => props.modelValue, props.defaultValue);
const labelId = useGroupLabel(groupLabelKey);
const shown = useGroupItems();
const state = computed<MenuRadioGroupState>(() => ({ disabled: props.disabled }));

provide(radioGroupKey, {
  get value() {
    return model.value.value;
  },
  get disabled() {
    return props.disabled;
  },
  select(value, event) {
    // A press of the checked item changes nothing.
    if (sameIdentity(value, model.value.value)) return;
    const details = createChangeEventDetails('item-press' as const, event);
    emit('valueChange', value as Value, details);
    if (details.isCanceled) return;
    model.setOwn(value as Value);
    emit('update:modelValue', value as Value);
  },
});

// The attributes of the template, for `as` and the `element` slot.
function elementProps() {
  return mergeProps(
    {
      role: 'group',
      'aria-labelledby': labelId.value,
      'aria-disabled': props.disabled ? 'true' : undefined,
      hidden: shown.value ? undefined : true,
    },
    withGivenLabels(attrs),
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
  <div
    v-else
    role="group"
    :aria-labelledby="labelId"
    :aria-disabled="disabled ? 'true' : undefined"
    :hidden="shown ? undefined : true"
    v-bind="withGivenLabels(attrs)"
    :ref="setElement"
  >
    <slot :state="state" />
  </div>
</template>

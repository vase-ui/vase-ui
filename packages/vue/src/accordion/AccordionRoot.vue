<script setup lang="ts" generic="Value = any">
import { computed, provide } from 'vue';
import MergedProps from '../common/MergedProps.vue';
import { useElement, useOwnBinding, type ElementSlotProps } from '../common/element';
import { useModel } from '../common/model';
import { sameIdentity } from '../common/values';
import { accordionRootKey } from './item';
import type {
  AccordionRootEmits,
  AccordionRootProps,
  AccordionRootState,
  AccordionValue,
} from './types';

const props = withDefaults(defineProps<AccordionRootProps<Value>>(), {
  modelValue: undefined,
  defaultValue: undefined,
  multiple: false,
  disabled: false,
  keepMounted: false,
  hiddenUntilFound: false,
});
const emit = defineEmits<AccordionRootEmits<Value>>();
defineSlots<{
  default?(scope: { state: AccordionRootState<Value> }): unknown;
  element?(scope: ElementSlotProps<AccordionRootState<Value>>): unknown;
}>();

const { element, setElement } = useElement<HTMLElement>();
const own = useOwnBinding();
const { value: model, setOwn } = useModel(() => props.modelValue, props.defaultValue ?? null);
const value = computed<AccordionValue<Value>>(() => model.value ?? []);
const state = computed<AccordionRootState<Value>>(() => ({
  value: value.value,
  disabled: props.disabled,
}));

provide(accordionRootKey, {
  get value() {
    return value.value;
  },
  get disabled() {
    return props.disabled;
  },
  get keepMounted() {
    return props.keepMounted;
  },
  get hiddenUntilFound() {
    return props.hiddenUntilFound;
  },
  change(itemValue, open, details) {
    const list = value.value;
    let next: AccordionValue<Value>;
    if (!props.multiple) next = open ? [itemValue as Value] : [];
    // Not `concat`, which flattens a value that is an array.
    else if (open) next = [...list, itemValue as Value];
    else next = list.filter((entry) => !sameIdentity(entry, itemValue));
    emit('valueChange', next, details);
    if (details.isCanceled) return;
    setOwn(next);
    emit('update:modelValue', next);
  },
});

// The attributes of the template, for `as` and the `element` slot.
const ownProps = () => ({ 'data-disabled': props.disabled ? '' : undefined });

defineExpose({ element });
</script>

<template>
  <MergedProps v-if="$slots.element" v-slot="{ props: merged }" :ownProps="ownProps">
    <slot name="element" :props="merged" :elementRef="setElement" :state="state" />
  </MergedProps>
  <component :is="as" v-else-if="as" v-bind="own(ownProps())" :ref="setElement">
    <slot :state="state" />
  </component>
  <div v-else :data-disabled="own(disabled ? '' : undefined)" :ref="setElement">
    <slot :state="state" />
  </div>
</template>

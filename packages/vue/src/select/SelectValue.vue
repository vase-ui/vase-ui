<script setup lang="ts">
import { computed, toRaw, watch } from 'vue';
import MergedProps from '../common/MergedProps.vue';
import { useElement, useOwnBinding, type ElementSlotProps } from '../common/element';
import { isRichLabel } from '../common/label';
import {
  hasNullItemLabel,
  resolveMultipleLabels,
  resolveSelectedLabel,
  type ItemLabel,
} from '../common/resolveValueLabel';
import { injectSelectRoot } from './root';
import type { SelectValueProps, SelectValueState } from './types';

const props = defineProps<SelectValueProps>();
defineSlots<{
  /** The content in place of the label of the value. */
  default?(scope: { value: any; state: SelectValueState }): unknown;
  element?(scope: ElementSlotProps<SelectValueState>): unknown;
}>();

const context = injectSelectRoot('Value');
const { element, setElement } = useElement<HTMLElement>();
const own = useOwnBinding();
watch(
  element,
  (span, _, onCleanup) => {
    if (!span) return;
    context.valueElement.value = span;
    onCleanup(() => {
      if (context.valueElement.value === span) context.valueElement.value = null;
    });
  },
  { flush: 'post' },
);

const state = computed<SelectValueState>(() => ({
  value: context.value,
  placeholder: !context.hasValue,
}));

/** The labels of the value, or the placeholder. */
const labels = computed<NonNullable<ItemLabel>[]>(() => {
  if (!context.hasValue && props.placeholder != null && !hasNullItemLabel(context.items)) {
    return props.placeholder === '' ? [] : [props.placeholder];
  }
  const resolved = context.multiple
    ? resolveMultipleLabels(context.value as unknown[], context.items, context.itemToStringLabel)
    : [resolveSelectedLabel(context.value, context.items, context.itemToStringLabel)];
  // An empty text would leave an empty text node in the element.
  return resolved.filter((label) => label !== '');
});

const dataPlaceholder = () => (state.value.placeholder ? '' : undefined);

// The attributes of the template, for `as` and the `element` slot.
const ownProps = () => ({ 'data-placeholder': dataPlaceholder() });

defineExpose({ element });
</script>

<template>
  <MergedProps v-if="$slots.element" v-slot="{ props: merged }" :ownProps="ownProps">
    <slot name="element" :props="merged" :elementRef="setElement" :state="state" />
  </MergedProps>
  <component :is="as" v-else-if="as" v-bind="own(ownProps())" :ref="setElement">
    <slot :value="state.value" :state="state">
      <template v-for="(label, index) in labels" :key="index">
        <component :is="toRaw(label)" v-if="isRichLabel(label)" />
        <template v-else>{{ label }}</template>
      </template>
    </slot>
  </component>
  <span v-else :data-placeholder="own(dataPlaceholder())" :ref="setElement">
    <slot :value="state.value" :state="state">
      <template v-for="(label, index) in labels" :key="index">
        <component :is="toRaw(label)" v-if="isRichLabel(label)" />
        <template v-else>{{ label }}</template>
      </template>
    </slot>
  </span>
</template>

<script setup lang="ts">
import { computed, inject, mergeProps, provide, useAttrs, useId } from 'vue';
import { useElement, type ElementSlotProps } from '../common/element';
import { firstId } from '../common/id';
import { useRootLabel } from '../common/rootLabel';
import { fieldsetKey, useInDisabledFieldset } from './part';
import { legendKey } from './root';
import type { FieldsetRootProps, FieldsetRootState } from './types';

defineOptions({ inheritAttrs: false });

const props = defineProps<FieldsetRootProps>();
defineSlots<{
  default?(scope: { state: FieldsetRootState }): unknown;
  element?(scope: ElementSlotProps<FieldsetRootState>): unknown;
}>();

const attrs = useAttrs();
const around = inject(fieldsetKey, null);
const generatedLegendId = useId();
const { element, setElement } = useElement<HTMLElement>();
const inDisabledFieldset = useInDisabledFieldset(element);
// The element of the `element` slot is known after the mount. Until then, the parts take the
// answer of the root.
const isFieldset = computed(() => !element.value || element.value.localName === 'fieldset');
const { labels: legends, addLabel, labelledBy } = useRootLabel(attrs, generatedLegendId);
const state = computed<FieldsetRootState>(() => ({
  disabled: props.disabled || inDisabledFieldset.value,
}));

provide(fieldsetKey, {
  get disabled() {
    return state.value.disabled;
  },
  get disabledOutsideBrowser() {
    return (!isFieldset.value && props.disabled) || !!around?.disabledOutsideBrowser;
  },
  get legendId() {
    return firstId(legends);
  },
});
provide(legendKey, {
  get firstLegendId() {
    return legends.length === 0 ? generatedLegendId : undefined;
  },
  addLegend: addLabel,
});

defineExpose({ element });

function elementProps() {
  const legendId = labelledBy();
  // CSS `:disabled` matches a `<fieldset>`. Another element that the developer renders shows the
  // state as an attribute.
  return mergeProps(
    {
      disabled: props.disabled,
      'data-disabled': !isFieldset.value && state.value.disabled ? '' : undefined,
      // A group in the `element` slot names itself when it gets no `aria-labelledby` key, for
      // example by the label of its field.
      ...(legendId && { 'aria-labelledby': legendId }),
    },
    attrs,
  );
}
</script>

<template>
  <slot
    v-if="$slots.element"
    name="element"
    :props="elementProps()"
    :elementRef="setElement"
    :state="state"
  />
  <fieldset v-else v-bind="elementProps()" :ref="setElement">
    <slot :state="state" />
  </fieldset>
</template>

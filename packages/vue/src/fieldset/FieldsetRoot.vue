<script setup lang="ts">
import { computed, inject, mergeProps, provide, useAttrs, useId } from 'vue';
import { useElement, type ElementSlotProps } from '../common/element';
import { firstId } from '../common/id';
import { withGivenLabels } from '../common/name';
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
const { labels: legends, addLabel, labelledBy } = useRootLabel(generatedLegendId);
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

// The attributes of the template, for the `element` slot. CSS `:disabled` matches a `<fieldset>`, and
// another element shows the state as an attribute.
function elementProps() {
  return mergeProps(
    {
      disabled: props.disabled,
      'data-disabled': !isFieldset.value && state.value.disabled ? '' : undefined,
      'aria-labelledby': labelledBy(),
    },
    withGivenLabels(attrs),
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
  <fieldset
    v-else
    :disabled="disabled"
    :aria-labelledby="labelledBy()"
    v-bind="withGivenLabels(attrs)"
    :ref="setElement"
  >
    <slot :state="state" />
  </fieldset>
</template>

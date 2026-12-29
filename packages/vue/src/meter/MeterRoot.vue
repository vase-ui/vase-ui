<script setup lang="ts">
import { computed, mergeProps, provide, useAttrs, useId } from 'vue';
import { clamp } from '../common/clamp';
import { useElement } from '../common/element';
import { getNumberFormat } from '../common/formatNumber';
import { withGivenLabels } from '../common/name';
import { useRootLabel } from '../common/rootLabel';
import { visuallyHidden } from '../common/visuallyHidden';
import { useLocale } from '../locale-provider/part';
import { meterKey } from './root';
import type { MeterRootProps } from './types';

defineOptions({ inheritAttrs: false });

const props = withDefaults(defineProps<MeterRootProps>(), { min: 0, max: 100 });
defineSlots<{
  default?(): unknown;
  element?(scope: {
    props: Record<string, unknown>;
    elementRef: (target: unknown) => void;
  }): unknown;
}>();

const attrs = useAttrs();
const labelId = useId();
const { element, setElement } = useElement<HTMLDivElement>();
const textLocale = useLocale(() => props.locale);

// `aria-valuenow` must not leave the range (WAI-ARIA 1.2, `meter`), and `NaN` is in no range.
const heldValue = computed(() =>
  clamp(Number.isNaN(props.value) ? props.min : props.value, props.min, props.max),
);
// A range with `max` equal to `min` gives `NaN`.
const percent = computed(
  () => ((heldValue.value - props.min) / (props.max - props.min)) * 100 || 0,
);
const formatter = computed(() =>
  getNumberFormat(textLocale.value, props.format ?? { style: 'percent' }),
);
const formattedValue = computed(() =>
  formatter.value.format(props.format ? heldValue.value : percent.value / 100),
);

const { addLabel, labelledBy } = useRootLabel(labelId);

provide(meterKey, {
  get value() {
    return props.value;
  },
  get percent() {
    return percent.value;
  },
  get formattedValue() {
    return formattedValue.value;
  },
  labelId,
  addLabel,
});

defineExpose({ element });

function valueText() {
  return props.getAriaValueText
    ? props.getAriaValueText(formattedValue.value, props.value)
    : formattedValue.value;
}

// The attributes of the template, for `as` and the `element` slot.
function elementProps() {
  return mergeProps(
    {
      role: 'meter',
      'aria-valuemin': props.min,
      'aria-valuemax': props.max,
      'aria-valuenow': heldValue.value,
      'aria-valuetext': valueText(),
      'aria-labelledby': labelledBy(),
    },
    withGivenLabels(attrs),
  );
}
</script>

<!-- NVDA and JAWS can need text in a meter to say its name: the hidden node gives it.
https://github.com/mui/base-ui/issues/4184 -->
<template>
  <slot v-if="$slots.element" name="element" :props="elementProps()" :elementRef="setElement" />
  <component :is="as" v-else-if="as" v-bind="elementProps()" :ref="setElement">
    <slot />
    <span role="presentation" :style="visuallyHidden">x</span>
  </component>
  <div
    v-else
    role="meter"
    :aria-valuemin="min"
    :aria-valuemax="max"
    :aria-valuenow="heldValue"
    :aria-valuetext="valueText()"
    :aria-labelledby="labelledBy()"
    v-bind="withGivenLabels(attrs)"
    :ref="setElement"
  >
    <slot />
    <span role="presentation" :style="visuallyHidden">x</span>
  </div>
</template>

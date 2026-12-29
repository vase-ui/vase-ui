<script setup lang="ts">
import { computed, mergeProps, useAttrs } from 'vue';
import { useElement, type ElementSlotProps } from '../common/element';
import { withGivenLabels } from '../common/name';
import { useGroupLabel } from '../common/registry';
import { useGroupItems } from './filter';
import { groupLabelKey } from './group';
import type { MenuGroupProps, MenuGroupState } from './types';

defineOptions({ inheritAttrs: false });

defineProps<MenuGroupProps>();
defineSlots<{
  default?(scope: { state: MenuGroupState }): unknown;
  element?(scope: ElementSlotProps<MenuGroupState>): unknown;
}>();

const attrs = useAttrs();
const { element, setElement } = useElement<HTMLElement>();
const labelId = useGroupLabel(groupLabelKey);
const shown = useGroupItems();
const state = computed<MenuGroupState>(() => ({}));

// The attributes of the template, for `as` and the `element` slot.
function elementProps() {
  return mergeProps(
    { role: 'group', 'aria-labelledby': labelId.value, hidden: shown.value ? undefined : true },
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
    :hidden="shown ? undefined : true"
    v-bind="withGivenLabels(attrs)"
    :ref="setElement"
  >
    <slot :state="state" />
  </div>
</template>

<script setup lang="ts">
import { computed, onScopeDispose, useAttrs } from 'vue';
import { useElement, type ElementSlotProps } from '../common/element';
import { useElementId } from '../common/id';
import { injectGroup } from './group';
import type { MenuGroupLabelProps, MenuGroupLabelState } from './types';

defineOptions({ inheritAttrs: false });

const props = defineProps<MenuGroupLabelProps>();
defineSlots<{
  default?(scope: { state: MenuGroupLabelState }): unknown;
  element?(scope: ElementSlotProps<MenuGroupLabelState>): unknown;
}>();

const attrs = useAttrs();
const { element, setElement } = useElement<HTMLElement>();
const group = injectGroup();
const label = useElementId(element, () => props.id);
const state = computed<MenuGroupLabelState>(() => ({}));
onScopeDispose(group.addLabel(label));

defineExpose({ element });
</script>

<template>
  <slot
    v-if="$slots.element"
    name="element"
    :props="{ id: label.ownId, 'aria-hidden': 'true', ...attrs }"
    :elementRef="setElement"
    :state="state"
  />
  <component
    :is="as"
    v-else-if="as"
    :id="label.ownId"
    aria-hidden="true"
    v-bind="attrs"
    :ref="setElement"
  >
    <slot :state="state" />
  </component>
  <div v-else :id="label.ownId" aria-hidden="true" v-bind="attrs" :ref="setElement">
    <slot :state="state" />
  </div>
</template>

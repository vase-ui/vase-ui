<script setup lang="ts">
import { computed, onScopeDispose } from 'vue';
import MergedProps from '../common/MergedProps.vue';
import { useElement, useOwnBinding, type ElementSlotProps } from '../common/element';
import { useElementId } from '../common/id';
import { injectGroup } from './group';
import type { MenuGroupLabelProps, MenuGroupLabelState } from './types';

const props = defineProps<MenuGroupLabelProps>();
defineSlots<{
  default?(scope: { state: MenuGroupLabelState }): unknown;
  element?(scope: ElementSlotProps<MenuGroupLabelState>): unknown;
}>();

const { element, setElement } = useElement<HTMLElement>();
const own = useOwnBinding();
const group = injectGroup();
const label = useElementId(element, () => props.id);
const state = computed<MenuGroupLabelState>(() => ({}));
onScopeDispose(group.addLabel(label));

// The attributes of the template, for `as` and the `element` slot.
const ownProps = () => ({ id: label.ownId, 'aria-hidden': 'true' });

defineExpose({ element });
</script>

<template>
  <MergedProps
    v-if="$slots.element"
    v-slot="{ props: merged }"
    :ownProps="ownProps"
    @vue:updated="label.read"
  >
    <slot name="element" :props="merged" :elementRef="setElement" :state="state" />
  </MergedProps>
  <component :is="as" v-else-if="as" v-bind="own(ownProps())" :ref="setElement">
    <slot :state="state" />
  </component>
  <div v-else :id="label.ownId" :aria-hidden="own('true')" :ref="setElement">
    <slot :state="state" />
  </div>
</template>

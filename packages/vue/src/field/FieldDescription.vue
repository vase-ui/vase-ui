<script setup lang="ts">
import { onScopeDispose } from 'vue';
import MergedProps from '../common/MergedProps.vue';
import { useElement, useOwnBinding, type ElementSlotProps } from '../common/element';
import { useElementId } from '../common/id';
import { injectFieldRoot } from './root';
import type { FieldDescriptionProps, FieldDescriptionState } from './types';

const props = defineProps<FieldDescriptionProps>();
defineSlots<{
  default?(scope: { state: FieldDescriptionState }): unknown;
  element?(scope: ElementSlotProps<FieldDescriptionState>): unknown;
}>();

const field = injectFieldRoot('Description');
const { element, setElement } = useElement<HTMLParagraphElement>();
const own = useOwnBinding();
const ids = useElementId(element, () => props.id);

const unregister = field.addDescriber({
  get id() {
    return ids.id;
  },
  shown: true,
});
onScopeDispose(unregister);

// The attributes of the template, for `as` and the `element` slot.
function ownProps() {
  return { id: ids.ownId, ...field.attributes };
}

defineExpose({ element });
</script>

<template>
  <MergedProps
    v-if="$slots.element"
    v-slot="{ props: merged }"
    :ownProps="ownProps"
    @vue:updated="ids.read"
  >
    <slot name="element" :props="merged" :elementRef="setElement" :state="field.state" />
  </MergedProps>
  <component :is="as" v-else-if="as" v-bind="own(ownProps())" :ref="setElement">
    <slot :state="field.state" />
  </component>
  <p
    v-else
    :id="ids.ownId"
    :data-disabled="own(field.attributes['data-disabled'])"
    :data-valid="field.attributes['data-valid']"
    :data-invalid="field.attributes['data-invalid']"
    :data-touched="field.attributes['data-touched']"
    :data-dirty="field.attributes['data-dirty']"
    :data-filled="field.attributes['data-filled']"
    :ref="setElement"
  >
    <slot :state="field.state" />
  </p>
</template>

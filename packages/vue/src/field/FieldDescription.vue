<script setup lang="ts">
import { mergeProps, onScopeDispose, useAttrs } from 'vue';
import { useElement, type ElementSlotProps } from '../common/element';
import { useElementId } from '../common/id';
import { injectFieldRoot } from './root';
import type { FieldDescriptionProps, FieldDescriptionState } from './types';

defineOptions({ inheritAttrs: false });

const props = defineProps<FieldDescriptionProps>();
defineSlots<{
  default?(scope: { state: FieldDescriptionState }): unknown;
  element?(scope: ElementSlotProps<FieldDescriptionState>): unknown;
}>();

const field = injectFieldRoot('Description');
const attrs = useAttrs();
const { element, setElement } = useElement<HTMLParagraphElement>();
const ids = useElementId(element, () => props.id);

const unregister = field.addDescriber({
  get id() {
    return ids.id;
  },
  shown: true,
});
onScopeDispose(unregister);

// The attributes of the template, for `as` and the `element` slot.
function elementProps() {
  return mergeProps({ id: ids.ownId, ...field.attributes }, attrs);
}

defineExpose({ element });
</script>

<template>
  <slot
    v-if="$slots.element"
    name="element"
    :props="elementProps()"
    :elementRef="setElement"
    :state="field.state"
  />
  <component :is="as" v-else-if="as" v-bind="elementProps()" :ref="setElement">
    <slot :state="field.state" />
  </component>
  <p
    v-else
    :id="ids.ownId"
    :data-disabled="field.attributes['data-disabled']"
    :data-valid="field.attributes['data-valid']"
    :data-invalid="field.attributes['data-invalid']"
    :data-touched="field.attributes['data-touched']"
    :data-dirty="field.attributes['data-dirty']"
    :data-filled="field.attributes['data-filled']"
    v-bind="attrs"
    :ref="setElement"
  >
    <slot :state="field.state" />
  </p>
</template>

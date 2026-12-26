<script setup lang="ts">
import { mergeProps, onScopeDispose, useAttrs } from 'vue';
import { useElement, type ElementSlotProps } from '../common/element';
import { useElementId } from '../common/id';
import { fieldStateAttributes } from './control';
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

defineExpose({ element });

function elementProps() {
  return mergeProps(
    { id: ids.ownId, ...fieldStateAttributes(field.state, field.state.disabled) },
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
    :state="field.state"
  />
  <component :is="as" v-else-if="as" v-bind="elementProps()" :ref="setElement">
    <slot :state="field.state" />
  </component>
  <p v-else v-bind="elementProps()" :ref="setElement">
    <slot :state="field.state" />
  </p>
</template>

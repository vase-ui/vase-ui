<script setup lang="ts">
import { computed, mergeProps, onScopeDispose, useAttrs } from 'vue';
import { useElement, type ElementSlotProps } from '../common/element';
import { useElementId } from '../common/id';
import { injectFieldRoot } from './root';
import type { FieldErrorProps, FieldErrorState } from './types';

defineOptions({ inheritAttrs: false });

const props = defineProps<FieldErrorProps>();
defineSlots<{
  /**
   * The content of the error. With no content, the error shows the messages of the field: one
   * message as text, and more as a list.
   */
  default?(scope: { state: FieldErrorState }): unknown;
  element?(
    scope: ElementSlotProps<FieldErrorState> & {
      messages: string[];
    },
  ): unknown;
}>();

const field = injectFieldRoot('Error');
const attrs = useAttrs();
const { element, setElement } = useElement<HTMLDivElement>();
const ids = useElementId(element, () => props.id);
const shown = computed(() =>
  props.match ? field.validity[props.match] : field.state.valid === false,
);
const messages = computed(() =>
  !props.match && field.formErrors.length > 0 ? field.formErrors : field.errors,
);

const unregister = field.addDescriber({
  get id() {
    return ids.id;
  },
  get shown() {
    return shown.value;
  },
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
    v-if="shown && $slots.element"
    name="element"
    :props="elementProps()"
    :elementRef="setElement"
    :state="field.state"
    :messages="messages"
  />
  <component :is="as" v-else-if="shown && as" v-bind="elementProps()" :ref="setElement">
    <slot :state="field.state">
      <template v-if="messages.length === 1">{{ messages[0] }}</template>
      <ul v-else-if="messages.length > 1">
        <li v-for="(message, index) in messages" :key="index">{{ message }}</li>
      </ul>
    </slot>
  </component>
  <div
    v-else-if="shown"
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
    <slot :state="field.state">
      <template v-if="messages.length === 1">{{ messages[0] }}</template>
      <ul v-else-if="messages.length > 1">
        <li v-for="(message, index) in messages" :key="index">{{ message }}</li>
      </ul>
    </slot>
  </div>
</template>

<script setup lang="ts">
import { computed, onScopeDispose } from 'vue';
import MergedProps from '../common/MergedProps.vue';
import { useElement, useOwnBinding, type ElementSlotProps } from '../common/element';
import { useElementId } from '../common/id';
import { injectFieldRoot } from './root';
import type { FieldErrorProps, FieldErrorState } from './types';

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
const { element, setElement } = useElement<HTMLDivElement>();
const own = useOwnBinding();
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
function ownProps() {
  return { id: ids.ownId, ...field.attributes };
}

defineExpose({ element });
</script>

<template>
  <MergedProps
    v-if="shown && $slots.element"
    v-slot="{ props: merged }"
    :ownProps="ownProps"
    @vue:updated="ids.read"
  >
    <slot
      name="element"
      :props="merged"
      :elementRef="setElement"
      :state="field.state"
      :messages="messages"
    />
  </MergedProps>
  <component :is="as" v-else-if="shown && as" v-bind="own(ownProps())" :ref="setElement">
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
    :data-disabled="own(field.attributes['data-disabled'])"
    :data-valid="field.attributes['data-valid']"
    :data-invalid="field.attributes['data-invalid']"
    :data-touched="field.attributes['data-touched']"
    :data-dirty="field.attributes['data-dirty']"
    :data-filled="field.attributes['data-filled']"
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

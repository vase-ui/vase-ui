<script setup lang="ts">
import { computed, mergeProps, onScopeDispose, useAttrs } from 'vue';
import { useElement, type ElementSlotProps } from '../common/element';
import { useElementId } from '../common/id';
import { fieldStateAttributes } from './control';
import { injectFieldRoot } from './root';
import type { FieldLabelProps, FieldLabelState } from './types';

defineOptions({ inheritAttrs: false });

const props = defineProps<FieldLabelProps>();
defineSlots<{
  default?(scope: { state: FieldLabelState }): unknown;
  element?(scope: ElementSlotProps<FieldLabelState>): unknown;
}>();

const field = injectFieldRoot('Label');
const attrs = useAttrs();
const { element, setElement } = useElement<HTMLLabelElement>();

const ids = useElementId(element, () => props.id);
// The element of the `element` slot is known after the mount. A `<label for>` names the control
// and moves the focus to it. Another element names the control by `aria-labelledby`.
const native = computed(() => !element.value || element.value.localName === 'label');

const unregister = field.addLabel({
  get connectedControlId() {
    const control = element.value?.control;
    return control?.isConnected ? control.id : undefined;
  },
  get id() {
    return ids.id;
  },
  get native() {
    return native.value;
  },
});
onScopeDispose(unregister);

const ownProps = computed(() => ({
  id: ids.ownId,
  for: native.value ? field.controlId : undefined,
  ...fieldStateAttributes(field.state, field.state.disabled),
  onClick,
}));

// With no `for`, the browser does not move the focus at a click.
function onClick(event: MouseEvent) {
  if ((!native.value || !field.controlId) && !event.defaultPrevented) field.focusControl();
}

defineExpose({ element });

function elementProps() {
  return mergeProps(ownProps.value, attrs);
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
  <label v-else v-bind="elementProps()" :ref="setElement">
    <slot :state="field.state" />
  </label>
</template>

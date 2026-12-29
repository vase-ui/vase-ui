<script setup lang="ts">
import { computed, mergeProps, onScopeDispose, useAttrs } from 'vue';
import { useElement, type ElementSlotProps } from '../common/element';
import { useElementId } from '../common/id';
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
  get id() {
    return ids.id;
  },
  get native() {
    return native.value;
  },
});
onScopeDispose(unregister);

const controlId = computed(() => (native.value ? field.controlId : undefined));

// With no `for`, the browser does not move the focus at a click.
function onClick(event: MouseEvent) {
  if (!controlId.value && !event.defaultPrevented) field.focusControl();
}

// The attributes of the template, for the `element` slot.
function elementProps() {
  return mergeProps({ id: ids.ownId, for: controlId.value, ...field.attributes, onClick }, attrs);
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
  <label
    v-else
    :id="ids.ownId"
    :for="controlId"
    :data-disabled="field.attributes['data-disabled']"
    :data-valid="field.attributes['data-valid']"
    :data-invalid="field.attributes['data-invalid']"
    :data-touched="field.attributes['data-touched']"
    :data-dirty="field.attributes['data-dirty']"
    :data-filled="field.attributes['data-filled']"
    :onClick="onClick"
    v-bind="attrs"
    :ref="setElement"
  >
    <slot :state="field.state" />
  </label>
</template>

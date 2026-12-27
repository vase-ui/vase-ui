<script setup lang="ts" generic="Value = never, Multiple extends boolean = false, Item = Value">
import { useAttrs } from 'vue';
import { useElement } from '../common/element';
import { useComboboxRoot } from './root';
import type { ComboboxRootEmits, ComboboxRootProps } from './types';

type ValueChange = Multiple extends true ? Value[] : Value | null;

defineOptions({ inheritAttrs: false });

const props = withDefaults(defineProps<ComboboxRootProps<Value, Multiple, Item>>(), {
  modelValue: undefined,
  defaultValue: undefined,
  inputValue: undefined,
  defaultInputValue: undefined,
  open: undefined,
  defaultOpen: false,
  items: undefined,
  filteredItems: undefined,
  filter: undefined,
  limit: -1,
  grid: false,
  virtualized: false,
  inline: false,
  modal: false,
  highlightItemOnHover: true,
  loopFocus: true,
  openOnInputClick: true,
  autoHighlight: false,
  required: false,
  disabled: false,
  readonly: false,
});
const emit = defineEmits<ComboboxRootEmits<Value, Multiple>>();
defineSlots<{ default?(): unknown }>();

const attrs = useAttrs();
const { element, setElement } = useElement<HTMLElement>();

const {
  context,
  close,
  form: formInputs,
} = useComboboxRoot(
  props,
  {
    family: 'Combobox',
    get mode() {
      return props.multiple ? 'multiple' : 'single';
    },
    completion: 'list',
    get value() {
      return props.modelValue;
    },
    get defaultValue() {
      return props.defaultValue;
    },
    get text() {
      return props.inputValue;
    },
    get defaultText() {
      return props.defaultInputValue;
    },
    keepHighlight: false,
    submitOnItemClick: false,
    get isItemEqualToValue() {
      return props.isItemEqualToValue;
    },
    get itemToStringLabel() {
      return props.itemToStringLabel;
    },
    get autocomplete() {
      return props.autocomplete;
    },
  },
  {
    value: (value, details) => emit('valueChange', value as ValueChange, details),
    updateValue: (value) => emit('update:modelValue', value as ValueChange),
    text: (text, details) => emit('inputValueChange', text, details),
    updateText: (text) => emit('update:inputValue', text),
    open: (open, details) => emit('openChange', open, details),
    updateOpen: (open) => emit('update:open', open),
    highlight: (value, details) => emit('itemHighlighted', value as Value | undefined, details),
  },
);

const setTextInput = (input: unknown) =>
  (context.textInput.value = input as HTMLInputElement | null);

defineExpose({
  /** Closes the popup with the reason `'imperative-action'`. */
  close,
  element,
  /** The visually hidden text input of the form, while the root renders one. */
  get inputElement() {
    return context.textInput.value;
  },
});
</script>

<template>
  <component :is="as" v-if="as" v-bind="attrs" :ref="setElement">
    <slot />
    <input
      v-for="(text, index) in formInputs.values.value"
      :key="index"
      type="hidden"
      :name="context.name"
      :form="context.form"
      :disabled="context.disabled"
      :value="text"
    />
    <input v-if="formInputs.rendersInputs()" v-bind="formInputs.textProps()" :ref="setTextInput" />
  </component>
  <div v-else v-bind="attrs" :ref="setElement">
    <slot />
    <input
      v-for="(text, index) in formInputs.values.value"
      :key="index"
      type="hidden"
      :name="context.name"
      :form="context.form"
      :disabled="context.disabled"
      :value="text"
    />
    <input v-if="formInputs.rendersInputs()" v-bind="formInputs.textProps()" :ref="setTextInput" />
  </div>
</template>

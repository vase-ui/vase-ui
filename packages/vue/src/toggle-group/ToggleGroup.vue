<script setup lang="ts" generic="Value extends string = any">
// vue-tsc resolves `Value` before it checks a listener of a template. With the default `any`, that
// check accepts `(value: ('a' | 'b')[]) => void`.
import { computed, inject, provide, shallowReactive, shallowRef } from 'vue';
import MergedProps from '../common/MergedProps.vue';
import {
  byDocumentOrder,
  firstShown,
  isRtl,
  useElement,
  useOwnBinding,
  type ElementSlotProps,
} from '../common/element';
import { focusFirst, keyTargets } from '../common/keys';
import { useModel } from '../common/model';
import { useInDisabledFieldset } from '../fieldset/part';
import { toolbarKey } from '../toolbar/item';
import { toggleGroupKey, type GroupToggle } from './toggle';
import type {
  ToggleGroupChangeEventDetails,
  ToggleGroupEmits,
  ToggleGroupProps,
  ToggleGroupState,
} from './types';

const props = withDefaults(defineProps<ToggleGroupProps<Value>>(), {
  modelValue: undefined,
  defaultValue: undefined,
  multiple: false,
  disabled: false,
  orientation: 'horizontal',
  loopFocus: true,
});
const emit = defineEmits<ToggleGroupEmits<Value>>();
defineSlots<{
  default?(scope: { state: ToggleGroupState }): unknown;
  element?(scope: ElementSlotProps<ToggleGroupState>): unknown;
}>();

// A toolbar holds the tab stop and the keys of the toggles. Each toggle is an item of the toolbar.
const toolbar = inject(toolbarKey, null);
const { element, setElement } = useElement<HTMLElement>();
const own = useOwnBinding();
const inDisabledFieldset = useInDisabledFieldset(element);

// `null` is an empty value, and the group stays controlled.
const model = () => (props.modelValue === undefined ? undefined : (props.modelValue ?? []));
const { value, setOwn } = useModel<readonly Value[]>(model, model() ?? props.defaultValue ?? []);
const toggles = shallowReactive<GroupToggle[]>([]);
const focused = shallowRef<GroupToggle>();

const disabledForToggles = computed(() => props.disabled || !!toolbar?.disabled);
const state = computed<ToggleGroupState>(() => ({
  disabled: disabledForToggles.value || inDisabledFieldset.value,
  multiple: props.multiple,
  orientation: props.orientation,
}));
// The toggle that had the focus last, else the first enabled one that CSS shows, else the first
// disabled one that CSS shows and that can take the focus.
const tabStop = computed(() => {
  if (toolbar) return undefined;
  const last = focused.value;
  if (last && !last.disabled) return last;
  const focusable = toggles.filter((toggle) => toggle.focusable);
  focusable.sort((a, b) => byDocumentOrder(a.element, b.element));
  const enabled = focusable.filter((toggle) => !toggle.disabled);
  return firstShown([...enabled, ...focusable], (toggle) => toggle.element, element.value);
});

provide(toggleGroupKey, {
  get value() {
    return value.value;
  },
  get disabled() {
    return disabledForToggles.value;
  },
  get hasValue() {
    return props.modelValue !== undefined || props.defaultValue !== undefined;
  },
  get tabStop() {
    return tabStop.value;
  },
  press,
  addToggle(toggle) {
    toggles.push(toggle);
    // A mount hook of the app can give the toggle the focus before the group knows the toggle.
    if (toggle.element.matches(':focus')) focused.value = toggle;
    return () => {
      toggles.splice(toggles.indexOf(toggle), 1);
      if (focused.value === toggle) focused.value = undefined;
    };
  },
});

const dataDisabled = () => (state.value.disabled ? '' : undefined);

// The attributes of the template, for `as` and the `element` slot.
function ownProps() {
  return {
    role: 'group',
    'data-orientation': props.orientation,
    'data-disabled': dataDisabled(),
    ...(!toolbar && { onKeydown, onFocusin }),
  };
}

defineExpose({ element });

function press(toggleValue: string, pressed: boolean, details: ToggleGroupChangeEventDetails) {
  const current = value.value as readonly string[];
  const next = (
    props.multiple
      ? pressed
        ? [...current, toggleValue]
        : current.filter((item) => item !== toggleValue)
      : pressed
        ? [toggleValue]
        : []
  ) as Value[];
  emit('valueChange', next, details);
  if (details.isCanceled) return false;
  setOwn(next);
  emit('update:modelValue', next);
  return true;
}

function onFocusin(event: FocusEvent) {
  const toggle = toggles.find((candidate) => candidate.element === event.target);
  if (toggle) focused.value = toggle;
}

function onKeydown(event: KeyboardEvent) {
  const current = toggles.find((toggle) => toggle.element === event.target);
  if (!current || event.shiftKey || event.ctrlKey || event.altKey || event.metaKey) return;
  const enabled = toggles.filter((toggle) => !toggle.disabled).map((toggle) => toggle.element);
  // A focused toggle can be disabled, and the keys still move on from it.
  const targets = keyTargets(event.key, current.element, enabled, {
    orientation: props.orientation,
    rtl: isRtl(event.currentTarget as Element),
    loop: props.loopFocus,
    ends: true,
  });
  if (!targets) return;
  event.preventDefault();
  focusFirst(targets);
}
</script>

<template>
  <MergedProps v-if="$slots.element" v-slot="{ props: merged }" :ownProps="ownProps">
    <slot name="element" :props="merged" :elementRef="setElement" :state="state" />
  </MergedProps>
  <component :is="as" v-else-if="as" v-bind="own(ownProps())" :ref="setElement">
    <slot :state="state" />
  </component>
  <div
    v-else
    :role="own('group')"
    :data-orientation="orientation"
    :data-disabled="dataDisabled()"
    :onKeydown="toolbar ? undefined : onKeydown"
    :onFocusin="toolbar ? undefined : onFocusin"
    :ref="setElement"
  >
    <slot :state="state" />
  </div>
</template>

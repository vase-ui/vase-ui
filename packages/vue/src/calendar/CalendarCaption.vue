<script setup lang="ts">
import { computed, onScopeDispose, useId } from 'vue';
import MergedProps from '../common/MergedProps.vue';
import { useElement, useOwnBinding, type ElementSlotProps } from '../common/element';
import { givenId } from '../common/id';
import { injectRequiredMonth } from './month';
import { formatPage } from './pages';
import { injectCalendar, stateAttributes } from './root';
import type { CalendarCaptionProps, CalendarCaptionState } from './types';

const props = defineProps<CalendarCaptionProps>();
defineSlots<{
  default?(scope: { state: CalendarCaptionState; text: string }): unknown;
  element?(
    scope: ElementSlotProps<CalendarCaptionState> & {
      text: string;
    },
  ): unknown;
}>();

const calendar = injectCalendar();
const month = injectRequiredMonth();
const generatedId = useId();
const { element, setElement } = useElement<HTMLElement>();
const own = useOwnBinding();
const elementId = computed(() => givenId(props.id) ?? generatedId);
const text = computed(() => formatPage(month.page, calendar.locale, props.format));

const unregister = month.addCaption({
  get id() {
    return elementId.value;
  },
});
onScopeDispose(unregister);

defineExpose({ element });

// The attributes of the template, for `as` and the `element` slot.
function ownProps(): Record<string, unknown> {
  // The caption stays when the page moves, and the live region reads its new text. A server and a
  // browser write a range of days with other spaces (test/measurements/calendar.test.ts).
  return {
    id: elementId.value,
    'aria-live': 'polite',
    'data-allow-mismatch': 'text',
    ...stateAttributes(calendar.state),
  };
}
</script>

<!-- Vue allows a text mismatch only for an element whose one child is the text, so the text has a
branch with no slot. -->
<template>
  <MergedProps v-if="$slots.element" v-slot="{ props: merged }" :ownProps="ownProps">
    <slot
      name="element"
      :props="merged"
      :elementRef="setElement"
      :state="calendar.state"
      :text="text"
    />
  </MergedProps>
  <component :is="as" v-else-if="as" v-bind="own(ownProps())" :ref="setElement">
    <slot :state="calendar.state" :text="text">{{ text }}</slot>
  </component>
  <div v-else-if="$slots.default" v-bind="own(ownProps())" :ref="setElement">
    <slot :state="calendar.state" :text="text" />
  </div>
  <div
    v-else
    :id="elementId"
    :aria-live="own('polite')"
    :data-allow-mismatch="own('text')"
    :data-disabled="calendar.state.disabled ? '' : undefined"
    :data-readonly="calendar.state.readonly ? '' : undefined"
    :data-invalid="calendar.state.invalid ? '' : undefined"
    :data-empty="calendar.state.empty ? '' : undefined"
    :ref="setElement"
  >
    {{ text }}
  </div>
</template>

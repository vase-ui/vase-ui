<script setup lang="ts">
import { ref, watch, type PropType } from 'vue';
import { Popover } from '../../src/popover';

type Props = Record<string, unknown>;

// A popover with an input that filters the rows of the active trigger. The popup is 320 px wide,
// the input 30 px high and a row 32 px high. The popup shows the `state` of the positioner in
// `data-state`.
const props = defineProps({
  /** The text of the input. A test can change it, and the user can type another one. */
  filter: { type: Object as PropType<{ text: string }>, default: () => ({ text: '' }) },
  root: Object as PropType<Props>,
  triggers: {
    type: Array as PropType<{ id: string; rows: string[]; style?: string }[]>,
    default: () => [],
  },
  portal: Object as PropType<Props>,
  positioner: Object as PropType<Props>,
  popup: Object as PropType<Props>,
  /** The rows are in a `Popover.Viewport`, and the popup animates its height at a move. */
  viewport: Boolean,
  /** The popup leaves in a `<Transition>` of 100 s. */
  transition: Boolean,
});

const text = ref(props.filter.text);
watch(
  () => props.filter.text,
  (next) => (text.value = next),
);
const shown = (rows: unknown) =>
  Array.isArray(rows) ? (rows as string[]).filter((row) => row.includes(text.value)) : [];
</script>

<template>
  <Popover.Root v-bind="root">
    <template #default="{ payload }">
      <Popover.Trigger
        v-for="trigger in triggers"
        :id="trigger.id"
        :key="trigger.id"
        :payload="trigger.rows"
        :style="trigger.style"
      >
        {{ trigger.id }}
      </Popover.Trigger>
      <Popover.Portal v-bind="portal">
        <Popover.Positioner
          data-testid="positioner"
          align="start"
          :class="{ 'filter-positioner': viewport }"
          v-bind="positioner"
        >
          <template #default="{ state }">
            <Transition name="filter-fade" :css="transition">
              <Popover.Popup
                data-testid="popup"
                :data-state="`${state.side} ${state.align}`"
                :class="{ 'filter-popup': viewport }"
                style="box-sizing: border-box; width: 320px"
                v-bind="popup"
              >
                <Popover.Arrow data-testid="arrow" style="width: 20px; height: 10px" />
                <input
                  v-model="text"
                  data-testid="input"
                  aria-label="Filter"
                  style="display: block; box-sizing: border-box; width: 100%; height: 30px"
                />
                <Popover.Viewport v-if="viewport">
                  <div v-for="row in shown(payload)" :key="row" data-row style="height: 32px">
                    {{ row }}
                  </div>
                </Popover.Viewport>
                <template v-else>
                  <div v-for="row in shown(payload)" :key="row" data-row style="height: 32px">
                    {{ row }}
                  </div>
                </template>
              </Popover.Popup>
            </Transition>
          </template>
        </Popover.Positioner>
      </Popover.Portal>
    </template>
  </Popover.Root>
</template>

<style>
.filter-positioner {
  width: var(--positioner-width);
  height: var(--positioner-height);
}
.filter-popup {
  height: var(--popup-height, auto);
  overflow: hidden;
  transition: height 80ms;
}
.filter-fade-leave-active {
  transition: opacity 100s linear;
}
.filter-fade-leave-to {
  opacity: 0;
}
</style>

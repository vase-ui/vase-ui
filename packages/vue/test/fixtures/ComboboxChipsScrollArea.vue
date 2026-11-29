<script setup lang="ts">
import type { PropType } from 'vue';
import { Combobox } from '../../src/combobox';
import { ScrollArea } from '../../src/scroll-area';

type Props = Record<string, unknown>;

// A multiple combobox with a chip for each value. The chips wrap in a box 220 px wide. The list is
// in a ScrollArea as high as the room under the chips, and the popup is as wide as the chips.
defineProps({
  root: Object as PropType<Props>,
  items: { type: Array as PropType<string[]>, required: true },
});
</script>

<template>
  <Combobox.Root :items="items" multiple v-bind="root">
    <Combobox.Chips
      data-testid="chips"
      style="position: fixed; top: 40px; left: 20px; width: 220px; display: flex; flex-wrap: wrap"
    >
      <Combobox.Chip
        v-for="value in (root?.modelValue ?? []) as string[]"
        :key="value"
        style="padding: 2px 6px"
      >
        {{ value }}
      </Combobox.Chip>
      <Combobox.Input data-testid="input" style="width: 60px" />
    </Combobox.Chips>
    <Combobox.Portal>
      <Combobox.Positioner data-testid="positioner">
        <Combobox.Popup data-testid="popup" style="width: var(--anchor-width)">
          <ScrollArea.Root>
            <ScrollArea.Viewport data-testid="viewport" style="max-height: var(--available-height)">
              <Combobox.List>
                <template #item="{ item }">
                  <Combobox.Item :value="item">{{ item }}</Combobox.Item>
                </template>
              </Combobox.List>
            </ScrollArea.Viewport>
          </ScrollArea.Root>
        </Combobox.Popup>
      </Combobox.Positioner>
    </Combobox.Portal>
  </Combobox.Root>
</template>

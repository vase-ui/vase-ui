<script setup lang="ts">
import type { PropType } from 'vue';
import { Autocomplete } from '../../src/autocomplete';
import { Combobox } from '../../src/combobox';
import { Popover } from '../../src/popover';

// A text that is wider than its popup moves to its end with a transition: the text of the
// highlighted item, and in the popover, the text of a popup on the top side.
defineProps({
  family: {
    type: String as PropType<'Autocomplete' | 'Combobox' | 'Popover'>,
    required: true,
  },
  keepMounted: Boolean,
  positioner: Object as PropType<Record<string, unknown>>,
});
const items = ['first', 'second', 'third'];
</script>

<template>
  <Autocomplete.Root v-if="family === 'Autocomplete'" :items auto-highlight>
    <Autocomplete.Input data-testid="control" class="moving-text-control" />
    <Autocomplete.Portal :keep-mounted>
      <Autocomplete.Positioner data-testid="positioner">
        <Autocomplete.Popup class="moving-text-popup">
          <Autocomplete.List>
            <template #item="{ item }">
              <Autocomplete.Item :value="item" class="moving-text-item">
                <span class="moving-text">{{ item }}</span>
              </Autocomplete.Item>
            </template>
          </Autocomplete.List>
        </Autocomplete.Popup>
      </Autocomplete.Positioner>
    </Autocomplete.Portal>
  </Autocomplete.Root>
  <Combobox.Root v-else-if="family === 'Combobox'">
    <Combobox.Input data-testid="control" class="moving-text-control" />
    <Combobox.Portal :keep-mounted>
      <Combobox.Positioner data-testid="positioner">
        <Combobox.Popup class="moving-text-popup">
          <Combobox.List>
            <Combobox.Item v-for="item in items" :key="item" :value="item" class="moving-text-item">
              <span class="moving-text">{{ item }}</span>
            </Combobox.Item>
          </Combobox.List>
        </Combobox.Popup>
      </Combobox.Positioner>
    </Combobox.Portal>
  </Combobox.Root>
  <Popover.Root v-else>
    <Popover.Trigger data-testid="control" class="moving-text-control moving-text-low">
      Open
    </Popover.Trigger>
    <Popover.Portal>
      <Popover.Positioner data-testid="positioner" v-bind="positioner">
        <Popover.Popup v-slot="{ state }" class="moving-text-popup">
          <p class="moving-text" :class="{ 'moving-text-moved': state.side === 'top' }">Text</p>
          <div data-testid="limited" class="moving-text-limited">Text</div>
        </Popover.Popup>
      </Popover.Positioner>
    </Popover.Portal>
  </Popover.Root>
</template>

<style>
.moving-text-control {
  position: fixed;
  top: 200px;
  left: 20px;
  width: 200px;
}
.moving-text-low {
  top: auto;
  bottom: 10px;
}
.moving-text-popup {
  container-type: inline-size;
  width: var(--anchor-width);
  overflow: hidden;
}
.moving-text {
  display: block;
  width: 500px;
  transition: transform 100s linear;
}
.moving-text-moved,
.moving-text-item[data-highlighted] .moving-text {
  transform: translateX(calc(100cqi - 100%));
}
.moving-text-limited {
  max-height: var(--available-height);
  transition: all 100s linear;
}
</style>

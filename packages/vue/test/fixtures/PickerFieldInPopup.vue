<script setup lang="ts">
import { DateField } from '../../src/date-field';
import { DatePicker } from '../../src/date-picker';
import { Popover } from '../../src/popover';
import TestField from './TestField.vue';

type Props = Record<string, unknown>;

// A date picker whose field is in its popup.
defineProps<{ root: Props; fieldRoot: Props }>();
</script>

<template>
  <TestField :field="fieldRoot">
    <DatePicker.Root v-bind="root">
      <DatePicker.Trigger data-testid="trigger">Choose</DatePicker.Trigger>
      <Popover.Portal>
        <DatePicker.Positioner>
          <DatePicker.Popup data-testid="popup" aria-label="Choose a date">
            <DatePicker.Field><DateField.Input /></DatePicker.Field>
          </DatePicker.Popup>
        </DatePicker.Positioner>
      </Popover.Portal>
    </DatePicker.Root>
  </TestField>
  <input id="before" aria-label="Before" />
</template>

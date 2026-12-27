<script setup lang="ts">
import { DateField } from '../../src/date-field';
import { DatePicker } from '../../src/date-picker';
import { Dialog } from '../../src/dialog';
import { Popover } from '../../src/popover';
import PickerCalendarGrid from './PickerCalendarGrid.vue';
import TestField from './TestField.vue';

type Props = Record<string, unknown>;

// A date picker in a dialog. `outerField` puts the dialog in a `Field.Root`, and `fieldRoot` the
// picker. The trigger of the picker is in its field.
defineProps<{ root: Props; outerField: Props; fieldRoot: Props }>();
</script>

<template>
  <TestField :field="outerField">
    <Dialog.Root default-open>
      <Dialog.Portal>
        <Dialog.Popup aria-label="Trip" style="position: relative; z-index: 1">
          <TestField :field="fieldRoot">
            <DatePicker.Root v-bind="root">
              <DatePicker.Field>
                <DateField.Input />
                <DatePicker.Trigger data-testid="trigger">Choose</DatePicker.Trigger>
              </DatePicker.Field>
              <Popover.Portal>
                <DatePicker.Positioner>
                  <DatePicker.Popup data-testid="popup" aria-label="Choose a date">
                    <DatePicker.Calendar><PickerCalendarGrid /></DatePicker.Calendar>
                  </DatePicker.Popup>
                </DatePicker.Positioner>
              </Popover.Portal>
            </DatePicker.Root>
          </TestField>
          <button id="outside">Save</button>
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  </TestField>
</template>

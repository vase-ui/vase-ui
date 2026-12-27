<script setup lang="ts">
import type { PropType } from 'vue';
import { Checkbox } from '../../src/checkbox';
import { CheckboxGroup } from '../../src/checkbox-group';
import { Combobox } from '../../src/combobox';
import { DateField } from '../../src/date-field';
import { Field } from '../../src/field';
import { Input } from '../../src/input';
import { NumberField } from '../../src/number-field';
import { OTPField } from '../../src/otp-field';
import { RadioGroup } from '../../src/radio-group';
import { Select } from '../../src/select';
import { Slider } from '../../src/slider';
import { Switch } from '../../src/switch';

type ControlKind =
  | 'checkbox'
  | 'switch'
  | 'input'
  | 'number-field'
  | 'combobox'
  | 'combobox-trigger'
  | 'select'
  | 'radio-group'
  | 'checkbox-group'
  | 'slider'
  | 'otp-field'
  | 'date-field';

// A field with a `<span>` as its label, which names the control by `aria-labelledby`. The heading
// is outside the field.
defineProps({
  control: { type: String as PropType<ControlKind>, required: true },
  attrs: Object as PropType<Record<string, unknown>>,
});
</script>

<template>
  <h2 id="heading">Disks</h2>
  <Field.Root>
    <Field.Label>
      <template #element="{ props, elementRef }">
        <span v-bind="props" :ref="elementRef">Storage</span>
      </template>
    </Field.Label>
    <Checkbox v-if="control === 'checkbox'" v-bind="attrs" />
    <Switch v-else-if="control === 'switch'" v-bind="attrs" />
    <Input v-else-if="control === 'input'" class="Control" v-bind="attrs" />
    <NumberField.Root v-else-if="control === 'number-field'">
      <NumberField.Input class="Control" v-bind="attrs" />
    </NumberField.Root>
    <Combobox.Root v-else-if="control === 'combobox'" :items="['a']">
      <Combobox.Input class="Control" v-bind="attrs" />
    </Combobox.Root>
    <Combobox.Root v-else-if="control === 'combobox-trigger'" :items="['a']" default-open>
      <Combobox.Trigger class="Control" v-bind="attrs">Pick</Combobox.Trigger>
      <Combobox.Portal>
        <Combobox.Positioner>
          <Combobox.Popup><Combobox.Input aria-label="Search" /></Combobox.Popup>
        </Combobox.Positioner>
      </Combobox.Portal>
    </Combobox.Root>
    <Select.Root v-else-if="control === 'select'">
      <Select.Trigger class="Control" v-bind="attrs"
        ><Select.Value placeholder="Pick"
      /></Select.Trigger>
    </Select.Root>
    <RadioGroup v-else-if="control === 'radio-group'" class="Control" v-bind="attrs" />
    <CheckboxGroup v-else-if="control === 'checkbox-group'" class="Control" v-bind="attrs" />
    <Slider.Root v-else-if="control === 'slider'" class="Control" v-bind="attrs">
      <Slider.Control><Slider.Thumb /></Slider.Control>
    </Slider.Root>
    <OTPField.Root v-else-if="control === 'otp-field'" class="Control" :length="1" v-bind="attrs">
      <OTPField.Input />
    </OTPField.Root>
    <DateField.Root v-else class="Control" v-bind="attrs"><DateField.Input /></DateField.Root>
  </Field.Root>
</template>

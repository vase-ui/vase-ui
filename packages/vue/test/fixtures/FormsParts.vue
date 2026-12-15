<script setup lang="ts">
import { useTemplateRef } from 'vue';
import { Button } from '../../../../docs/demos/handbook-forms/components/button';
import { CheckboxGroup } from '../../../../docs/demos/handbook-forms/components/checkbox-group';
import * as Fieldset from '../../../../docs/demos/handbook-forms/components/fieldset';
import { RadioGroup } from '../../../../docs/demos/handbook-forms/components/radio-group';
import * as Slider from '../../../../docs/demos/handbook-forms/components/slider';

const slider = useTemplateRef('slider');
const radios = useTemplateRef('radios');
const checkboxes = useTemplateRef('checkboxes');
defineExpose({ slider, radios, checkboxes });
</script>

<template>
  <Fieldset.Root ref="slider">
    <template #element="{ props, elementRef }">
      <Slider.Root v-bind="props" :ref="elementRef" data-testid="slider" />
    </template>
  </Fieldset.Root>
  <Fieldset.Root ref="radios">
    <template #element="{ props, elementRef }">
      <RadioGroup v-bind="props" :ref="elementRef" data-testid="radios" />
    </template>
  </Fieldset.Root>
  <Fieldset.Root ref="checkboxes">
    <template #element="{ props, elementRef }">
      <CheckboxGroup v-bind="props" :ref="elementRef" data-testid="checkboxes" />
    </template>
  </Fieldset.Root>
  <Button part="action">Save</Button>
</template>

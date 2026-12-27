<script setup lang="ts">
import type { PropType } from 'vue';
import { Checkbox } from '../../src/checkbox';
import { Field } from '../../src/field';
import { Switch } from '../../src/switch';

// A field with a `<span>` as its label, which names the control by `aria-labelledby`.
defineProps({
  control: { type: String as PropType<'checkbox' | 'switch'>, required: true },
  attrs: Object as PropType<Record<string, unknown>>,
});
</script>

<template>
  <Field.Root>
    <Field.Label>
      <template #element="{ props, elementRef }">
        <span v-bind="props" :ref="elementRef">Storage</span>
      </template>
    </Field.Label>
    <Checkbox v-if="control === 'checkbox'" v-bind="attrs" />
    <Switch v-else v-bind="attrs" />
  </Field.Root>
</template>

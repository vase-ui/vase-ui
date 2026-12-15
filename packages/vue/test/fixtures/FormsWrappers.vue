<script setup lang="ts">
import * as Combobox from '../../../../docs/demos/handbook-forms/components/combobox';
import * as Field from '../../../../docs/demos/handbook-forms/components/field';
import Hero from '../../../../docs/demos/handbook-forms/hero/tailwind/index.vue';

defineProps<{ scene?: { withElementSlot: boolean }; clearAndEmpty?: boolean }>();
</script>

<template>
  <Field.Root v-if="scene">
    <Field.Description data-testid="description">
      <template v-if="scene.withElementSlot" #element="{ props, elementRef }">
        <span v-bind="props" :ref="elementRef">custom</span>
      </template>
      <template v-else #default>plain</template>
    </Field.Description>
  </Field.Root>
  <Combobox.Root v-else-if="clearAndEmpty" :items="[]">
    <Combobox.Clear keep-mounted>
      <template #element="{ props, elementRef }">
        <button v-bind="props" :ref="elementRef" data-testid="clear" />
      </template>
    </Combobox.Clear>
    <Combobox.Empty>
      <template #element="{ props, elementRef }">
        <div v-bind="props" :ref="elementRef" data-testid="empty" />
      </template>
    </Combobox.Empty>
  </Combobox.Root>
  <div v-else data-demo="tailwind"><Hero /></div>
</template>

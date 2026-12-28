<script setup lang="ts">
import type { PropType } from 'vue';
import { Button } from '../../src/button';
import { Fieldset } from '../../src/fieldset';

// A native fieldset around a `Fieldset.Root` that renders a `<div>`.
defineProps({
  scene: {
    type: Object as PropType<{ fieldset: boolean; root: boolean; shown: boolean }>,
    required: true,
  },
});
</script>

<template>
  <fieldset :disabled="scene.fieldset">
    <Fieldset.Root :disabled="scene.root">
      <template #element="{ props, elementRef }">
        <div v-bind="props" :ref="elementRef">
          <KeepAlive><Button v-if="scene.shown">Save</Button></KeepAlive>
        </div>
      </template>
    </Fieldset.Root>
  </fieldset>
</template>

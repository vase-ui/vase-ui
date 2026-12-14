<script setup lang="ts">
import { Field } from '../../src/field';
import { Slider } from '../../src/slider';
import PendingBranch from './PendingBranch.vue';

defineProps<{ scene: { pending: boolean } }>();
</script>

<template>
  <Field.Root>
    <PendingBranch v-if="scene.pending">
      <Field.Label id="old">Volume</Field.Label>
    </PendingBranch>
    <Slider.Root :default-value="20">
      <Slider.Thumb />
    </Slider.Root>
  </Field.Root>
</template>

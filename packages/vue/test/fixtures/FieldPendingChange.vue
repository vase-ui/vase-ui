<script setup lang="ts">
import { Field } from '../../src/field';
import { Input } from '../../src/input';
import MeasureHookWait from './MeasureHookWait.vue';

defineProps<{
  scene: { pending: boolean; value: string };
  gate: Promise<void>;
}>();
</script>

<template>
  <Field.Root v-slot="{ value }" validation-mode="change">
    <output>{{ value }}</output>
    <Field.Label>Name</Field.Label>
    <Suspense>
      <div v-if="scene.pending">
        <Input id="second" :model-value="scene.value" />
        <MeasureHookWait :gate />
      </div>
      <Input v-else id="first" default-value="first" />
    </Suspense>
  </Field.Root>
</template>

<script setup lang="ts">
import { Field } from '../../src/field';
import { Input } from '../../src/input';
import PendingBranch from './PendingBranch.vue';

defineProps<{ scene: { pending: boolean; value: string; live?: boolean } }>();
</script>

<template>
  <Field.Root v-slot="{ value, initialValue }" validation-mode="change">
    <output>{{ value }} / {{ initialValue }}</output>
    <PendingBranch v-if="scene.pending">
      <Input :model-value="scene.value" />
    </PendingBranch>
    <Input v-if="scene.live" default-value="fresh" />
  </Field.Root>
</template>

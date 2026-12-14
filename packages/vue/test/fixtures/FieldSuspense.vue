<script setup lang="ts">
import { Field } from '../../src/field';
import { Input } from '../../src/input';
import PendingBranch from './PendingBranch.vue';

defineProps<{ scene: { pending: boolean } }>();
</script>

<template>
  <Field.Root invalid>
    <PendingBranch v-if="scene.pending">
      <Field.Description id="hint">Full name</Field.Description>
      <Field.Error id="error">Required</Field.Error>
    </PendingBranch>
    <Input />
  </Field.Root>
</template>

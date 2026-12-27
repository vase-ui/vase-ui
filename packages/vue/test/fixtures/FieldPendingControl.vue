<script setup lang="ts">
import { Field } from '../../src/field';
import { Input } from '../../src/input';
import PendingBranch from './PendingBranch.vue';

defineProps<{ scene: { pending: boolean } }>();
</script>

<template>
  <Field.Root>
    <PendingBranch v-if="scene.pending">
      <Input id="old" />
      <Field.Label>Name</Field.Label>
    </PendingBranch>
    <Field.Label v-else>Name</Field.Label>
  </Field.Root>
</template>

<script setup lang="ts">
import { Field } from '../../src/field';
import { Input } from '../../src/input';
import PendingBranch from './PendingBranch.vue';

defineProps<{ scene: { pending: boolean } }>();
</script>

<template>
  <Field.Root>
    <PendingBranch v-if="scene.pending">
      <Input id="old" default-value="old" />
    </PendingBranch>
    <Field.Label>Name</Field.Label>
  </Field.Root>
  <Field.Root>
    <Field.Item>
      <PendingBranch v-if="scene.pending">
        <Input id="item" />
      </PendingBranch>
      <Field.Label>Item</Field.Label>
    </Field.Item>
  </Field.Root>
</template>

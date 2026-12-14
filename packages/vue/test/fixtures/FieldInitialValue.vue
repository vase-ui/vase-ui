<script setup lang="ts">
import { Field } from '../../src/field';
import { Input } from '../../src/input';
import PendingBranch from './PendingBranch.vue';

defineProps<{ scene: { pending: boolean } }>();
</script>

<template>
  <Field.Root class="field">
    <PendingBranch v-if="scene.pending">
      <Input id="old" default-value="old" />
    </PendingBranch>
    <Input v-else default-value="fresh" />
  </Field.Root>
</template>

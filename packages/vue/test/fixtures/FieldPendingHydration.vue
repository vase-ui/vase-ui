<script setup lang="ts">
import { Field } from '../../src/field';
import { Input } from '../../src/input';
import PendingBranch from './PendingBranch.vue';

const props = defineProps<{
  item: boolean;
  scene: { replace: boolean };
  gate?: Promise<void>;
}>();
const gate = props.gate ?? Promise.resolve();
</script>

<template>
  <Field.Root>
    <component :is="item ? Field.Item : 'div'">
      <Field.Label v-if="scene.replace">Full name</Field.Label>
      <Field.Label v-else>Name</Field.Label>
      <PendingBranch :gate>
        <Input id="own" />
      </PendingBranch>
    </component>
  </Field.Root>
</template>

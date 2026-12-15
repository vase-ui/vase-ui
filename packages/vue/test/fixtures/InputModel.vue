<script setup lang="ts">
import { Field } from '@vase-ui/vue/field';
import { Input } from '@vase-ui/vue/input';

defineProps<{ scene: { value?: string; hint: string }; updates: (value: string) => void }>();
</script>

<template>
  <form>
    <Field.Root>
      <Input
        :model-value="scene.value"
        default-value="reset"
        :placeholder="scene.hint"
        @update:model-value="updates"
      />
    </Field.Root>
  </form>
</template>

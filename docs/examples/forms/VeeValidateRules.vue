<script setup lang="ts">
import { useField, useForm } from 'vee-validate';
import { Field } from '@vase-ui/vue/field';
import { Input } from '@vase-ui/vue/input';

const form = useForm({ initialValues: { username: '' } });

function validateUsername(value: unknown) {
  if (typeof value !== 'string' || value === '') {
    return 'This is a required field.';
  }
  if (value.length < 2) {
    return 'Too short';
  }
  return true;
}

const { value, meta, errorMessage, handleChange, handleBlur } = useField<string>(
  'username',
  validateUsername,
  { form },
);
</script>

<template>
  <Field.Root name="username" :invalid="!!errorMessage" :touched="meta.touched" :dirty="meta.dirty">
    <Field.Label>Username</Field.Label>
    <Input
      :model-value="value"
      @update:model-value="handleChange"
      @blur="handleBlur($event, true)"
    />
    <Field.Error>{{ errorMessage }}</Field.Error>
  </Field.Root>
</template>

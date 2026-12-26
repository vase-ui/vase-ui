<script setup lang="ts">
import { ref } from 'vue';
import { DateField } from '@vase-ui/vue/date-field';

const dueDate = ref<Temporal.PlainDate | null>(Temporal.PlainDate.from('2026-11-14'));

async function save(committed: Temporal.PlainDate | null) {
  await fetch('/api/due-date', { method: 'PUT', body: JSON.stringify(committed) });
}
</script>

<template>
  <DateField.Root v-model="dueDate" aria-label="Due date" @value-committed="save">
    <DateField.Input />
  </DateField.Root>
</template>

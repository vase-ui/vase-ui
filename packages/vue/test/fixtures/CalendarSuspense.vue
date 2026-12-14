<script setup lang="ts">
import { Calendar } from '../../src/calendar';
import PendingBranch from './PendingBranch.vue';

const today = Temporal.PlainDate.from('2026-11-18');
defineProps<{ scene: { pending: boolean } }>();
</script>

<template>
  <Calendar.Root :today="today">
    <Calendar.Months>
      <template #month="{ month }">
        <Calendar.Month :month="month">
          <PendingBranch v-if="scene.pending">
            <Calendar.Caption id="old" />
          </PendingBranch>
          <Calendar.Grid />
        </Calendar.Month>
      </template>
    </Calendar.Months>
  </Calendar.Root>
</template>

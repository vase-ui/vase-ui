<script setup lang="ts">
import type { TimeGroup, TimeRun } from '../../../scripts/docs/benchmarksReport.ts';
import { data } from '../../benchmarks.data.ts';
import { engineHeading, setupHeading } from './benchmarksFormat.ts';
import BenchmarksTimeTable from './BenchmarksTimeTable.vue';

const props = defineProps<{
  group: TimeGroup;
}>();

function headingOf(run: TimeRun): string {
  return `${setupHeading(run.setup)}: ${engineHeading(run)}`;
}

const tables = data.timeTables
  .filter((table) => table.group === props.group && data.comparisonSetups.includes(table.run.setup))
  .map((table) => ({ table, heading: headingOf(table.run) }));
</script>

<template>
  <p v-if="tables.length === 0">Not measured yet.</p>
  <template v-for="{ table, heading } in tables" :key="heading">
    <h5>{{ heading }}</h5>
    <BenchmarksTimeTable :table="table" :label="heading" />
  </template>
</template>

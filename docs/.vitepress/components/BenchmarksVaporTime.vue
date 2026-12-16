<script setup lang="ts">
import type { TimeTable } from '../../../scripts/docs/benchmarksReport.ts';
import { data } from '../../benchmarks.data.ts';
import { engineHeading } from './benchmarksFormat.ts';
import BenchmarksTimeTable from './BenchmarksTimeTable.vue';

/** One table of each engine for the libraries in the Vapor app, with the rows of each group. */
const tables = [...new Set(data.timeTables.map((table) => table.run.engine))].flatMap((engine) => {
  const groups = data.timeTables.filter(
    (table) => table.run.engine === engine && table.run.setup === 'vapor',
  );
  const [first] = groups;
  if (first === undefined) {
    return [];
  }
  const table: TimeTable = { ...first, rows: groups.flatMap((group) => group.rows) };
  return [{ heading: engineHeading(first.run), table }];
});
</script>

<template>
  <p v-if="tables.length === 0">The render times are not measured yet.</p>
  <template v-for="{ heading, table } in tables" :key="heading">
    <h5>{{ heading }}</h5>
    <BenchmarksTimeTable
      :table="table"
      :label="`Libraries in a Vapor app: ${heading}`"
      row-name="title"
    />
  </template>
</template>

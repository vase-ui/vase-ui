<script setup lang="ts">
import type { TimeTable } from '../../../scripts/docs/benchmarksReport.ts';
import { columnName, timeCellText } from './benchmarksFormat.ts';
import BenchmarksNoteLink from './BenchmarksNoteLink.vue';
import ScrollBox from './ScrollBox.vue';

const props = defineProps<{
  table: TimeTable;
  /** The accessible name of the table. */
  label: string;
  /** `title`: each row names its scenario and its measure, for a table of all measures. */
  rowName?: 'label' | 'title';
}>();

const rows = props.table.rows.map((row) => ({
  metric: row.metric,
  label: row[props.rowName ?? 'label'],
  texts: props.table.columns.map((column) => ({
    column,
    ...timeCellText(row.cells[column], row.unit),
  })),
}));
</script>

<template>
  <ScrollBox :label="label">
    <table>
      <thead>
        <tr>
          <th scope="col">Measure</th>
          <th v-for="column in table.columns" :key="column" scope="col">
            {{ columnName(column, table.run.setup) }}
          </th>
        </tr>
      </thead>
      <tbody>
        <tr v-for="row in rows" :key="row.metric">
          <th scope="row">{{ row.label }}</th>
          <td v-for="text in row.texts" :key="text.column">
            <strong>{{ text.first }}</strong>
            <template v-for="(line, index) in text.lines" :key="line"
              ><br />{{ line
              }}<BenchmarksNoteLink
                v-if="text.note && index === text.lines.length - 1"
                :note="text.note"
            /></template>
          </td>
        </tr>
      </tbody>
    </table>
  </ScrollBox>
</template>

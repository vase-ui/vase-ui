<script setup lang="ts">
import ScrollBox from './ScrollBox.vue';

defineProps<{
  /** The accessible name of the table. */
  label: string;
  /** The head of the first column, which names the rows. */
  rowHeading: string;
  columns: string[];
  /** Each cell has a first line, in bold, and the lines below it. */
  rows: { key: string; name: string; cells: { first: string; lines: string[] }[] }[];
}>();
</script>

<template>
  <ScrollBox :label="label">
    <table>
      <thead>
        <tr>
          <th scope="col">{{ rowHeading }}</th>
          <th v-for="column in columns" :key="column" scope="col">{{ column }}</th>
        </tr>
      </thead>
      <tbody>
        <tr v-for="row in rows" :key="row.key">
          <th scope="row">{{ row.name }}</th>
          <td v-for="(cell, index) in row.cells" :key="index">
            <strong>{{ cell.first }}</strong>
            <template v-for="line in cell.lines" :key="line"><br />{{ line }}</template>
          </td>
        </tr>
      </tbody>
    </table>
  </ScrollBox>
</template>

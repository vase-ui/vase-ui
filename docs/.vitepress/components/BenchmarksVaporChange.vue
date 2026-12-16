<script setup lang="ts">
import type {
  ChangeBaseline,
  ChangeSetup,
  SizeUnit,
} from '../../../scripts/docs/benchmarksReport.ts';
import { data } from '../../benchmarks.data.ts';
import {
  engineHeading,
  formatInterval,
  formatRatio,
  setupHeading,
  sizeCellText,
  timeCellText,
  verdictText,
} from './benchmarksFormat.ts';
import BenchmarksTextTable from './BenchmarksTextTable.vue';

const SETUPS: ChangeSetup[] = ['vdom', 'vdom-3.6', 'vapor'];
const BASELINES: ChangeBaseline[] = ['vdom', 'vdom-3.6'];
const OTHER_UNITS = { raw: 'Raw bytes', brotli: 'Brotli bytes' } as const;

const columns = [
  ...SETUPS.map(setupHeading),
  ...BASELINES.map((baseline) => `Vapor app over ${setupHeading(baseline)}`),
];

function sizeRows(unit: SizeUnit) {
  return data.vaporChange.size.map((row) => ({
    key: row.scenario,
    name: row.label,
    cells: [
      ...SETUPS.map((setup) => ({ first: sizeCellText(row.cells[setup], unit), lines: [] })),
      ...BASELINES.map((baseline) => {
        const ratio = row.ratios[baseline];
        return { first: ratio === undefined ? 'No ratio' : formatRatio(ratio[unit]), lines: [] };
      }),
    ],
  }));
}

const timeTables = data.vaporChange.time.map((table) => ({
  heading: engineHeading(table),
  rows: table.rows.map((row) => ({
    key: row.metric,
    name: row.title,
    cells: [
      ...SETUPS.map((setup) => timeCellText(row.cells[setup], row.unit)),
      ...BASELINES.map((baseline) => {
        const comparison = row.comparisons[baseline];
        return comparison === undefined
          ? { first: 'No ratio', lines: [] }
          : {
              first: formatRatio(comparison.ratio),
              lines: [formatInterval(comparison.interval), verdictText(comparison, row.unit)],
            };
      }),
    ],
  })),
}));
</script>

<template>
  <h5>Size</h5>
  <BenchmarksTextTable
    label="Vase UI before and after Vapor: gzip bytes"
    row-heading="App"
    :columns="columns"
    :rows="sizeRows('gzip')"
  />
  <details v-for="(unitName, unit) in OTHER_UNITS" :key="unit">
    <summary>{{ unitName }}</summary>
    <BenchmarksTextTable
      :label="`Vase UI before and after Vapor: ${unitName.toLowerCase()}`"
      row-heading="App"
      :columns="columns"
      :rows="sizeRows(unit)"
    />
  </details>
  <p v-if="timeTables.length === 0">The render times are not measured yet.</p>
  <template v-for="table in timeTables" :key="table.heading">
    <h5>{{ table.heading }}</h5>
    <BenchmarksTextTable
      :label="`Vase UI before and after Vapor: ${table.heading}`"
      row-heading="Measure"
      :columns="columns"
      :rows="table.rows"
    />
  </template>
</template>

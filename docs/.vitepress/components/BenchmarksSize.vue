<script setup lang="ts">
import type { TableSetup } from '../../../scripts/docs/benchmarksReport.ts';
import { data } from '../../benchmarks.data.ts';
import { setupHeading } from './benchmarksFormat.ts';
import BenchmarksSizeTable from './BenchmarksSizeTable.vue';

const props = defineProps<{
  /** `app`: the bytes of each app. `added`: each app minus the empty app of its setup. */
  measure: 'app' | 'added';
  /** The setup of the table. With no setup, the setups of the comparison of the libraries. */
  setup?: TableSetup;
}>();

const tables = data.sizeTables.filter((table) =>
  props.setup === undefined
    ? data.comparisonSetups.includes(table.setup)
    : table.setup === props.setup,
);

const UNIT_NAMES = { raw: 'Raw bytes', brotli: 'Brotli bytes' } as const;
</script>

<template>
  <template v-for="table in tables" :key="table.setup">
    <h5>{{ setupHeading(table.setup) }}</h5>
    <BenchmarksSizeTable
      :table="table"
      :measure="measure"
      unit="gzip"
      :label="`${setupHeading(table.setup)}: gzip bytes`"
    />
    <details v-for="(unitName, unit) in UNIT_NAMES" :key="unit">
      <summary>{{ unitName }}</summary>
      <BenchmarksSizeTable
        :table="table"
        :measure="measure"
        :unit="unit"
        :label="`${setupHeading(table.setup)}: ${unitName.toLowerCase()}`"
      />
    </details>
  </template>
</template>

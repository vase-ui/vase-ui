<script setup vapor lang="ts">
import { CSPProvider } from '../../src/csp-provider';
import { Tabs } from '../../src/tabs';
import { defineVaporAsyncComponent } from './defineVaporAsyncComponent';

defineProps<{
  root: { modelValue: number };
  listStyle: string;
  tabs: { value: number; style: string }[];
}>();
const AsyncIndicator = defineVaporAsyncComponent(() => Promise.resolve(Tabs.Indicator));
</script>

<template>
  <CSPProvider>
    <div>
      <Tabs.Root v-bind="root">
        <Tabs.List data-testid="list" :style="listStyle">
          <Tabs.Tab v-for="tab in tabs" :key="tab.value" :value="tab.value" :style="tab.style">
            {{ tab.value }}
          </Tabs.Tab>
          <AsyncIndicator class="Indicator" data-testid="indicator-1" />
        </Tabs.List>
      </Tabs.Root>
    </div>
  </CSPProvider>
</template>

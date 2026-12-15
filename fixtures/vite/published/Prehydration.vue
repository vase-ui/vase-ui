<script setup vapor lang="ts">
import { Tabs } from '@vase-ui/vue/tabs';
</script>

<template>
  <Tabs.Root default-value="a">
    <Tabs.List>
      <Tabs.Tab value="a" style="width: 80px">A</Tabs.Tab>
      <Tabs.Tab value="b" style="width: 120px">B</Tabs.Tab>
      <Tabs.Indicator render-before-hydration data-testid="indicator" />
    </Tabs.List>
  </Tabs.Root>
</template>

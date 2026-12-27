<script setup lang="ts">
import { Tabs } from '../../src/tabs';

// The first tab is a `<div>` with a text input and a button in it. The click of the button does not
// reach the tab.
defineProps<{ onPress?: () => void }>();
</script>

<template>
  <Tabs.Root default-value="b">
    <Tabs.List>
      <Tabs.Tab value="a" as="div">
        a
        <input aria-label="Name" value="abc" />
        <button type="button" @click.stop="onPress?.()">Close</button>
      </Tabs.Tab>
      <Tabs.Tab value="b">b</Tabs.Tab>
    </Tabs.List>
  </Tabs.Root>
</template>

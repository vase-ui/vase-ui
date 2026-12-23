<script setup lang="ts">
import { Resizable } from '../../src/resizable';
import { defineFixtureAsyncComponent } from './defineVaporAsyncComponent';

const LatePanel = defineFixtureAsyncComponent(() => Promise.resolve(Resizable.Panel));
defineProps<{ root?: Record<string, unknown> }>();
</script>

<template>
  <div style="width: 400px; height: 100px">
    <Resizable.Root style="height: 100%" v-bind="root">
      <Resizable.Panel id="a" />
      <Resizable.Handle aria-label="Resize a" />
      <Resizable.Panel id="b" />
      <LatePanel id="late" />
    </Resizable.Root>
  </div>
</template>

<script setup lang="ts">
import { Resizable } from '../../src/resizable';
import { defineFixtureAsyncComponent } from './defineVaporAsyncComponent';

const LatePanel = defineFixtureAsyncComponent(() => Promise.resolve(Resizable.Panel));
</script>

<template>
  <div style="width: 400px; height: 100px">
    <Resizable.Root style="height: 100%">
      <Resizable.Panel id="a" />
      <Resizable.Handle aria-label="Resize a" />
      <Resizable.Panel id="b" />
      <LatePanel id="late" />
    </Resizable.Root>
  </div>
</template>

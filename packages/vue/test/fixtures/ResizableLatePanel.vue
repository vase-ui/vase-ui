<script setup lang="ts">
import { Resizable } from '../../src/resizable';
import ResizableAsyncPanel from './ResizableAsyncPanel.vue';
import { defineVaporAsyncComponent } from './defineVaporAsyncComponent';

const props = defineProps({ vapor: Boolean });
const LatePanel = props.vapor && defineVaporAsyncComponent(() => Promise.resolve(Resizable.Panel));
</script>

<template>
  <div style="width: 400px; height: 100px">
    <Resizable.Root style="height: 100%">
      <Resizable.Panel id="a" />
      <Resizable.Handle aria-label="Resize a" />
      <Resizable.Panel id="b" />
      <LatePanel v-if="LatePanel" id="late" />
      <Suspense v-else>
        <ResizableAsyncPanel />
      </Suspense>
    </Resizable.Root>
  </div>
</template>

<script setup vapor lang="ts">
import type { PropType } from 'vue';
import { Dialog } from '../../src/dialog';
import { defineVaporAsyncComponent } from './defineVaporAsyncComponent';
import VaporGreeting from './VaporGreeting.vue';

const props = defineProps({
  loaded: { type: Object as PropType<Promise<void>>, required: true },
});
const Greeting = defineVaporAsyncComponent(async () => {
  await props.loaded;
  return VaporGreeting;
});
</script>

<template>
  <Dialog.Root default-open>
    <Dialog.Portal>
      <Dialog.Popup data-testid="popup">
        <Greeting />
      </Dialog.Popup>
    </Dialog.Portal>
  </Dialog.Root>
</template>

<script setup lang="ts">
import type { PropType } from 'vue';
import { Dialog } from '../../src/dialog';
import AsyncContent from './AsyncContent.vue';

// An open dialog in a `<Suspense>`, with an async component in its popup. The component loads when
// `loaded` resolves.
defineProps({
  loaded: { type: Object as PropType<Promise<void>>, required: true },
});
</script>

<template>
  <Suspense>
    <Dialog.Root default-open>
      <Dialog.Portal>
        <Dialog.Popup data-testid="popup">
          <AsyncContent :gate="loaded">Greetings</AsyncContent>
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
    <template #fallback>Loading</template>
  </Suspense>
</template>

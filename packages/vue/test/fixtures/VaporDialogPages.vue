<script setup vapor lang="ts">
import type { PropType } from 'vue';
import { Dialog } from '../../src/dialog';
import DialogPage from './DialogPage.vue';
import { defineVaporAsyncComponent } from './defineVaporAsyncComponent';

defineProps({
  handle: { type: Object as PropType<InstanceType<typeof Dialog.Handle>>, required: true },
  scene: { type: Object as PropType<{ page: string }>, required: true },
});
const NextPage = defineVaporAsyncComponent(() => Promise.resolve(DialogPage));
</script>

<template>
  <Dialog.Trigger :handle>Open</Dialog.Trigger>
  <DialogPage v-if="scene.page === 'a'" name="a" :handle />
  <NextPage v-else :name="scene.page" :handle />
</template>

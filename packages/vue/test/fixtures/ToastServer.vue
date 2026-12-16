<script setup lang="ts">
import { Toast } from '../../src/toast';
import ToastServerLabels from './ToastServerLabels.vue';
import ToastServerList from './ToastServerList.vue';

defineProps<{ portal?: boolean; custom?: boolean; functionTitle?: boolean }>();
</script>

<template>
  <Toast.Provider>
    <Toast.Portal v-if="portal">
      <ToastServerList />
    </Toast.Portal>
    <ToastServerLabels v-else-if="custom" />
    <ToastServerList v-else :function-title="functionTitle" />
  </Toast.Provider>
</template>

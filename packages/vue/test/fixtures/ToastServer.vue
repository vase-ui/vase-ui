<script setup lang="ts">
import { Toast } from '../../src/toast';
import ToastServerList from './ToastServerList.vue';

defineProps<{ portal?: boolean; functionTitle?: boolean }>();
</script>

<template>
  <Toast.Provider>
    <Toast.Portal v-if="portal">
      <ToastServerList />
    </Toast.Portal>
    <ToastServerList v-else :function-title="functionTitle" />
  </Toast.Provider>
</template>

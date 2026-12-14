<script setup lang="ts">
import { Toast } from '../../src/toast';
import ToastSuspenseList from './ToastSuspenseList.vue';

defineProps<{ scene: { pending: boolean }; onRemove: () => void }>();
</script>

<template>
  <Toast.Provider>
    <ToastSuspenseList :scene :on-remove />
  </Toast.Provider>
</template>

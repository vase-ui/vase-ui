<script setup lang="ts">
import { Toast } from '@vase-ui/vue/toast';
import ToastButton from './ToastButton.vue';
import ToastList from './ToastList.vue';
</script>

<template>
  <Toast.Provider>
    <ToastButton />
    <Toast.Portal>
      <Toast.Viewport
        class="fixed h-(--toast-frontmost-height) focus-visible:min-h-4 focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-neutral-950 dark:focus-visible:outline-white top-[1rem] right-0 bottom-auto left-0 z-1 mx-auto w-[calc(100vw-2rem)] max-w-[22.5rem]"
        aria-label="Top notifications"
      >
        <ToastList />
      </Toast.Viewport>
    </Toast.Portal>
  </Toast.Provider>
</template>

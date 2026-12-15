<script setup lang="ts">
import { Toast } from '@vase-ui/vue/toast';
import Toasts from './Toasts.vue';

defineOptions({ inheritAttrs: false });
</script>

<template>
  <Toast.Provider :limit="1">
    <slot />
    <Toast.Portal>
      <Toast.Viewport
        class="fixed z-10 top-auto right-[1rem] bottom-[1rem] mx-auto flex w-[250px] sm:right-[2rem] sm:bottom-[2rem] sm:w-[360px]"
        v-bind="$attrs"
      >
        <Toasts />
      </Toast.Viewport>
    </Toast.Portal>
  </Toast.Provider>
</template>

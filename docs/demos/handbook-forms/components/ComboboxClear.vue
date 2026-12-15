<script setup lang="ts">
import { Combobox } from '@vase-ui/vue/combobox';

defineOptions({ inheritAttrs: false });
</script>

<template>
  <Combobox.Clear
    aria-label="Clear selection"
    class="combobox-clear flex h-full w-6 items-center justify-center border-0 bg-transparent p-0 text-neutral-950 dark:text-white"
    v-bind="$attrs"
  >
    <template v-if="$slots.element" #element="scope"
      ><slot name="element" v-bind="scope"
    /></template>
    <svg
      width="16"
      height="16"
      viewBox="0 0 16 16"
      style="display: block"
      fill="none"
      stroke="currentColor"
      stroke-linecap="square"
      stroke-linejoin="round"
    >
      <path d="m4.5 4.5 7 7m-7 0 7-7" />
    </svg>
  </Combobox.Clear>
</template>

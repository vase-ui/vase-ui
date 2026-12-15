<script setup lang="ts">
import { Combobox } from '@vase-ui/vue/combobox';

defineOptions({ inheritAttrs: false });
const hiddenClass = 'scale-95 opacity-0';
</script>

<template>
  <Transition :enter-from-class="hiddenClass" :leave-to-class="hiddenClass">
    <Combobox.Popup
      class="w-(--anchor-width) max-w-(--available-width) origin-(--transform-origin) border border-neutral-950 bg-white text-neutral-950 shadow-[0.25rem_0.25rem_0_rgb(0_0_0/12%)] transition-[scale,opacity] duration-100 dark:border-white dark:bg-neutral-950 dark:text-white dark:shadow-none"
      v-bind="$attrs"
    >
      <template v-if="$slots.element" #element="scope"
        ><slot name="element" v-bind="scope"
      /></template>
      <template #default="scope"><slot v-bind="scope" /></template>
    </Combobox.Popup>
  </Transition>
</template>

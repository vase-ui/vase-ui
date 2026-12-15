<script setup lang="ts">
import type { HTMLAttributes } from 'vue';
import { Combobox } from '@vase-ui/vue/combobox';

defineOptions({ inheritAttrs: false });
defineProps<{ class?: HTMLAttributes['class'] }>();
</script>

<template>
  <Combobox.Empty v-bind="$attrs">
    <template v-if="$slots.element" #element="scope"
      ><slot name="element" v-bind="scope"
    /></template>
    <div
      v-if="$slots.default"
      class="py-4 pr-4 pl-2 text-sm leading-4 text-neutral-500 dark:text-neutral-400"
      :class="$props.class"
    >
      <slot />
    </div>
  </Combobox.Empty>
</template>

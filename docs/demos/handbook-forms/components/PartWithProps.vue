<script setup lang="ts">
import { mergeProps, type Component } from 'vue';

defineOptions({ inheritAttrs: false });
defineProps<{ part: Component; defaults: Record<string, unknown> }>();
</script>

<template>
  <component :is="part" v-bind="mergeProps(defaults, $attrs)">
    <template v-for="(_, name) in $slots" #[name]="scope">
      <slot :name="name" v-bind="scope" />
    </template>
  </component>
</template>

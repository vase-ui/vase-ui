<script setup lang="ts">
import { mergeProps, type Component } from 'vue';
import { useElement } from '@vase-ui/vue/use-element';

defineOptions({ inheritAttrs: false });
defineProps<{ wrappedComponent: Component; defaults: Record<string, unknown> }>();
const { element, setElement } = useElement();
defineExpose({ element });
</script>

<template>
  <component :is="wrappedComponent" v-bind="mergeProps(defaults, $attrs)" :ref="setElement">
    <template v-for="(_, name) in $slots" #[name]="scope">
      <slot :name="name" v-bind="scope" />
    </template>
  </component>
</template>

<script setup lang="ts">
import type { Component } from 'vue';
import DemoFrame from '../../../../docs/.vitepress/components/DemoFrame.vue';
import { Field } from '../../src/field';

const props = defineProps<{ demo: Component; variant: string; disabled?: boolean }>();
const slot = props.variant === 'tailwind' ? 'tailwind' : 'default';
</script>

<template>
  <div class="Layout">
    <DemoFrame>
      <template #[slot]>
        <Field.Root v-if="disabled" disabled style="display: contents">
          <component :is="demo" disabled />
        </Field.Root>
        <component :is="demo" v-else />
      </template>
    </DemoFrame>
  </div>
</template>

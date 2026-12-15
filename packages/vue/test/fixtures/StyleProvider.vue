<script setup lang="ts">
import { CSPProvider } from '../../src/csp-provider';
import StyleTarget from './StyleTarget.vue';

defineProps<{ scene: { nonce: string; target: Element } }>();
</script>

<template>
  <CSPProvider :nonce="scene.nonce">
    <StyleTarget :target="scene.target" />
  </CSPProvider>
</template>

<script setup lang="ts">
import { watchPostEffect } from 'vue';

function vFocus(element: HTMLInputElement) {
  watchPostEffect(() => element.focus());
}
</script>

<template>
  <input v-focus />
</template>

<script setup lang="ts">
const icon: Record<string, string> = { 'aria-hidden': 'TRUE' };
</script>

<template>
  <details>
    <summary><span style="display: contents">Reason</span></summary>
    Disk full
  </details>
  <span v-bind="icon">Icon</span>
  <div style="content-visibility: hidden">Private</div>
</template>

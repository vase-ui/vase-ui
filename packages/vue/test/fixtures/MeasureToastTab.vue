<script setup lang="ts">
import { ref } from 'vue';

const keyboard = ref(false);
defineExpose({ keyboard });
</script>

<template>
  <input id="before" aria-label="Before" />
  <div id="vp" :tabindex="keyboard ? -1 : 0" @keydown.tab="keyboard = true">
    <div id="t" tabindex="0">
      <button id="button" :tabindex="keyboard ? undefined : -1">Button</button>
    </div>
  </div>
  <input id="after" aria-label="After" />
</template>

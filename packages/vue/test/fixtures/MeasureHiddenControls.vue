<script setup lang="ts">
defineProps<{ scene: { hidden: boolean } }>();
</script>

<template>
  <button v-show="!scene.hidden" id="shown">Shown</button>
  <button id="gone" :class="{ gone: scene.hidden }">Gone</button>
</template>

<style scoped>
.gone {
  display: none;
}
</style>

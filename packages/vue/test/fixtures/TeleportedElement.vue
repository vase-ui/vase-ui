<script setup lang="ts">
// A native element that `<Teleport>` moves to `to` when `scene.moved` is `true`.
defineProps<{ to: Element; scene: { moved: boolean } }>();
</script>

<template>
  <Teleport :to="to" :disabled="!scene.moved">
    <input />
  </Teleport>
</template>

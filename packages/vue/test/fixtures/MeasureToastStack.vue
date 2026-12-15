<script setup lang="ts">
defineProps<{ scene: { list: string[] } }>();
</script>

<template>
  <div class="vp">
    <TransitionGroup name="t">
      <div v-for="(id, index) in scene.list" :key="id" class="toast" :style="{ '--i': index }">
        {{ id }}
      </div>
    </TransitionGroup>
  </div>
</template>

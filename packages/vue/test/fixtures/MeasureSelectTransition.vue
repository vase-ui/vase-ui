<script setup lang="ts">
import MeasureSelectPopup from './MeasureSelectPopup.vue';

// The compiler cannot see v-show inside the child. Without persisted, the virtual DOM
// starts the appear transition twice. https://github.com/vuejs/core/issues/3727
defineProps<{
  scene: { open: boolean };
  record: (hook: string) => void;
  appear?: boolean;
  hidden?: boolean;
  oneUpdateLater?: boolean;
}>();
</script>

<template>
  <Transition
    name="pop"
    persisted
    :appear
    @before-enter="record('before-enter')"
    @after-enter="record('after-enter')"
    @before-leave="record('before-leave')"
    @after-leave="record('after-leave')"
  >
    <MeasureSelectPopup :open="scene.open" :hidden :one-update-later />
  </Transition>
</template>

<style>
.pop-enter-active,
.pop-leave-active {
  transition: opacity 100ms linear;
}
.pop-enter-from,
.pop-leave-to {
  opacity: 0;
}
</style>

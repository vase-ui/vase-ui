<script setup lang="ts">
/**
 * The content of a popup part in a component of its own. A render of the part then renders no
 * component of a `v-for` in the content.
 */
defineSlots<{ default?(): unknown }>();
</script>

<template>
  <slot />
</template>

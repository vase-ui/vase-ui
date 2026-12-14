<script setup vapor lang="ts">
import { hydrateOnInteraction } from 'vue';
import ButtonAsComponent from './ButtonAsComponent.vue';
import { defineVaporAsyncComponent } from './defineVaporAsyncComponent';

const LazyButton = defineVaporAsyncComponent({
  loader: () => Promise.resolve(ButtonAsComponent),
  hydrate: hydrateOnInteraction('focusin'),
});
</script>

<template>
  <input aria-label="Before" class="Before" />
  <LazyButton component="div" />
  <input aria-label="After" class="After" />
</template>

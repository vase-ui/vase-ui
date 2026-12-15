<script setup lang="ts">
import { hydrateOnInteraction } from 'vue';
import { defineFixtureAsyncComponent } from './defineVaporAsyncComponent';
import ButtonAsComponent from './ButtonAsComponent.vue';

// The loader gives the component at once, so the hydration waits only for the focus.
const LazyButton = defineFixtureAsyncComponent({
  loader: () => Promise.resolve(ButtonAsComponent),
  hydrate: hydrateOnInteraction('focusin'),
});
</script>

<template>
  <input aria-label="Before" class="Before" />
  <LazyButton component="div" />
  <input aria-label="After" class="After" />
</template>

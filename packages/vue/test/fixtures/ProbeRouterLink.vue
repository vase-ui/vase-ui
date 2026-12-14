<script setup lang="ts">
import { provide } from 'vue';
import {
  createMemoryHistory,
  createRouter,
  RouterLink,
  routeLocationKey,
  routerKey,
} from 'vue-router';

const router = createRouter({
  history: createMemoryHistory(),
  routes: [{ path: '/', component: { render: () => null } }],
});
provide(routerKey, router);
provide(routeLocationKey, router.currentRoute.value);
</script>

<template>
  <RouterLink to="/">Home</RouterLink>
</template>

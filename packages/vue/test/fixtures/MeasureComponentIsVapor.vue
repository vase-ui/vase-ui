<script setup vapor lang="ts">
import { provide, type PropType } from 'vue';
import {
  createMemoryHistory,
  createRouter,
  RouterLink,
  routeLocationKey,
  routerKey,
} from 'vue-router';
import VaporTargetWithElement from './VaporTargetWithElement.vue';

defineProps({
  is: { type: String as PropType<'h2' | 'router-link' | 'vapor'>, required: true },
  record: { type: Function as PropType<(value: unknown) => void>, default: () => {} },
});

// `RouterLink` reads the router from these keys. `app.use(router)` gives them in an app.
const router = createRouter({
  history: createMemoryHistory(),
  routes: [{ path: '/', component: { render: () => null } }],
});
provide(routerKey, router);
provide(routeLocationKey, router.currentRoute.value);

const components = { h2: 'h2', 'router-link': RouterLink, vapor: VaporTargetWithElement };
</script>

<template>
  <component
    :is="components[is]"
    :ref="record"
    v-bind="is === 'router-link' ? { to: '/' } : {}"
    data-probe=""
    >Text</component
  >
</template>

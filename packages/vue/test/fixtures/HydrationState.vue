<script setup lang="ts">
import { useIsHydrated, useIsHydrating } from '../../src/common/hydration';

const hydrated = useIsHydrated();
const hydrating = useIsHydrating();
</script>

<template>
  <span data-testid="hydrated">{{ hydrated ? 'yes' : 'no' }}</span>
  <span data-testid="hydrating">{{ hydrating ? 'yes' : 'no' }}</span>
</template>

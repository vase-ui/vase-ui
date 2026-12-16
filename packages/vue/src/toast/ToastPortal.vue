<script setup lang="ts">
import { provide } from 'vue';
import { usePortalTarget } from '../popup/portal';
import { toastPortalKey } from './provider';
import type { ToastPortalProps } from './types';

const props = withDefaults(defineProps<ToastPortalProps>(), {
  to: undefined,
  disabled: false,
  defer: false,
});
defineSlots<{ default?(): unknown }>();

const portal = usePortalTarget(props);
provide(toastPortalKey, () => ({
  to: portal.target.value,
  disabled: props.disabled,
  defer: props.defer,
}));
</script>

<template>
  <Teleport
    v-if="portal.rendered.value"
    :to="portal.target.value"
    :disabled="disabled"
    :defer="defer"
  >
    <slot />
  </Teleport>
</template>

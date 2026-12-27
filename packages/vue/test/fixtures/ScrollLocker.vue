<script setup lang="ts">
import type { PropType, Ref } from 'vue';
import { useScrollLock } from '../../src/popup/useScrollLock';

const props = defineProps({
  enabled: { type: Object as PropType<Ref<boolean>>, required: true },
  reference: { type: Object as PropType<Element>, required: true },
});
useScrollLock(props.enabled, () => props.reference);
</script>

<template>
  <i />
</template>

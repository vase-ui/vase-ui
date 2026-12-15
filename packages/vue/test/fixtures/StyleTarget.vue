<script setup lang="ts">
import { useStyleDisableScrollbar } from '../../src/common/styles';

const props = defineProps<{ target: Element }>();
useStyleDisableScrollbar(() => props.target);
</script>

<template>
  <div />
</template>

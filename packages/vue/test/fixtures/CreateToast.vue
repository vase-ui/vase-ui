<script setup lang="ts">
import { useToastManager } from '../../../../docs/demos/handbook-forms/components/toast';

const manager = useToastManager();
</script>

<template>
  <button type="button" @click="manager.add({ data: {} })">Create toast</button>
</template>

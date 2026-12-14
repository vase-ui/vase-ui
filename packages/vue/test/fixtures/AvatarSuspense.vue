<script setup lang="ts">
import { Avatar } from '../../src/avatar';
import PendingBranch from './PendingBranch.vue';

defineProps<{ scene: { pending: boolean; live?: boolean }; onLoad?: () => void }>();
const src = 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///ywAAAAAAQABAAACAUwAOw==';
</script>

<template>
  <Avatar.Root>
    <Avatar.Image v-if="scene.live" id="picture" :src />
    <PendingBranch v-if="scene.pending">
      <Avatar.Image keep-mounted :src @load="onLoad" />
    </PendingBranch>
    <Avatar.Fallback id="fallback">JD</Avatar.Fallback>
  </Avatar.Root>
</template>

<script setup lang="ts">
import { Avatar } from '../../src/avatar';
import PendingBranch from './PendingBranch.vue';

defineProps<{ scene: { pending: boolean } }>();
</script>

<template>
  <Avatar.Root v-slot="{ state }">
    <PendingBranch v-if="scene.pending">
      <Avatar.Image
        keep-mounted
        src="data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///ywAAAAAAQABAAACAUwAOw=="
      />
    </PendingBranch>
    <Avatar.Fallback>JD</Avatar.Fallback>
    <b>{{ state.imageLoadingStatus }}</b>
  </Avatar.Root>
</template>

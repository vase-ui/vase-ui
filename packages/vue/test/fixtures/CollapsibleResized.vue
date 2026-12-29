<script setup lang="ts">
import { Collapsible } from '../../src/collapsible';

// An open Collapsible. The scene changes the element of the panel and the height of its content.
defineProps<{ scene: { as: 'section' | 'article'; height: number } }>();
</script>

<template>
  <Collapsible.Root default-open>
    <Collapsible.Panel
      class="Panel"
      :as="scene.as"
      style="height: var(--collapsible-panel-height); overflow: hidden"
    >
      <div :style="{ height: `${scene.height}px` }">Content</div>
    </Collapsible.Panel>
  </Collapsible.Root>
</template>

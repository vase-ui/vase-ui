<script setup lang="ts">
import type { PropType } from 'vue';
import { Popover } from '../../src/popover';
import { PreviewCard } from '../../src/preview-card';
import NavigationMenuParts from './NavigationMenuParts.vue';

// A navigation menu in the open popup of a popover or of a preview card.
defineProps({
  host: { type: String as PropType<'popover' | 'preview-card'>, required: true },
});
</script>

<template>
  <Popover.Root v-if="host === 'popover'" default-open>
    <Popover.Trigger>Popover</Popover.Trigger>
    <Popover.Portal>
      <Popover.Positioner>
        <Popover.Popup data-testid="host"><NavigationMenuParts /></Popover.Popup>
      </Popover.Positioner>
    </Popover.Portal>
  </Popover.Root>
  <PreviewCard.Root v-else default-open>
    <PreviewCard.Trigger href="#card">Card</PreviewCard.Trigger>
    <PreviewCard.Portal>
      <PreviewCard.Positioner>
        <PreviewCard.Popup data-testid="host"><NavigationMenuParts /></PreviewCard.Popup>
      </PreviewCard.Positioner>
    </PreviewCard.Portal>
  </PreviewCard.Root>
</template>

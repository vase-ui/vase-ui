<script setup lang="ts">
import { Popover } from '@vase-ui/vue/popover';
import { animate } from 'motion-v';
import { useTemplateRef } from 'vue';
import styles from './index.module.css';

const popup = useTemplateRef('popup');

function animatePopup(open: boolean) {
  const element = popup.value?.element;
  if (element) void animate(element, { opacity: open ? 1 : 0, scale: open ? 1 : 0.8 });
}
</script>

<template>
  <Popover.Root @update:open="animatePopup">
    <Popover.Trigger :class="styles.Trigger">Trigger</Popover.Trigger>
    <Popover.Portal keep-mounted>
      <Popover.Positioner :class="styles.Positioner" :side-offset="8">
        <Popover.Popup ref="popup" :class="styles.Popup" aria-label="Animated popover">
          <template #element="{ props, elementRef }">
            <div v-bind="props" :ref="elementRef" style="opacity: 0; transform: scale(0.8)">
              Popup
            </div>
          </template>
        </Popover.Popup>
      </Popover.Positioner>
    </Popover.Portal>
  </Popover.Root>
</template>

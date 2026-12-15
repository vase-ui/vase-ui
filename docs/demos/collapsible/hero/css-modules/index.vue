<script setup lang="ts">
import { Collapsible } from '@vase-ui/vue/collapsible';
import styles from './index.module.css';

// The panel animates its height from 0 to the height of its content, and back.
const enterFromClass = styles.PanelClosed;
const enterToClass = styles.PanelOpen;
const leaveFromClass = styles.PanelOpen;
const leaveToClass = styles.PanelClosed;
const panelTransition = { enterFromClass, enterToClass, leaveFromClass, leaveToClass };
</script>

<template>
  <Collapsible.Root :class="styles.Collapsible">
    <Collapsible.Trigger :class="styles.Trigger">
      Recovery keys
      <svg
        :class="styles.Icon"
        width="16"
        height="16"
        viewBox="0 0 16 16"
        fill="currentColor"
        style="display: block"
      >
        <path d="M6 12V4l4.5 4z" />
      </svg>
    </Collapsible.Trigger>
    <Transition v-bind="panelTransition">
      <Collapsible.Panel :class="styles.Panel">
        <div :class="styles.Content">
          <div>alien-bean-pasta</div>
          <div>wild-irish-burrito</div>
          <div>horse-battery-staple</div>
        </div>
      </Collapsible.Panel>
    </Transition>
  </Collapsible.Root>
</template>

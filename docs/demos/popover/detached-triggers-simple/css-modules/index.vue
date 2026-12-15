<script setup lang="ts">
import { Popover } from '@vase-ui/vue/popover';
import styles from '../../_index.module.css';

const demoPopover = Popover.createHandle();

const popupHiddenClass = styles.PopupHidden;
</script>

<template>
  <Popover.Trigger
    :class="styles.IconButton"
    :handle="demoPopover"
    aria-label="Shipping information"
  >
    <svg
      width="16"
      height="16"
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      stroke-linecap="square"
      stroke-linejoin="round"
      style="display: block"
    >
      <circle cx="8" cy="8" r="6.5" />
      <path d="M8 7.5v3.5" />
      <circle cx="8" cy="5" r="0.75" fill="currentColor" stroke="none" />
    </svg>
  </Popover.Trigger>

  <Popover.Root :handle="demoPopover">
    <Popover.Portal>
      <Popover.Positioner :side-offset="8">
        <Transition :enter-from-class="popupHiddenClass" :leave-to-class="popupHiddenClass">
          <Popover.Popup :class="styles.Popup">
            <Popover.Arrow :class="styles.Arrow" />
            <Popover.Title :class="styles.Title">Free shipping</Popover.Title>
            <Popover.Description :class="styles.Description">
              Orders over $50 arrive in 3–5 business days at no extra cost.
            </Popover.Description>
            <a href="#" :class="styles.Link">View shipping policy</a>
            <Popover.Close aria-label="Close" :class="styles.Close">
              <svg
                width="16"
                height="16"
                viewBox="0 0 16 16"
                fill="none"
                stroke="currentColor"
                stroke-linecap="square"
                stroke-linejoin="round"
                style="display: block"
              >
                <path d="m4.5 4.5 7 7m-7 0 7-7" />
              </svg>
            </Popover.Close>
          </Popover.Popup>
        </Transition>
      </Popover.Positioner>
    </Popover.Portal>
  </Popover.Root>
</template>

<script setup lang="ts">
import { Checkbox } from '@vase-ui/vue/checkbox';
import styles from './index.module.css';
</script>

<template>
  <label :class="styles.Label">
    <span :class="styles.Box">
      <Checkbox default-checked :class="styles.Checkbox" />
      <svg
        :class="styles.Indicator"
        width="16"
        height="16"
        viewBox="0 0 16 16"
        fill="none"
        stroke="currentColor"
        aria-hidden="true"
      >
        <path d="m2.5 8.5 4 4 7-9" />
      </svg>
    </span>
    Enable notifications
  </label>
</template>

<script setup lang="ts">
import { Accordion } from '@vase-ui/vue/accordion';
import styles from '../../_index.module.css';
</script>

<template>
  <Accordion.Root :class="styles.Accordion" hidden-until-found>
    <Accordion.Item :class="styles.Item">
      <Accordion.Header :class="styles.Header">
        <Accordion.Trigger :class="styles.Trigger">
          How long does shipping take?
          <svg
            :class="styles.Icon"
            width="16"
            height="16"
            viewBox="0 0 16 16"
            fill="none"
            stroke="currentColor"
            stroke-linecap="square"
            stroke-linejoin="round"
            style="display: block"
          >
            <path d="M1.5 8h13M8 14.5v-13" />
          </svg>
        </Accordion.Trigger>
      </Accordion.Header>
      <Accordion.Panel :class="styles.FoundPanel">
        <div :class="styles.Content">
          Standard shipping takes 3–5 business days. Express delivery arrives in 1–2 business days.
        </div>
      </Accordion.Panel>
    </Accordion.Item>

    <Accordion.Item :class="styles.Item">
      <Accordion.Header :class="styles.Header">
        <Accordion.Trigger :class="styles.Trigger">
          What is your return policy?
          <svg
            :class="styles.Icon"
            width="16"
            height="16"
            viewBox="0 0 16 16"
            fill="none"
            stroke="currentColor"
            stroke-linecap="square"
            stroke-linejoin="round"
            style="display: block"
          >
            <path d="M1.5 8h13M8 14.5v-13" />
          </svg>
        </Accordion.Trigger>
      </Accordion.Header>
      <Accordion.Panel :class="styles.FoundPanel">
        <div :class="styles.Content">
          You can return any item within 30 days of delivery. Opened items may be subject to a 10%
          restocking fee.
        </div>
      </Accordion.Panel>
    </Accordion.Item>

    <Accordion.Item :class="styles.Item">
      <Accordion.Header :class="styles.Header">
        <Accordion.Trigger :class="styles.Trigger">
          Do you ship internationally?
          <svg
            :class="styles.Icon"
            width="16"
            height="16"
            viewBox="0 0 16 16"
            fill="none"
            stroke="currentColor"
            stroke-linecap="square"
            stroke-linejoin="round"
            style="display: block"
          >
            <path d="M1.5 8h13M8 14.5v-13" />
          </svg>
        </Accordion.Trigger>
      </Accordion.Header>
      <Accordion.Panel :class="styles.FoundPanel">
        <div :class="styles.Content">
          Yes, we ship to over 40 countries. International orders typically arrive within 7–14
          business days.
        </div>
      </Accordion.Panel>
    </Accordion.Item>

    <Accordion.Item :class="styles.Item">
      <Accordion.Header :class="styles.Header">
        <Accordion.Trigger :class="styles.Trigger">
          How can I track my order?
          <svg
            :class="styles.Icon"
            width="16"
            height="16"
            viewBox="0 0 16 16"
            fill="none"
            stroke="currentColor"
            stroke-linecap="square"
            stroke-linejoin="round"
            style="display: block"
          >
            <path d="M1.5 8h13M8 14.5v-13" />
          </svg>
        </Accordion.Trigger>
      </Accordion.Header>
      <Accordion.Panel :class="styles.FoundPanel">
        <div :class="styles.Content">
          Once your order ships, you’ll receive a tracking link by email. Tracking updates can take
          up to 24 hours to appear.
        </div>
      </Accordion.Panel>
    </Accordion.Item>
  </Accordion.Root>
</template>

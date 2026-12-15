<script setup lang="ts">
import { Accordion } from '@vase-ui/vue/accordion';
import styles from '../../_index.module.css';

// The panel animates its height from 0 to the height of its content, and back.
const enterFromClass = styles.PanelClosed;
const enterToClass = styles.PanelOpen;
const leaveFromClass = styles.PanelOpen;
const leaveToClass = styles.PanelClosed;
const panelTransition = { enterFromClass, enterToClass, leaveFromClass, leaveToClass };
</script>

<template>
  <Accordion.Root :class="styles.Accordion">
    <Accordion.Item :class="styles.Item">
      <Accordion.Header as="h2" :class="styles.Header">
        <Accordion.Trigger :class="styles.Trigger">
          What is Vase UI?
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
      <Transition v-bind="panelTransition">
        <Accordion.Panel :class="styles.Panel">
          <div :class="styles.Content">
            Vase UI is a library of unstyled, accessible Vue components for design systems and web
            apps.
          </div>
        </Accordion.Panel>
      </Transition>
    </Accordion.Item>

    <Accordion.Item :class="styles.Item">
      <Accordion.Header as="h2" :class="styles.Header">
        <Accordion.Trigger :class="styles.Trigger">
          How do I get started?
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
      <Transition v-bind="panelTransition">
        <Accordion.Panel :class="styles.Panel">
          <div :class="styles.Content">
            Head to the “Quick start” guide in the docs. If you’ve used unstyled libraries before,
            you’ll feel at home.
          </div>
        </Accordion.Panel>
      </Transition>
    </Accordion.Item>

    <Accordion.Item :class="styles.Item">
      <Accordion.Header as="h2" :class="styles.Header">
        <Accordion.Trigger :class="styles.Trigger">
          Can I use it for my project?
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
      <Transition v-bind="panelTransition">
        <Accordion.Panel :class="styles.Panel">
          <div :class="styles.Content">Yes. Vase UI is free and open source.</div>
        </Accordion.Panel>
      </Transition>
    </Accordion.Item>
  </Accordion.Root>
</template>

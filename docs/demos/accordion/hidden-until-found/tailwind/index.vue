<script setup lang="ts">
import { Accordion } from '@vase-ui/vue/accordion';
</script>

<template>
  <Accordion.Root
    class="flex w-full max-w-80 flex-col border border-neutral-950 text-neutral-950 dark:border-white dark:text-white"
    hidden-until-found
  >
    <Accordion.Item>
      <Accordion.Header>
        <Accordion.Trigger
          class="group flex w-full items-center justify-between gap-4 bg-transparent px-3 py-2 text-left text-sm font-normal text-neutral-950 select-none hover:not-disabled:bg-neutral-100 focus-visible:relative focus-visible:z-1 focus-visible:outline-2 focus-visible:outline-neutral-950 dark:focus-visible:outline-white dark:text-white dark:hover:not-disabled:bg-neutral-800"
        >
          How long does shipping take?
          <svg
            class="shrink-0 transition-transform duration-100 ease-[ease-out] group-aria-expanded:rotate-45"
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
      <Accordion.Panel class="text-sm">
        <div class="px-3 py-2">
          Standard shipping takes 3–5 business days. Express delivery arrives in 1–2 business days.
        </div>
      </Accordion.Panel>
    </Accordion.Item>

    <Accordion.Item class="border-t border-neutral-950 dark:border-white">
      <Accordion.Header>
        <Accordion.Trigger
          class="group flex w-full items-center justify-between gap-4 bg-transparent px-3 py-2 text-left text-sm font-normal text-neutral-950 select-none hover:not-disabled:bg-neutral-100 focus-visible:relative focus-visible:z-1 focus-visible:outline-2 focus-visible:outline-neutral-950 dark:focus-visible:outline-white dark:text-white dark:hover:not-disabled:bg-neutral-800"
        >
          What is your return policy?
          <svg
            class="shrink-0 transition-transform duration-100 ease-[ease-out] group-aria-expanded:rotate-45"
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
      <Accordion.Panel class="text-sm">
        <div class="px-3 py-2">
          You can return any item within 30 days of delivery. Opened items may be subject to a 10%
          restocking fee.
        </div>
      </Accordion.Panel>
    </Accordion.Item>

    <Accordion.Item class="border-t border-neutral-950 dark:border-white">
      <Accordion.Header>
        <Accordion.Trigger
          class="group flex w-full items-center justify-between gap-4 bg-transparent px-3 py-2 text-left text-sm font-normal text-neutral-950 select-none hover:not-disabled:bg-neutral-100 focus-visible:relative focus-visible:z-1 focus-visible:outline-2 focus-visible:outline-neutral-950 dark:focus-visible:outline-white dark:text-white dark:hover:not-disabled:bg-neutral-800"
        >
          Do you ship internationally?
          <svg
            class="shrink-0 transition-transform duration-100 ease-[ease-out] group-aria-expanded:rotate-45"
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
      <Accordion.Panel class="text-sm">
        <div class="px-3 py-2">
          Yes, we ship to over 40 countries. International orders typically arrive within 7–14
          business days.
        </div>
      </Accordion.Panel>
    </Accordion.Item>

    <Accordion.Item class="border-t border-neutral-950 dark:border-white">
      <Accordion.Header>
        <Accordion.Trigger
          class="group flex w-full items-center justify-between gap-4 bg-transparent px-3 py-2 text-left text-sm font-normal text-neutral-950 select-none hover:not-disabled:bg-neutral-100 focus-visible:relative focus-visible:z-1 focus-visible:outline-2 focus-visible:outline-neutral-950 dark:focus-visible:outline-white dark:text-white dark:hover:not-disabled:bg-neutral-800"
        >
          How can I track my order?
          <svg
            class="shrink-0 transition-transform duration-100 ease-[ease-out] group-aria-expanded:rotate-45"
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
      <Accordion.Panel class="text-sm">
        <div class="px-3 py-2">
          Once your order ships, you’ll receive a tracking link by email. Tracking updates can take
          up to 24 hours to appear.
        </div>
      </Accordion.Panel>
    </Accordion.Item>
  </Accordion.Root>
</template>

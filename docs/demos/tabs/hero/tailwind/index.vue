<script setup lang="ts">
import { Tabs } from '@vase-ui/vue/tabs';

const tabClassName =
  'flex h-[calc(2rem+1px)] items-center justify-center bg-transparent px-2 py-0 font-inherit text-sm font-normal leading-5 break-keep whitespace-nowrap text-neutral-600 outline-none select-none hover:text-neutral-950 focus-visible:outline-2 focus-visible:outline-solid focus-visible:-outline-offset-1 focus-visible:outline-neutral-950 dark:focus-visible:outline-white aria-selected:text-neutral-950 dark:text-neutral-300 dark:hover:text-white dark:aria-selected:text-white';

const panelClassName =
  'col-start-1 row-start-1 flex w-full items-center justify-center bg-white p-4 text-center text-sm text-neutral-950 outline-none focus-visible:z-1 focus-visible:outline-2 focus-visible:outline-solid focus-visible:-outline-offset-1 focus-visible:outline-neutral-950 dark:focus-visible:outline-white dark:bg-neutral-950 dark:text-white [[hidden]]:hidden';
</script>

<template>
  <Tabs.Root class="w-full max-w-xs" default-value="overview">
    <template #element="{ props, elementRef }">
      <div v-bind="props" :ref="elementRef">
        <Tabs.List class="relative z-1 -mb-px flex gap-1">
          <Tabs.Tab :class="tabClassName" value="overview">Overview</Tabs.Tab>
          <Tabs.Tab :class="tabClassName" value="projects">Projects</Tabs.Tab>
          <Tabs.Tab :class="tabClassName" value="account">Account</Tabs.Tab>
          <Tabs.Indicator
            class="absolute top-0 left-0 -z-1 h-full w-(--active-tab-width) translate-x-(--active-tab-left) border-x border-t border-neutral-950 bg-white transition-[translate,width] duration-150 ease-in-out dark:border-white dark:bg-neutral-950"
          />
        </Tabs.List>
        <div class="grid w-full min-h-32 grid-cols-1 border border-neutral-950 dark:border-white">
          <Tabs.Panel :class="panelClassName" value="overview">
            <p>Workspace stats and activity.</p>
          </Tabs.Panel>
          <Tabs.Panel :class="panelClassName" value="projects">
            <p>Milestones and deadlines.</p>
          </Tabs.Panel>
          <Tabs.Panel :class="panelClassName" value="account">
            <p>Profile and preferences.</p>
          </Tabs.Panel>
        </div>
      </div>
    </template>
  </Tabs.Root>
</template>

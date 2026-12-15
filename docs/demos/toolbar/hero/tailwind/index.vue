<script setup lang="ts">
import { Select } from '@vase-ui/vue/select';
import { Toggle } from '@vase-ui/vue/toggle';
import { ToggleGroup } from '@vase-ui/vue/toggle-group';
import { Toolbar } from '@vase-ui/vue/toolbar';

const popupHiddenClass = 'scale-[0.98] opacity-0';
</script>

<template>
  <Toolbar.Root
    class="flex w-150 items-center gap-px border border-neutral-950 bg-white p-px dark:border-white dark:bg-neutral-950"
  >
    <ToggleGroup class="flex gap-px" aria-label="Alignment">
      <Toolbar.Button
        aria-label="Align left"
        class="flex h-8 min-w-8 items-center justify-center gap-2 border-0 bg-transparent px-3 font-[inherit] text-sm leading-none whitespace-nowrap font-normal text-neutral-950 select-none hover:not-disabled:not-aria-disabled:bg-neutral-100 active:not-disabled:not-aria-disabled:not-aria-pressed:bg-neutral-200 aria-pressed:bg-neutral-950 aria-pressed:text-white aria-pressed:hover:not-disabled:not-aria-disabled:bg-neutral-950 aria-pressed:hover:not-disabled:not-aria-disabled:text-white dark:text-white dark:hover:not-disabled:not-aria-disabled:bg-neutral-800 dark:active:not-disabled:not-aria-disabled:not-aria-pressed:bg-neutral-700 dark:aria-pressed:bg-white dark:aria-pressed:text-neutral-950 dark:aria-pressed:hover:not-disabled:not-aria-disabled:bg-white dark:aria-pressed:hover:not-disabled:not-aria-disabled:text-neutral-950 focus-visible:bg-transparent focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-neutral-950 dark:focus-visible:outline-white"
      >
        <template #element="{ props, elementRef }">
          <Toggle v-bind="props" :ref="elementRef" value="align-left">Align Left</Toggle>
        </template>
      </Toolbar.Button>
      <Toolbar.Button
        aria-label="Align right"
        class="flex h-8 min-w-8 items-center justify-center gap-2 border-0 bg-transparent px-3 font-[inherit] text-sm leading-none whitespace-nowrap font-normal text-neutral-950 select-none hover:not-disabled:not-aria-disabled:bg-neutral-100 active:not-disabled:not-aria-disabled:not-aria-pressed:bg-neutral-200 aria-pressed:bg-neutral-950 aria-pressed:text-white aria-pressed:hover:not-disabled:not-aria-disabled:bg-neutral-950 aria-pressed:hover:not-disabled:not-aria-disabled:text-white dark:text-white dark:hover:not-disabled:not-aria-disabled:bg-neutral-800 dark:active:not-disabled:not-aria-disabled:not-aria-pressed:bg-neutral-700 dark:aria-pressed:bg-white dark:aria-pressed:text-neutral-950 dark:aria-pressed:hover:not-disabled:not-aria-disabled:bg-white dark:aria-pressed:hover:not-disabled:not-aria-disabled:text-neutral-950 focus-visible:bg-transparent focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-neutral-950 dark:focus-visible:outline-white"
      >
        <template #element="{ props, elementRef }">
          <Toggle v-bind="props" :ref="elementRef" value="align-right">Align Right</Toggle>
        </template>
      </Toolbar.Button>
    </ToggleGroup>
    <Toolbar.Separator class="m-1 h-4 w-px bg-neutral-950 dark:bg-white" />
    <Toolbar.Group class="flex gap-px" aria-label="Numerical format">
      <Toolbar.Button
        class="flex h-8 min-w-8 items-center justify-center gap-2 border-0 bg-transparent font-[inherit] text-sm leading-none whitespace-nowrap font-normal text-neutral-950 select-none hover:not-disabled:not-aria-disabled:bg-neutral-100 active:not-disabled:not-aria-disabled:not-data-pressed:bg-neutral-200 data-pressed:bg-neutral-950 data-pressed:text-white data-pressed:hover:not-disabled:not-aria-disabled:bg-neutral-950 data-pressed:hover:not-disabled:not-aria-disabled:text-white dark:text-white dark:hover:not-disabled:not-aria-disabled:bg-neutral-800 dark:active:not-disabled:not-aria-disabled:not-data-pressed:bg-neutral-700 dark:data-pressed:bg-white dark:data-pressed:text-neutral-950 dark:data-pressed:hover:not-disabled:not-aria-disabled:bg-white dark:data-pressed:hover:not-disabled:not-aria-disabled:text-neutral-950 focus-visible:bg-transparent focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-neutral-950 dark:focus-visible:outline-white"
        aria-label="Format as currency"
        >$</Toolbar.Button
      >
      <Toolbar.Button
        class="flex h-8 min-w-8 items-center justify-center gap-2 border-0 bg-transparent font-[inherit] text-sm leading-none whitespace-nowrap font-normal text-neutral-950 select-none hover:not-disabled:not-aria-disabled:bg-neutral-100 active:not-disabled:not-aria-disabled:not-data-pressed:bg-neutral-200 data-pressed:bg-neutral-950 data-pressed:text-white data-pressed:hover:not-disabled:not-aria-disabled:bg-neutral-950 data-pressed:hover:not-disabled:not-aria-disabled:text-white dark:text-white dark:hover:not-disabled:not-aria-disabled:bg-neutral-800 dark:active:not-disabled:not-aria-disabled:not-data-pressed:bg-neutral-700 dark:data-pressed:bg-white dark:data-pressed:text-neutral-950 dark:data-pressed:hover:not-disabled:not-aria-disabled:bg-white dark:data-pressed:hover:not-disabled:not-aria-disabled:text-neutral-950 focus-visible:bg-transparent focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-neutral-950 dark:focus-visible:outline-white"
        aria-label="Format as percent"
        >%</Toolbar.Button
      >
    </Toolbar.Group>
    <Toolbar.Separator class="m-1 h-4 w-px bg-neutral-950 dark:bg-white" />
    <Select.Root default-value="Helvetica">
      <Toolbar.Button
        class="flex h-8 min-w-32 cursor-default items-center justify-between gap-2 border-0 bg-transparent px-2 font-[inherit] text-sm leading-none whitespace-nowrap font-normal text-neutral-950 select-none hover:not-disabled:not-aria-disabled:bg-neutral-100 active:not-disabled:not-aria-disabled:not-data-pressed:bg-neutral-200 data-pressed:bg-neutral-100 data-pressed:text-neutral-950 dark:text-white dark:hover:not-disabled:not-aria-disabled:bg-neutral-800 dark:active:not-disabled:not-aria-disabled:not-data-pressed:bg-neutral-700 dark:data-pressed:bg-neutral-800 dark:data-pressed:text-white focus-visible:bg-transparent focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-neutral-950 dark:focus-visible:outline-white"
        aria-label="Font"
      >
        <template #element="{ props, elementRef }">
          <Select.Trigger v-bind="props" :ref="elementRef">
            <Select.Value />
            <Select.Icon>
              <svg
                width="16"
                height="16"
                viewBox="0 0 16 16"
                style="display: block"
                fill="currentColor"
              >
                <path d="M11 10H5l3 3.5zm0-4H5l3-3.5z" />
              </svg>
            </Select.Icon>
          </Select.Trigger>
        </template>
      </Toolbar.Button>
      <Select.Portal>
        <Select.Positioner class="z-10 outline-none select-none" :side-offset="4">
          <Transition :enter-from-class="popupHiddenClass" :leave-to-class="popupHiddenClass">
            <Select.Popup
              class="group max-h-[var(--available-height)] min-w-[var(--anchor-width)] origin-[var(--transform-origin)] overflow-y-auto border border-neutral-950 bg-white bg-clip-padding text-neutral-950 shadow-[0.25rem_0.25rem_0] shadow-black/12 outline-none transition-[scale,opacity] duration-100 ease-out data-[side=none]:min-w-[calc(var(--anchor-width)+1.75rem)] data-[side=none]:translate-y-px data-[side=none]:scale-100 data-[side=none]:opacity-100 data-[side=none]:transition-none dark:border-white dark:bg-neutral-950 dark:text-white dark:shadow-none"
            >
              <Select.Item
                class="grid cursor-default grid-cols-[1rem_1fr] items-center gap-2 py-1.5 pr-4 pl-2.5 text-sm outline-none select-none data-highlighted:bg-neutral-950 data-highlighted:text-white pointer-coarse:py-2.5 dark:data-highlighted:bg-white dark:data-highlighted:text-neutral-950"
                value="Helvetica"
                v-slot="{ state }"
              >
                <span v-if="state.selected" class="col-start-1">
                  <svg
                    width="16"
                    height="16"
                    viewBox="0 0 16 16"
                    style="display: block"
                    fill="none"
                    stroke="currentColor"
                  >
                    <path d="m2.5 8.5 4 4 7-9" />
                  </svg>
                </span>
                <Select.ItemText class="col-start-2">Helvetica</Select.ItemText>
              </Select.Item>
              <Select.Item
                class="grid cursor-default grid-cols-[1rem_1fr] items-center gap-2 py-1.5 pr-4 pl-2.5 text-sm outline-none select-none data-highlighted:bg-neutral-950 data-highlighted:text-white pointer-coarse:py-2.5 dark:data-highlighted:bg-white dark:data-highlighted:text-neutral-950"
                value="Arial"
                v-slot="{ state }"
              >
                <span v-if="state.selected" class="col-start-1">
                  <svg
                    width="16"
                    height="16"
                    viewBox="0 0 16 16"
                    style="display: block"
                    fill="none"
                    stroke="currentColor"
                  >
                    <path d="m2.5 8.5 4 4 7-9" />
                  </svg>
                </span>
                <Select.ItemText class="col-start-2">Arial</Select.ItemText>
              </Select.Item>
            </Select.Popup>
          </Transition>
        </Select.Positioner>
      </Select.Portal>
    </Select.Root>
    <Toolbar.Separator class="m-1 h-4 w-px bg-neutral-950 dark:bg-white" />
    <Toolbar.Link
      class="mr-[0.875rem] ml-auto flex-none self-center font-[inherit] text-sm text-neutral-500 no-underline hover:text-blue-700 dark:text-neutral-400 dark:hover:text-blue-500 focus-visible:outline-2 focus-visible:outline-neutral-950 dark:focus-visible:outline-white"
      href="#"
      >Edited 51m ago</Toolbar.Link
    >
  </Toolbar.Root>
</template>

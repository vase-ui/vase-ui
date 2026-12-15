<script setup lang="ts">
import { shallowRef } from 'vue';
import { Menu } from '@vase-ui/vue/menu';

const value = shallowRef('date');
const showMinimap = shallowRef(true);
const showSearch = shallowRef(true);
const showSidebar = shallowRef(false);

const itemClass =
  "grid cursor-default grid-cols-[1rem_1fr] items-center gap-2 py-2 pr-8 pl-2.5 text-sm leading-4 outline-hidden select-none data-highlighted:relative data-highlighted:z-0 data-highlighted:text-white data-highlighted:before:absolute data-highlighted:before:inset-x-1 data-highlighted:before:inset-y-0 data-highlighted:before:z-[-1] data-highlighted:before:bg-neutral-950 data-highlighted:before:content-[''] aria-disabled:text-neutral-500 dark:data-highlighted:text-neutral-950 dark:data-highlighted:before:bg-white dark:aria-disabled:text-neutral-400";

const popupHiddenClass = 'scale-[0.98] opacity-0';
</script>

<template>
  <Menu.Root>
    <Menu.Trigger
      class="flex h-8 items-center justify-center gap-1.5 rounded-none border border-neutral-950 bg-white pl-3 pr-2 text-sm leading-none whitespace-nowrap font-normal text-neutral-950 select-none hover:not-disabled:bg-neutral-100 active:not-disabled:bg-neutral-200 data-pressed:bg-neutral-100 dark:border-white dark:bg-neutral-950 dark:text-white dark:hover:not-disabled:bg-neutral-800 dark:active:not-disabled:bg-neutral-700 disabled:border-neutral-500 disabled:text-neutral-500 dark:disabled:border-neutral-400 dark:disabled:text-neutral-400 dark:data-pressed:bg-neutral-800 focus-visible:outline-2 focus-visible:-outline-offset-1 focus-visible:outline-neutral-950 dark:focus-visible:outline-white"
    >
      View
      <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor" style="display: block">
        <path d="M12 6H4l4 4.5z" />
      </svg>
    </Menu.Trigger>
    <Menu.Portal>
      <Menu.Positioner class="outline-hidden" :side-offset="8" align="start">
        <Transition :enter-from-class="popupHiddenClass" :leave-to-class="popupHiddenClass">
          <Menu.Popup
            class="relative origin-[var(--transform-origin)] border border-neutral-950 bg-white py-1 text-neutral-950 shadow-[0.25rem_0.25rem_0] shadow-black/12 outline-hidden transition-[scale,opacity] duration-100 ease-out dark:border-white dark:bg-neutral-950 dark:text-white dark:shadow-none"
          >
            <Menu.RadioGroup v-model="value">
              <Menu.GroupLabel
                class="py-2 pr-8 pl-[2.125rem] text-sm leading-4 text-neutral-500 select-none dark:text-neutral-400"
                >Sort</Menu.GroupLabel
              >
              <Menu.RadioItem :class="itemClass" value="date" v-slot="{ state }">
                <span v-if="state.checked" class="col-start-1">
                  <svg
                    width="16"
                    height="16"
                    viewBox="0 0 16 16"
                    fill="none"
                    stroke="currentColor"
                    style="display: block"
                  >
                    <path d="m2.5 8.5 4 4 7-9" />
                  </svg>
                </span>
                <span class="col-start-2">Date</span>
              </Menu.RadioItem>
              <Menu.RadioItem :class="itemClass" value="name" v-slot="{ state }">
                <span v-if="state.checked" class="col-start-1">
                  <svg
                    width="16"
                    height="16"
                    viewBox="0 0 16 16"
                    fill="none"
                    stroke="currentColor"
                    style="display: block"
                  >
                    <path d="m2.5 8.5 4 4 7-9" />
                  </svg>
                </span>
                <span class="col-start-2">Name</span>
              </Menu.RadioItem>
              <Menu.RadioItem :class="itemClass" value="type" v-slot="{ state }">
                <span v-if="state.checked" class="col-start-1">
                  <svg
                    width="16"
                    height="16"
                    viewBox="0 0 16 16"
                    fill="none"
                    stroke="currentColor"
                    style="display: block"
                  >
                    <path d="m2.5 8.5 4 4 7-9" />
                  </svg>
                </span>
                <span class="col-start-2">Type</span>
              </Menu.RadioItem>
            </Menu.RadioGroup>

            <Menu.Separator class="mx-1 my-1 h-px bg-neutral-950 dark:bg-white" />

            <Menu.Group>
              <Menu.GroupLabel
                class="py-2 pr-8 pl-[2.125rem] text-sm leading-4 text-neutral-500 select-none dark:text-neutral-400"
                >Workspace</Menu.GroupLabel
              >
              <Menu.CheckboxItem v-model="showMinimap" :class="itemClass" v-slot="{ state }">
                <span v-if="state.checked" class="col-start-1">
                  <svg
                    width="16"
                    height="16"
                    viewBox="0 0 16 16"
                    fill="none"
                    stroke="currentColor"
                    style="display: block"
                  >
                    <path d="m2.5 8.5 4 4 7-9" />
                  </svg>
                </span>
                <span class="col-start-2">Minimap</span>
              </Menu.CheckboxItem>
              <Menu.CheckboxItem v-model="showSearch" :class="itemClass" v-slot="{ state }">
                <span v-if="state.checked" class="col-start-1">
                  <svg
                    width="16"
                    height="16"
                    viewBox="0 0 16 16"
                    fill="none"
                    stroke="currentColor"
                    style="display: block"
                  >
                    <path d="m2.5 8.5 4 4 7-9" />
                  </svg>
                </span>
                <span class="col-start-2">Search</span>
              </Menu.CheckboxItem>
              <Menu.CheckboxItem v-model="showSidebar" :class="itemClass" v-slot="{ state }">
                <span v-if="state.checked" class="col-start-1">
                  <svg
                    width="16"
                    height="16"
                    viewBox="0 0 16 16"
                    fill="none"
                    stroke="currentColor"
                    style="display: block"
                  >
                    <path d="m2.5 8.5 4 4 7-9" />
                  </svg>
                </span>
                <span class="col-start-2">Sidebar</span>
              </Menu.CheckboxItem>
            </Menu.Group>
          </Menu.Popup>
        </Transition>
      </Menu.Positioner>
    </Menu.Portal>
  </Menu.Root>
</template>

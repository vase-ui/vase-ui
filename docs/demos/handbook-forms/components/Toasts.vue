<script setup lang="ts">
import { Toast } from '@vase-ui/vue/toast';

const manager = Toast.useToastManager();
</script>

<template>
  <TransitionGroup enter-from-class="toast-starting" leave-to-class="toast-ending">
    <Toast.Root
      v-for="toast in manager.toasts.value"
      :key="toast.id"
      :toast="toast"
      class="[--gap:0.75rem] [--peek:0.75rem] [--scale:calc(max(0,1-(var(--toast-index)*0.1)))] [--shrink:calc(1-var(--scale))] [--height:var(--toast-frontmost-height,var(--toast-height))] [--offset-y:calc(var(--toast-offset-y)*-1+calc(var(--toast-index)*var(--gap)*-1)+var(--toast-swipe-movement-y))] absolute right-0 bottom-0 left-auto z-[calc(1000-var(--toast-index))] mr-0 w-full origin-bottom transform-[translateX(var(--toast-swipe-movement-x))_translateY(calc(var(--toast-swipe-movement-y)-(var(--toast-index)*var(--peek))-(var(--shrink)*var(--height))))_scale(var(--scale))] border border-neutral-950 bg-white text-neutral-950 shadow-[0.25rem_0.25rem_0] shadow-black/12 select-none dark:border-white dark:bg-neutral-950 dark:text-white dark:shadow-none after:absolute after:top-full after:left-0 after:h-[calc(var(--gap)+1px)] after:w-full after:content-[''] [&.toast-ending]:opacity-0 inert:opacity-0 [&.toast-starting]:transform-[translateY(150%)] [&.toast-ending:not([data-swipe-direction])]:transform-[translateY(150%)] [&.toast-ending]:data-[swipe-direction=down]:transform-[translateY(calc(var(--toast-swipe-movement-y)+150%))] [&.toast-ending]:data-[swipe-direction=left]:transform-[translateX(calc(var(--toast-swipe-movement-x)-150%))_translateY(var(--offset-y))] [&.toast-ending]:data-[swipe-direction=right]:transform-[translateX(calc(var(--toast-swipe-movement-x)+150%))_translateY(var(--offset-y))] [&.toast-ending]:data-[swipe-direction=up]:transform-[translateY(calc(var(--toast-swipe-movement-y)-150%))] h-(--height) [transition:transform_0.5s_cubic-bezier(0.22,1,0.36,1),opacity_0.5s,height_0.15s]"
    >
      <Toast.Content class="h-full overflow-hidden p-3 transition-opacity duration-250">
        <Toast.Title class="text-sm font-bold" />
        <Toast.Description class="text-sm text-neutral-700 dark:text-neutral-300" />
        <div
          class="mt-2 border border-neutral-950 p-2 text-xs select-text dark:border-white"
          data-vase-ui-swipe-ignore
        >
          <pre class="whitespace-pre-wrap">{{ JSON.stringify(toast.data, null, 2) }}</pre>
        </div>
        <Toast.Close
          class="absolute top-3 right-3 flex size-8 items-center justify-center border-0 bg-transparent p-0 text-neutral-950 hover:bg-neutral-100 active:bg-neutral-200 focus-visible:outline-2 focus-visible:-outline-offset-1 focus-visible:outline-neutral-950 dark:focus-visible:outline-white dark:text-white dark:hover:bg-neutral-800 dark:active:bg-neutral-700"
          aria-label="Close"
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
            <path d="m2.5 2.5 11 11m-11 0 11-11" />
          </svg>
        </Toast.Close>
      </Toast.Content>
    </Toast.Root>
  </TransitionGroup>
</template>

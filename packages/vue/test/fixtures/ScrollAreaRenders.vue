<script setup lang="ts">
import type { PropType } from 'vue';
import { ScrollArea } from '../../src/scroll-area';

// A scroll area that counts the renders of each part with a call in its `element` slot. The call
// reads the props of the element, so a Vapor part runs it again when it writes them.
defineProps({
  count: { type: Function as PropType<(part: string, props: unknown) => string>, required: true },
});
</script>

<template>
  <ScrollArea.Root style="width: 200px; height: 200px">
    <template #element="{ props, elementRef }">
      <div v-bind="props" :ref="elementRef">
        {{ count('root', props) }}
        <ScrollArea.Viewport style="width: 100%; height: 100%">
          <template #element="{ props: viewportProps, elementRef: viewportRef }">
            <div v-bind="viewportProps" :ref="viewportRef" class="viewport">
              {{ count('viewport', viewportProps) }}
              <ScrollArea.Content>
                <template #element="{ props: contentProps, elementRef: contentRef }">
                  <div v-bind="contentProps" :ref="contentRef">
                    {{ count('content', contentProps) }}
                    <div style="width: 1000px; height: 1000px" />
                  </div>
                </template>
              </ScrollArea.Content>
            </div>
          </template>
        </ScrollArea.Viewport>
        <ScrollArea.Scrollbar style="width: 10px">
          <template #element="{ props: verticalProps, elementRef: verticalRef }">
            <div v-bind="verticalProps" :ref="verticalRef">
              {{ count('vertical', verticalProps) }}
              <ScrollArea.Thumb>
                <template #element="{ props: thumbProps, elementRef: thumbRef }">
                  <div v-bind="thumbProps" :ref="thumbRef">{{ count('thumb-y', thumbProps) }}</div>
                </template>
              </ScrollArea.Thumb>
            </div>
          </template>
        </ScrollArea.Scrollbar>
        <ScrollArea.Scrollbar orientation="horizontal" style="height: 10px">
          <template #element="{ props: horizontalProps, elementRef: horizontalRef }">
            <div v-bind="horizontalProps" :ref="horizontalRef">
              {{ count('horizontal', horizontalProps) }}
              <ScrollArea.Thumb>
                <template #element="{ props: thumbProps, elementRef: thumbRef }">
                  <div v-bind="thumbProps" :ref="thumbRef">{{ count('thumb-x', thumbProps) }}</div>
                </template>
              </ScrollArea.Thumb>
            </div>
          </template>
        </ScrollArea.Scrollbar>
        <ScrollArea.Corner>
          <template #element="{ props: cornerProps, elementRef: cornerRef }">
            <div v-bind="cornerProps" :ref="cornerRef">{{ count('corner', cornerProps) }}</div>
          </template>
        </ScrollArea.Corner>
      </div>
    </template>
  </ScrollArea.Root>
</template>

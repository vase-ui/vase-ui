<script setup lang="ts">
import { reactive, type PropType } from 'vue';
import { Resizable } from '../../src/resizable';
import type { LayoutSpec } from '../resizable';
import ResizablePanelContent from './ResizablePanelContent.vue';

// A root with the parts of `spec`, in a frame. Each part has `data-key`, and a panel its key as
// its `id`. A panel or an element can hold buttons and a root of its own.
defineProps({
  spec: { type: Object as PropType<LayoutSpec>, required: true },
  // The page of a test is 414 px wide, and a press needs a point in it.
  frame: { type: String, default: 'width: 400px; height: 100px' },
  name: { type: String, default: 'root' },
});
const panels = reactive<Record<string, unknown>>({});
defineExpose({ panels });
</script>

<template>
  <div :style="spec.frame ?? frame">
    <Resizable.Root
      v-slot="{ state, sizes }"
      :data-key="name"
      style="height: 100%"
      v-bind="spec.root"
    >
      <template v-for="part in spec.parts" :key="part.key">
        <template v-if="part.show !== false">
          <Resizable.Panel
            v-if="part.kind === 'panel'"
            :id="part.key"
            :ref="(instance: unknown) => (panels[part.key] = instance)"
            v-slot="{ state: panelState }"
            :data-key="part.key"
            v-bind="part.attrs"
          >
            <ResizablePanelContent v-if="part.log" :state="panelState" :log="part.log" />
            <button v-for="control in part.controls" :id="control" :key="control">
              {{ control }}
            </button>
            <ResizableLayout
              v-if="part.inner"
              :spec="part.inner"
              name="inner-root"
              frame="height: 100%"
            />
            <output class="panel-state" hidden>{{ JSON.stringify(panelState) }}</output>
          </Resizable.Panel>
          <Resizable.Handle
            v-else-if="part.kind === 'handle'"
            v-slot="{ state: handleState }"
            :data-key="part.key"
            :aria-label="`Resize ${part.key}`"
            v-bind="part.attrs"
          >
            <output class="handle-state" hidden>{{ JSON.stringify(handleState) }}</output>
          </Resizable.Handle>
          <div v-else :data-key="part.key" v-bind="part.attrs">
            <button v-for="control in part.controls" :id="control" :key="control">
              {{ control }}
            </button>
            {{ part.text }}
            <ResizableLayout
              v-if="part.inner"
              :spec="part.inner"
              name="inner-root"
              frame="height: 100%"
            />
          </div>
        </template>
      </template>
      <output class="root-state" hidden>{{ JSON.stringify({ state, sizes }) }}</output>
    </Resizable.Root>
  </div>
</template>

<script setup lang="ts">
import { onMounted, useTemplateRef } from 'vue';
import type { ResizablePanelState } from '../../src/resizable';
import type { ContentLog } from '../resizable';

// The content of a panel. It reads the state of its panel in `setup`, and its panel in `onMounted`.
const props = defineProps<{ state: ResizablePanelState; log: ContentLog }>();
const element = useTemplateRef<HTMLElement>('element');
props.log.setup?.(props.state);
onMounted(() => props.log.mounted(element.value!.parentElement!));
</script>

<template>
  <div ref="element" />
</template>

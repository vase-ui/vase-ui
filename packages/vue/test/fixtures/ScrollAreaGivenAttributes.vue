<script setup lang="ts">
import { ScrollArea } from '../../src/scroll-area';
import PartInShape from './PartInShape.vue';
import { shapeOf, type GivenAttributesProps } from './partShape';

// A Scroll Area whose content overflows on both axes, for `testGivenAttributes`. CSS gives the sizes, so
// that the test gives each `class` and `style`.
const props = defineProps<GivenAttributesProps>();
</script>

<template>
  <div class="scroll-area-frame">
    <PartInShape :is="ScrollArea.Root" v-bind="shapeOf(props, 'ScrollArea.Root')">
      <PartInShape :is="ScrollArea.Viewport" v-bind="shapeOf(props, 'ScrollArea.Viewport')">
        <PartInShape :is="ScrollArea.Content" v-bind="shapeOf(props, 'ScrollArea.Content')">
          <div class="scroll-area-block" />
        </PartInShape>
      </PartInShape>
      <PartInShape :is="ScrollArea.Scrollbar" v-bind="shapeOf(props, 'ScrollArea.Scrollbar')">
        <PartInShape :is="ScrollArea.Thumb" v-bind="shapeOf(props, 'ScrollArea.Thumb')" />
      </PartInShape>
      <ScrollArea.Scrollbar orientation="horizontal"><ScrollArea.Thumb /></ScrollArea.Scrollbar>
      <PartInShape :is="ScrollArea.Corner" v-bind="shapeOf(props, 'ScrollArea.Corner')" />
    </PartInShape>
  </div>
</template>

<style>
.scroll-area-frame {
  display: grid;
  width: 100px;
  height: 100px;
}
.scroll-area-frame > * > * {
  width: 10px;
  height: 10px;
}
.scroll-area-frame > * > :has(.scroll-area-block) {
  width: 100px;
  height: 100px;
}
.scroll-area-block {
  width: 300px;
  height: 300px;
}
</style>

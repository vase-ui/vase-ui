<script setup lang="ts">
import { onMounted, useTemplateRef, type Component } from 'vue';
import { PreviewCard } from '../../src/preview-card';
import PartInShape from './PartInShape.vue';
import { shapeOf, type GivenAttributesProps } from './partShape';

// An open Preview Card with each of its parts, for `testGivenAttributes`. The popup has
// its place in the first frame. The input takes the focus then, for the option `popupTakesFocus`.
const props = defineProps<GivenAttributesProps>();
const input = useTemplateRef('input');
onMounted(() => requestAnimationFrame(() => input.value?.focus()));
</script>

<template>
  <PreviewCard.Root default-open>
    <PartInShape
      :is="PreviewCard.Trigger as Component"
      v-bind="shapeOf(props, 'PreviewCard.Trigger')"
    />
    <PreviewCard.Portal>
      <PartInShape :is="PreviewCard.Backdrop" v-bind="shapeOf(props, 'PreviewCard.Backdrop')" />
      <PartInShape :is="PreviewCard.Positioner" v-bind="shapeOf(props, 'PreviewCard.Positioner')">
        <PartInShape :is="PreviewCard.Popup" v-bind="shapeOf(props, 'PreviewCard.Popup')">
          <PartInShape :is="PreviewCard.Arrow" v-bind="shapeOf(props, 'PreviewCard.Arrow')" />
          <PartInShape :is="PreviewCard.Viewport" v-bind="shapeOf(props, 'PreviewCard.Viewport')" />
        </PartInShape>
      </PartInShape>
    </PreviewCard.Portal>
  </PreviewCard.Root>
  <input ref="input" aria-label="Input" />
</template>

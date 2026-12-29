<script setup lang="ts">
import { onMounted } from 'vue';
import { Toast } from '../../src/toast';
import PartInShape from './PartInShape.vue';
import { shapeOf, type GivenAttributesProps } from './partShape';

// A toast with each of its parts, for `testGivenAttributes`. The server renders it too. After the
// mount, the provider has a toast of the same id, which a press of the close button closes.
const props = defineProps<GivenAttributesProps>();
const toast = {
  id: 'a',
  type: 'success',
  positionerProps: {
    anchor: {
      getBoundingClientRect: () => DOMRect.fromRect({ x: 200, y: 200, width: 100, height: 20 }),
    },
  },
};
const manager = Toast.createToastManager();
onMounted(() => manager.add({ id: 'a', timeout: 0, onClose: props.onAct }));
</script>

<template>
  <Toast.Provider :toast-manager="manager">
    <PartInShape :is="Toast.Viewport" v-bind="shapeOf(props, 'Toast.Viewport')">
      <PartInShape :is="Toast.Positioner" v-bind="shapeOf(props, 'Toast.Positioner', { toast })">
        <PartInShape :is="Toast.Root" v-bind="shapeOf(props, 'Toast.Root', { toast })">
          <PartInShape :is="Toast.Arrow" v-bind="shapeOf(props, 'Toast.Arrow')" />
          <PartInShape :is="Toast.Content" v-bind="shapeOf(props, 'Toast.Content')">
            <PartInShape :is="Toast.Title" v-bind="shapeOf(props, 'Toast.Title')" />
            <PartInShape :is="Toast.Description" v-bind="shapeOf(props, 'Toast.Description')" />
            <PartInShape :is="Toast.Action" v-bind="shapeOf(props, 'Toast.Action')" />
            <PartInShape :is="Toast.Close" v-bind="shapeOf(props, 'Toast.Close')" />
          </PartInShape>
        </PartInShape>
      </PartInShape>
    </PartInShape>
  </Toast.Provider>
</template>

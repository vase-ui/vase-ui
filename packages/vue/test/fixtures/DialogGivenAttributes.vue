<script setup lang="ts">
import type { Component } from 'vue';
import { AlertDialog } from '../../src/alert-dialog';
import { Dialog } from '../../src/dialog';
import PartInShape from './PartInShape.vue';
import { shapeOf, type GivenAttributesProps } from './partShape';

// A Dialog with each of its parts, for `testGivenAttributes`. It is open for each part but its
// trigger. `AlertDialog.Trigger` has a root of its own.
const props = defineProps<GivenAttributesProps>();
</script>

<template>
  <AlertDialog.Root v-if="part === 'AlertDialog.Trigger'">
    <PartInShape
      :is="AlertDialog.Trigger as Component"
      v-bind="shapeOf(props, 'AlertDialog.Trigger')"
    />
  </AlertDialog.Root>
  <Dialog.Root v-else :default-open="part !== 'Dialog.Trigger'" :modal="false" @open-change="onAct">
    <PartInShape :is="Dialog.Trigger as Component" v-bind="shapeOf(props, 'Dialog.Trigger')" />
    <Dialog.Portal>
      <PartInShape :is="Dialog.Backdrop" v-bind="shapeOf(props, 'Dialog.Backdrop')" />
      <PartInShape :is="Dialog.Viewport" v-bind="shapeOf(props, 'Dialog.Viewport')">
        <!-- A focus of `Dialog.Close` at the open would come before the listeners of the test. -->
        <PartInShape
          :is="Dialog.Popup"
          v-bind="shapeOf(props, 'Dialog.Popup', { initialFocus: false })"
        >
          <PartInShape :is="Dialog.Title" v-bind="shapeOf(props, 'Dialog.Title')" />
          <PartInShape :is="Dialog.Description" v-bind="shapeOf(props, 'Dialog.Description')" />
          <PartInShape :is="Dialog.Close" v-bind="shapeOf(props, 'Dialog.Close')" />
        </PartInShape>
      </PartInShape>
    </Dialog.Portal>
  </Dialog.Root>
</template>

<script setup lang="ts">
import type { Component } from 'vue';
import { NavigationMenu } from '../../src/navigation-menu';
import PartInShape from './PartInShape.vue';
import { shapeOf, type GivenAttributesProps } from './partShape';

// A NavigationMenu with each of its parts, for `testGivenAttributes`. It is open for each part but
// its trigger.
const props = defineProps<GivenAttributesProps>();
</script>

<template>
  <PartInShape
    :is="NavigationMenu.Root as Component"
    v-bind="
      shapeOf(props, 'NavigationMenu.Root', {
        defaultValue: part === 'NavigationMenu.Trigger' ? null : 'one',
        onValueChange: onAct,
      })
    "
  >
    <PartInShape :is="NavigationMenu.List" v-bind="shapeOf(props, 'NavigationMenu.List')">
      <PartInShape
        :is="NavigationMenu.Item as Component"
        v-bind="shapeOf(props, 'NavigationMenu.Item', { value: 'one' })"
      >
        <PartInShape :is="NavigationMenu.Trigger" v-bind="shapeOf(props, 'NavigationMenu.Trigger')">
          One
          <PartInShape :is="NavigationMenu.Icon" v-bind="shapeOf(props, 'NavigationMenu.Icon')" />
        </PartInShape>
        <PartInShape
          :is="NavigationMenu.Content"
          v-bind="shapeOf(props, 'NavigationMenu.Content', { keepMounted: true })"
        >
          <PartInShape
            :is="NavigationMenu.Link"
            v-bind="shapeOf(props, 'NavigationMenu.Link', { href: '#one', closeOnClick: true })"
          />
        </PartInShape>
      </PartInShape>
    </PartInShape>
    <NavigationMenu.Portal>
      <PartInShape
        :is="NavigationMenu.Backdrop"
        v-bind="shapeOf(props, 'NavigationMenu.Backdrop')"
      />
      <PartInShape
        :is="NavigationMenu.Positioner"
        v-bind="shapeOf(props, 'NavigationMenu.Positioner')"
      >
        <PartInShape :is="NavigationMenu.Popup" v-bind="shapeOf(props, 'NavigationMenu.Popup')">
          <PartInShape :is="NavigationMenu.Arrow" v-bind="shapeOf(props, 'NavigationMenu.Arrow')" />
          <PartInShape
            :is="NavigationMenu.Viewport"
            v-bind="shapeOf(props, 'NavigationMenu.Viewport')"
          />
        </PartInShape>
      </PartInShape>
    </NavigationMenu.Portal>
  </PartInShape>
</template>

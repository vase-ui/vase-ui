<script setup lang="ts">
import { useAttrs } from 'vue';

// The root of a part that renders its `element` slot. Vue adds the attributes of the developer to
// this component as it adds them to an element, and the slot gets them all as one object.
defineOptions({ inheritAttrs: false });
defineSlots<{ default(scope: { props: Record<string, unknown> }): unknown }>();

const attrs = useAttrs();
</script>

<template>
  <slot :props="{ ...attrs }" />
</template>

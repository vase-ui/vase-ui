<script setup lang="ts">
import { mergeProps, useAttrs } from 'vue';

// The root of a part that renders its `element` slot. Vue adds the attributes of the developer to
// this component as it adds them to an element, and the slot gets them with those of the part as one
// object. The part gives its attributes as a function, because Vue tracks each key of `attrs`.
defineOptions({ inheritAttrs: false });
defineProps<{ ownProps: () => Record<string, unknown> }>();
defineSlots<{ default(scope: { props: Record<string, unknown> }): unknown }>();

const attrs = useAttrs();
</script>

<template>
  <slot :props="mergeProps(ownProps(), attrs)" />
</template>

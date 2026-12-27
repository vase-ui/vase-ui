<script setup lang="ts">
import { Menu } from '../../src/menu';

// The second trigger is in the first root, and its handle gives it to the second root.
defineProps<{ outer: { disabled: boolean } }>();
const handle = Menu.createHandle();
</script>

<template>
  <Menu.Root :disabled="outer.disabled">
    <Menu.Trigger data-testid="outer">Outer</Menu.Trigger>
    <Menu.Trigger data-testid="detached" :handle="handle">Detached</Menu.Trigger>
  </Menu.Root>
  <Menu.Root :handle="handle" :disabled="!outer.disabled" />
</template>

<!-- @strictTemplates true -->
<script setup lang="ts">
import type { Component } from 'vue';
import { Combobox, type ItemLabel } from '@vase-ui/vue/combobox';
import { Select, type SelectItems } from '@vase-ui/vue/select';
import { Toast } from '@vase-ui/vue/toast';

// The async factory of Vue 3.6 can return any Vapor component.
type LabelComponent = typeof import('vue') extends {
  defineVaporAsyncComponent: (...args: never[]) => infer T;
}
  ? T
  : Component;
declare const label: LabelComponent;
const items: SelectItems = { apple: label };
const zero: ItemLabel = 0;
Toast.createToastManager().add({ title: label });
</script>

<template>
  <Select.Root :items="items">
    <Select.Value :placeholder="label" />
  </Select.Root>
  <Combobox.Value :placeholder="label" />
  <Combobox.Value :placeholder="zero" />
</template>

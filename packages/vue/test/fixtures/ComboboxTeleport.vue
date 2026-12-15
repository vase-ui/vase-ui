<script setup lang="ts">
import { shallowRef } from 'vue';
import { Combobox } from '../../src/combobox';

defineProps<{ root: Record<string, unknown>; field: string }>();
const outside = shallowRef(false);
defineExpose({ outside });
</script>

<template>
  <div id="before-list" />
  <Combobox.Root inline v-bind="root">
    <Combobox.Input data-testid="input" />
    <Combobox.List>
      <Combobox.Item value="a" data-testid="item-a">a</Combobox.Item>
      <div>
        <Teleport to="#before-list" :disabled="!outside">
          <form>
            <input type="hidden" :name="field" />
            <Combobox.Group>
              <Combobox.Item value="x" data-testid="item-x">x</Combobox.Item>
            </Combobox.Group>
          </form>
        </Teleport>
      </div>
      <Combobox.Item value="b" data-testid="item-b">b</Combobox.Item>
      <Combobox.Item value="c" data-testid="item-c">c</Combobox.Item>
    </Combobox.List>
  </Combobox.Root>
</template>

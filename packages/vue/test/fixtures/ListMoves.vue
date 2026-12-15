<script setup lang="ts">
import { shallowRef } from 'vue';

const names = shallowRef(['a', 'b', 'c']);
const outside = shallowRef(false);
defineExpose({ names, outside });
</script>

<template>
  <div id="before-list" />
  <div data-list>
    <section>
      <Teleport to="#before-list" :disabled="!outside">
        <div v-for="name in names" :key="name">{{ name }}</div>
      </Teleport>
    </section>
  </div>
</template>

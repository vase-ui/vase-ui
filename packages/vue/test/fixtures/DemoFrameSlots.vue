<script setup lang="ts">
import DemoFrame from '../../../../docs/.vitepress/components/DemoFrame.vue';
import DemoSource from '../../../../docs/.vitepress/components/DemoSource.vue';

defineProps<{ only?: string; resize?: boolean; sources?: boolean }>();
</script>

<template>
  <div>
    <div v-if="resize" style="height: 2000px" />
    <DemoFrame>
      <template v-if="only !== 'tailwind'" #default>
        <div v-if="resize" style="height: 100px" />
        <template v-else>CSS Modules demo</template>
      </template>
      <template v-if="only !== 'css-modules'" #tailwind>
        <div v-if="resize" style="height: 400px" />
        <template v-else>Tailwind demo</template>
      </template>
    </DemoFrame>
    <template v-if="sources">
      <DemoSource variant="css-modules">CSS Modules source</DemoSource>
      <DemoSource variant="tailwind">Tailwind source</DemoSource>
    </template>
  </div>
</template>

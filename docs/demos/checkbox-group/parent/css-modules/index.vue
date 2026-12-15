<script setup lang="ts">
import { ref, useId } from 'vue';
import { Checkbox } from '@vase-ui/vue/checkbox';
import { CheckboxGroup } from '@vase-ui/vue/checkbox-group';
import styles from './index.module.css';

const fruits = ['fuji-apple', 'gala-apple', 'granny-smith-apple'];

const id = useId();
const value = ref<string[]>([]);
</script>

<template>
  <CheckboxGroup
    v-model="value"
    :aria-labelledby="id"
    :all-values="fruits"
    :class="styles.CheckboxGroup"
    :style="{ marginLeft: '1rem' }"
  >
    <label :class="styles.Item" :id="id" :style="{ marginLeft: '-1rem' }">
      <Checkbox parent>
        <template #element="{ props, elementRef, state }">
          <span :class="styles.Box">
            <input v-bind="props" :ref="elementRef" :class="styles.Checkbox" />
            <span :class="styles.Indicator">
              <svg
                v-if="state.indeterminate"
                width="12"
                height="12"
                viewBox="0 0 24 24"
                fill="currentColor"
                stroke-width="1"
                style="display: block"
              >
                <line
                  x1="3"
                  y1="12"
                  x2="21"
                  y2="12"
                  stroke="currentColor"
                  vector-effect="non-scaling-stroke"
                />
              </svg>
              <svg
                v-else
                width="16"
                height="16"
                viewBox="0 0 16 16"
                fill="none"
                stroke="currentColor"
                style="display: block"
              >
                <path d="m2.5 8.5 4 4 7-9" />
              </svg>
            </span>
          </span>
        </template>
      </Checkbox>
      Apples
    </label>

    <label :class="styles.Item">
      <span :class="styles.Box">
        <Checkbox value="fuji-apple" :class="styles.Checkbox" />
        <span :class="styles.Indicator"
          ><svg
            width="16"
            height="16"
            viewBox="0 0 16 16"
            fill="none"
            stroke="currentColor"
            style="display: block"
          >
            <path d="m2.5 8.5 4 4 7-9" /></svg
        ></span>
      </span>
      Fuji
    </label>

    <label :class="styles.Item">
      <span :class="styles.Box">
        <Checkbox value="gala-apple" :class="styles.Checkbox" />
        <span :class="styles.Indicator"
          ><svg
            width="16"
            height="16"
            viewBox="0 0 16 16"
            fill="none"
            stroke="currentColor"
            style="display: block"
          >
            <path d="m2.5 8.5 4 4 7-9" /></svg
        ></span>
      </span>
      Gala
    </label>

    <label :class="styles.Item">
      <span :class="styles.Box">
        <Checkbox value="granny-smith-apple" :class="styles.Checkbox" />
        <span :class="styles.Indicator"
          ><svg
            width="16"
            height="16"
            viewBox="0 0 16 16"
            fill="none"
            stroke="currentColor"
            style="display: block"
          >
            <path d="m2.5 8.5 4 4 7-9" /></svg
        ></span>
      </span>
      Granny Smith
    </label>
  </CheckboxGroup>
</template>

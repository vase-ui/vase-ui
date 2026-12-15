<script setup lang="ts">
import { useId } from 'vue';
import { Checkbox } from '@vase-ui/vue/checkbox';
import { CheckboxGroup } from '@vase-ui/vue/checkbox-group';
import styles from './index.module.css';

const id = useId();
</script>

<template>
  <CheckboxGroup
    :aria-labelledby="id"
    :default-value="['fuji-apple']"
    :class="styles.CheckboxGroup"
  >
    <div :class="styles.Caption" :id="id">Apples</div>

    <label :class="styles.Item">
      <span :class="styles.Box">
        <Checkbox name="apple" value="fuji-apple" :class="styles.Checkbox" />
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
        <Checkbox name="apple" value="gala-apple" :class="styles.Checkbox" />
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
        <Checkbox name="apple" value="granny-smith-apple" :class="styles.Checkbox" />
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

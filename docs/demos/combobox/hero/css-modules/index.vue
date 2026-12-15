<script setup lang="ts">
import { useId } from 'vue';
import { Combobox } from '@vase-ui/vue/combobox';
import styles from './index.module.css';

const id = useId();

interface Fruit {
  label: string;
  value: string;
}

const fruits: Fruit[] = [
  { label: 'Apple', value: 'apple' },
  { label: 'Banana', value: 'banana' },
  { label: 'Orange', value: 'orange' },
  { label: 'Pineapple', value: 'pineapple' },
  { label: 'Grape', value: 'grape' },
  { label: 'Mango', value: 'mango' },
  { label: 'Strawberry', value: 'strawberry' },
  { label: 'Blueberry', value: 'blueberry' },
  { label: 'Raspberry', value: 'raspberry' },
  { label: 'Blackberry', value: 'blackberry' },
  { label: 'Cherry', value: 'cherry' },
  { label: 'Peach', value: 'peach' },
  { label: 'Pear', value: 'pear' },
  { label: 'Plum', value: 'plum' },
  { label: 'Kiwi', value: 'kiwi' },
  { label: 'Watermelon', value: 'watermelon' },
  { label: 'Cantaloupe', value: 'cantaloupe' },
  { label: 'Honeydew', value: 'honeydew' },
  { label: 'Papaya', value: 'papaya' },
  { label: 'Guava', value: 'guava' },
  { label: 'Lychee', value: 'lychee' },
  { label: 'Pomegranate', value: 'pomegranate' },
  { label: 'Apricot', value: 'apricot' },
  { label: 'Grapefruit', value: 'grapefruit' },
  { label: 'Passionfruit', value: 'passionfruit' },
];

const popupHiddenClass = styles.PopupHidden;
</script>

<template>
  <Combobox.Root :items="fruits">
    <div :class="styles.Label">
      <label :for="id">Choose a fruit</label>
      <Combobox.InputGroup :class="styles.InputGroup">
        <Combobox.Input :id="id" placeholder="e.g. Apple" :class="styles.Input" />
        <div :class="styles.ActionButtons">
          <Combobox.Clear :class="styles.Clear" aria-label="Clear selection">
            <svg
              width="16"
              height="16"
              viewBox="0 0 16 16"
              style="display: block"
              fill="none"
              stroke="currentColor"
              stroke-linecap="square"
              stroke-linejoin="round"
            >
              <path d="m4.5 4.5 7 7m-7 0 7-7" />
            </svg>
          </Combobox.Clear>
          <Combobox.Trigger :id="`${id}-trigger`" :class="styles.Trigger" aria-label="Open popup">
            <svg
              width="16"
              height="16"
              viewBox="0 0 16 16"
              style="display: block"
              fill="currentColor"
            >
              <path d="M12 6H4l4 4.5z" />
            </svg>
          </Combobox.Trigger>
        </div>
      </Combobox.InputGroup>
    </div>

    <Combobox.Portal>
      <Combobox.Positioner :class="styles.Positioner" :side-offset="4">
        <Transition :enter-from-class="popupHiddenClass" :leave-to-class="popupHiddenClass">
          <Combobox.Popup :class="styles.Popup">
            <Combobox.Empty>
              <div :class="styles.Empty">No fruits found.</div>
            </Combobox.Empty>
            <Combobox.List :class="styles.List">
              <template #item="{ item }">
                <Combobox.Item v-slot="{ state }" :value="item" :class="styles.Item">
                  <span v-if="state.selected" :class="styles.ItemIndicator">
                    <svg
                      width="16"
                      height="16"
                      viewBox="0 0 16 16"
                      style="display: block"
                      fill="none"
                      stroke="currentColor"
                    >
                      <path d="m2.5 8.5 4 4 7-9" />
                    </svg>
                  </span>
                  <span :class="styles.ItemText">{{ item.label }}</span>
                </Combobox.Item>
              </template>
            </Combobox.List>
          </Combobox.Popup>
        </Transition>
      </Combobox.Positioner>
    </Combobox.Portal>
  </Combobox.Root>
</template>

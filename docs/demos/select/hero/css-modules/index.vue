<script setup lang="ts">
import { Select } from '@vase-ui/vue/select';
import styles from './index.module.css';

const apples = [
  { label: 'Gala', value: 'gala' },
  { label: 'Fuji', value: 'fuji' },
  { label: 'Honeycrisp', value: 'honeycrisp' },
  { label: 'Granny Smith', value: 'granny-smith' },
  { label: 'Pink Lady', value: 'pink-lady' },
];

const popupHiddenClass = styles.PopupHidden;
</script>

<template>
  <div :class="styles.Field">
    <Select.Root :items="apples">
      <Select.Label :class="styles.Label">Apple</Select.Label>
      <Select.Trigger :class="styles.Select">
        <Select.Value :class="styles.Value" placeholder="Select apple" />
        <Select.Icon>
          <svg
            width="16"
            height="16"
            viewBox="0 0 16 16"
            style="display: block"
            fill="currentColor"
          >
            <path d="M11 10H5l3 3.5zm0-4H5l3-3.5z" />
          </svg>
        </Select.Icon>
      </Select.Trigger>
      <Select.Portal>
        <Select.Positioner :class="styles.Positioner" :side-offset="4">
          <Transition :enter-from-class="popupHiddenClass" :leave-to-class="popupHiddenClass">
            <Select.Popup :class="styles.Popup">
              <Select.ScrollUpArrow :class="styles.ScrollUpArrow">
                <svg
                  width="16"
                  height="16"
                  viewBox="0 0 16 16"
                  style="display: block"
                  fill="currentColor"
                >
                  <path d="M12 10H4l4-4.5z" />
                </svg>
              </Select.ScrollUpArrow>
              <Select.List :class="styles.List">
                <Select.Item
                  v-for="{ label, value } in apples"
                  :key="label"
                  :value="value"
                  :class="styles.Item"
                  v-slot="{ state }"
                >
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
                  <Select.ItemText :class="styles.ItemText">{{ label }}</Select.ItemText>
                </Select.Item>
              </Select.List>
              <Select.ScrollDownArrow :class="styles.ScrollDownArrow">
                <svg
                  width="16"
                  height="16"
                  viewBox="0 0 16 16"
                  style="display: block"
                  fill="currentColor"
                >
                  <path d="M12 6H4l4 4.5z" />
                </svg>
              </Select.ScrollDownArrow>
            </Select.Popup>
          </Transition>
        </Select.Positioner>
      </Select.Portal>
    </Select.Root>
  </div>
</template>

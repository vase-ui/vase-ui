<script setup lang="ts">
import { Select } from '@vase-ui/vue/select';
import styles from './index.module.css';

const groupedProduce = [
  {
    value: 'Fruits',
    items: [
      { value: 'apple', label: 'Apple' },
      { value: 'banana', label: 'Banana' },
      { value: 'mango', label: 'Mango' },
      { value: 'kiwi', label: 'Kiwi' },
      { value: 'grape', label: 'Grape' },
      { value: 'orange', label: 'Orange' },
      { value: 'strawberry', label: 'Strawberry' },
      { value: 'watermelon', label: 'Watermelon' },
    ],
  },
  {
    value: 'Vegetables',
    items: [
      { value: 'broccoli', label: 'Broccoli' },
      { value: 'carrot', label: 'Carrot' },
      { value: 'cauliflower', label: 'Cauliflower' },
      { value: 'cucumber', label: 'Cucumber' },
      { value: 'kale', label: 'Kale' },
      { value: 'pepper', label: 'Bell pepper' },
      { value: 'spinach', label: 'Spinach' },
      { value: 'zucchini', label: 'Zucchini' },
    ],
  },
];

const popupHiddenClass = styles.PopupHidden;
</script>

<template>
  <div :class="styles.Field">
    <Select.Root :items="groupedProduce">
      <Select.Label :class="styles.Label">Produce</Select.Label>
      <Select.Trigger :class="styles.Select">
        <Select.Value :class="styles.Value" placeholder="Select produce" />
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
                <template v-for="(group, index) in groupedProduce" :key="group.value">
                  <Select.Group :class="styles.Group">
                    <Select.GroupLabel :class="styles.GroupLabel">{{
                      group.value
                    }}</Select.GroupLabel>
                    <Select.Item
                      v-for="item in group.items"
                      :key="item.value"
                      :value="item.value"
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
                      <Select.ItemText :class="styles.ItemText">{{ item.label }}</Select.ItemText>
                    </Select.Item>
                  </Select.Group>
                  <Select.Separator
                    v-if="index < groupedProduce.length - 1"
                    :class="styles.Separator"
                  />
                </template>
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

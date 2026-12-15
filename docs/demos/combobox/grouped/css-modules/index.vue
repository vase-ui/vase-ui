<script setup lang="ts">
import { useId } from 'vue';
import { Combobox } from '@vase-ui/vue/combobox';
import styles from './index.module.css';

const id = useId();

interface Produce {
  id: string;
  label: string;
  group: 'Fruits' | 'Vegetables';
}

interface ProduceGroup {
  value: string;
  items: Produce[];
}

const produceData: Produce[] = [
  { id: 'fruit-apple', label: 'Apple', group: 'Fruits' },
  { id: 'fruit-banana', label: 'Banana', group: 'Fruits' },
  { id: 'fruit-mango', label: 'Mango', group: 'Fruits' },
  { id: 'fruit-kiwi', label: 'Kiwi', group: 'Fruits' },
  { id: 'fruit-grape', label: 'Grape', group: 'Fruits' },
  { id: 'fruit-orange', label: 'Orange', group: 'Fruits' },
  { id: 'fruit-strawberry', label: 'Strawberry', group: 'Fruits' },
  { id: 'fruit-watermelon', label: 'Watermelon', group: 'Fruits' },
  { id: 'veg-broccoli', label: 'Broccoli', group: 'Vegetables' },
  { id: 'veg-carrot', label: 'Carrot', group: 'Vegetables' },
  { id: 'veg-cauliflower', label: 'Cauliflower', group: 'Vegetables' },
  { id: 'veg-cucumber', label: 'Cucumber', group: 'Vegetables' },
  { id: 'veg-kale', label: 'Kale', group: 'Vegetables' },
  { id: 'veg-pepper', label: 'Bell pepper', group: 'Vegetables' },
  { id: 'veg-spinach', label: 'Spinach', group: 'Vegetables' },
  { id: 'veg-zucchini', label: 'Zucchini', group: 'Vegetables' },
];

function groupProduce(items: Produce[]): ProduceGroup[] {
  const groups: Record<string, Produce[]> = {};
  items.forEach((item) => {
    (groups[item.group] ??= []).push(item);
  });
  const order = ['Fruits', 'Vegetables'];
  return order.map((value) => ({ value, items: groups[value] ?? [] }));
}

const groupedProduce: ProduceGroup[] = groupProduce(produceData);

const popupHiddenClass = styles.PopupHidden;
</script>

<template>
  <Combobox.Root :items="groupedProduce">
    <div :class="styles.Label">
      <label :for="id">Select produce</label>
      <Combobox.InputGroup :class="styles.InputGroup">
        <Combobox.Input placeholder="e.g. Mango" :class="styles.Input" :id="id" />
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
              <div :class="styles.Empty">No produce found.</div>
            </Combobox.Empty>
            <Combobox.List :class="styles.List">
              <template #item="{ item: group }">
                <Combobox.Group :class="styles.Group">
                  <Combobox.GroupLabel :class="styles.GroupLabel">
                    {{ group.value }}
                  </Combobox.GroupLabel>
                  <template v-for="item in group.items" :key="item.value">
                    <Combobox.Item v-slot="{ state }" :class="styles.Item" :value="item">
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
                </Combobox.Group>
              </template>
            </Combobox.List>
          </Combobox.Popup>
        </Transition>
      </Combobox.Positioner>
    </Combobox.Portal>
  </Combobox.Root>
</template>

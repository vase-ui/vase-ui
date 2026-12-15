<script setup lang="ts">
import { shallowRef } from 'vue';
import { Menu } from '@vase-ui/vue/menu';
import styles from './index.module.css';

const value = shallowRef('date');
const showMinimap = shallowRef(true);
const showSearch = shallowRef(true);
const showSidebar = shallowRef(false);

const popupHiddenClass = styles.PopupHidden;
</script>

<template>
  <Menu.Root>
    <Menu.Trigger :class="styles.Button">
      View
      <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor" style="display: block">
        <path d="M12 6H4l4 4.5z" />
      </svg>
    </Menu.Trigger>
    <Menu.Portal>
      <Menu.Positioner :class="styles.Positioner" :side-offset="8" align="start">
        <Transition :enter-from-class="popupHiddenClass" :leave-to-class="popupHiddenClass">
          <Menu.Popup :class="styles.Popup">
            <Menu.RadioGroup v-model="value">
              <Menu.GroupLabel :class="styles.GroupLabel">Sort</Menu.GroupLabel>
              <Menu.RadioItem :class="styles.RadioItem" value="date" v-slot="{ state }">
                <span v-if="state.checked" :class="styles.RadioItemIndicator">
                  <svg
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
                <span :class="styles.RadioItemText">Date</span>
              </Menu.RadioItem>
              <Menu.RadioItem :class="styles.RadioItem" value="name" v-slot="{ state }">
                <span v-if="state.checked" :class="styles.RadioItemIndicator">
                  <svg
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
                <span :class="styles.RadioItemText">Name</span>
              </Menu.RadioItem>
              <Menu.RadioItem :class="styles.RadioItem" value="type" v-slot="{ state }">
                <span v-if="state.checked" :class="styles.RadioItemIndicator">
                  <svg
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
                <span :class="styles.RadioItemText">Type</span>
              </Menu.RadioItem>
            </Menu.RadioGroup>

            <Menu.Separator :class="styles.Separator" />

            <Menu.Group>
              <Menu.GroupLabel :class="styles.GroupLabel">Workspace</Menu.GroupLabel>
              <Menu.CheckboxItem
                v-model="showMinimap"
                :class="styles.CheckboxItem"
                v-slot="{ state }"
              >
                <span v-if="state.checked" :class="styles.CheckboxItemIndicator">
                  <svg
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
                <span :class="styles.CheckboxItemText">Minimap</span>
              </Menu.CheckboxItem>
              <Menu.CheckboxItem
                v-model="showSearch"
                :class="styles.CheckboxItem"
                v-slot="{ state }"
              >
                <span v-if="state.checked" :class="styles.CheckboxItemIndicator">
                  <svg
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
                <span :class="styles.CheckboxItemText">Search</span>
              </Menu.CheckboxItem>
              <Menu.CheckboxItem
                v-model="showSidebar"
                :class="styles.CheckboxItem"
                v-slot="{ state }"
              >
                <span v-if="state.checked" :class="styles.CheckboxItemIndicator">
                  <svg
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
                <span :class="styles.CheckboxItemText">Sidebar</span>
              </Menu.CheckboxItem>
            </Menu.Group>
          </Menu.Popup>
        </Transition>
      </Menu.Positioner>
    </Menu.Portal>
  </Menu.Root>
</template>

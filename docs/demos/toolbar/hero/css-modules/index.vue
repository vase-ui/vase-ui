<script setup lang="ts">
import { Select } from '@vase-ui/vue/select';
import { Toggle } from '@vase-ui/vue/toggle';
import { ToggleGroup } from '@vase-ui/vue/toggle-group';
import { Toolbar } from '@vase-ui/vue/toolbar';
import styles from './index.module.css';

const popupHiddenClass = styles.PopupHidden;
</script>

<template>
  <Toolbar.Root :class="styles.Toolbar">
    <ToggleGroup :class="styles.Group" aria-label="Alignment">
      <Toolbar.Button aria-label="Align left" :class="styles.Button">
        <template #element="{ props, elementRef }">
          <Toggle v-bind="props" :ref="elementRef" value="align-left">Align Left</Toggle>
        </template>
      </Toolbar.Button>
      <Toolbar.Button aria-label="Align right" :class="styles.Button">
        <template #element="{ props, elementRef }">
          <Toggle v-bind="props" :ref="elementRef" value="align-right">Align Right</Toggle>
        </template>
      </Toolbar.Button>
    </ToggleGroup>
    <Toolbar.Separator :class="styles.Separator" />
    <Toolbar.Group :class="styles.Group" aria-label="Numerical format">
      <Toolbar.Button :class="styles.Button" aria-label="Format as currency">$</Toolbar.Button>
      <Toolbar.Button :class="styles.Button" aria-label="Format as percent">%</Toolbar.Button>
    </Toolbar.Group>
    <Toolbar.Separator :class="styles.Separator" />
    <Select.Root default-value="Helvetica">
      <Toolbar.Button :class="styles.Button" aria-label="Font">
        <template #element="{ props, elementRef }">
          <Select.Trigger v-bind="props" :ref="elementRef">
            <Select.Value />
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
        </template>
      </Toolbar.Button>
      <Select.Portal>
        <Select.Positioner
          :class="styles.Positioner"
          :side-offset="4"
          :align-item-with-trigger="false"
        >
          <Transition :enter-from-class="popupHiddenClass" :leave-to-class="popupHiddenClass">
            <Select.Popup :class="styles.Popup">
              <Select.Item :class="styles.Item" value="Helvetica" v-slot="{ state }">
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
                <Select.ItemText :class="styles.ItemText">Helvetica</Select.ItemText>
              </Select.Item>
              <Select.Item :class="styles.Item" value="Arial" v-slot="{ state }">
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
                <Select.ItemText :class="styles.ItemText">Arial</Select.ItemText>
              </Select.Item>
            </Select.Popup>
          </Transition>
        </Select.Positioner>
      </Select.Portal>
    </Select.Root>
    <Toolbar.Separator :class="styles.Separator" />
    <Toolbar.Link :class="styles.Link" href="#">Edited 51m ago</Toolbar.Link>
  </Toolbar.Root>
</template>

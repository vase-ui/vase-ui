<script setup lang="ts">
import { Select } from '@vase-ui/vue/select';
import styles from './index.module.css';

const languages = {
  javascript: 'JavaScript',
  typescript: 'TypeScript',
  python: 'Python',
  java: 'Java',
  csharp: 'C#',
  php: 'PHP',
  cpp: 'C++',
  rust: 'Rust',
  go: 'Go',
  swift: 'Swift',
};

type Language = keyof typeof languages;

const values = Object.keys(languages) as Language[];

function renderValue(value: Language[]) {
  if (value.length === 0) {
    return 'Select languages';
  }

  const firstLanguage = languages[value[0]];
  const additionalLanguages = value.length > 1 ? ` (+${value.length - 1} more)` : '';
  return firstLanguage + additionalLanguages;
}

const popupHiddenClass = styles.PopupHidden;
</script>

<template>
  <div :class="styles.Field">
    <Select.Root multiple :default-value="['javascript', 'typescript']">
      <Select.Label :class="styles.Label">Languages</Select.Label>
      <Select.Trigger :class="styles.Select">
        <Select.Value v-slot="{ value }" :class="styles.Value">
          {{ renderValue(value) }}
        </Select.Value>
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
        <Select.Positioner
          :class="styles.Positioner"
          :side-offset="4"
          :align-item-with-trigger="false"
        >
          <Transition :enter-from-class="popupHiddenClass" :leave-to-class="popupHiddenClass">
            <Select.Popup :class="styles.Popup">
              <Select.Item
                v-for="value in values"
                :key="value"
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
                <Select.ItemText :class="styles.ItemText">{{ languages[value] }}</Select.ItemText>
              </Select.Item>
            </Select.Popup>
          </Transition>
        </Select.Positioner>
      </Select.Portal>
    </Select.Root>
  </div>
</template>

<script setup lang="ts">
import { computed, reactive, ref, shallowRef } from 'vue';
import { Accordion } from '../../src/accordion';
import { Combobox } from '../../src/combobox';
import { Menu } from '../../src/menu';
import { NavigationMenu } from '../../src/navigation-menu';
import { Radio } from '../../src/radio';
import { RadioGroup } from '../../src/radio-group';
import { Select } from '../../src/select';
import { Tabs } from '../../src/tabs';

type Person = { name: string };

// A part with two items, Ann and Bob, whose values are objects. Its model starts with Ann. With
// `deep` in `model`, the model gives reactive proxies and the items have the plain objects. With
// `items`, the items have the proxies and the model has the plain object. The `<output>` shows the
// names in the model, and `updates` counts the updates of the model.
const { part, multiple, deep } = defineProps<{
  part: 'select' | 'combobox' | 'menu' | 'radio' | 'tabs' | 'accordion' | 'navigation-menu';
  multiple?: boolean;
  deep: 'model' | 'items';
}>();
const plain: Person[] = [{ name: 'Ann' }, { name: 'Bob' }];
const people = deep === 'items' ? reactive(plain) : plain;
const first = multiple || part === 'accordion' ? [plain[0]] : plain[0];
const value = deep === 'model' ? ref<any>(first) : shallowRef<any>(first);
const updates = shallowRef(0);
const model = computed({
  get: () => value.value,
  set(next) {
    value.value = next;
    updates.value += 1;
  },
});
defineExpose({ updates });
const names = computed(() =>
  [value.value].flat().map((person: Person | null) => person?.name ?? 'none'),
);
const nameOf = (person: Person) => person.name;
</script>

<template>
  <output>{{ names.join() }}</output>
  <Select.Root
    v-if="part === 'select'"
    v-model="model"
    :multiple="multiple"
    :item-to-string-label="nameOf"
  >
    <Select.Trigger data-testid="trigger">Open</Select.Trigger>
    <Select.Portal>
      <Select.Positioner :align-item-with-trigger="false">
        <Select.Popup>
          <Select.Item v-for="person in people" :key="person.name" :value="person">
            {{ person.name }}
          </Select.Item>
        </Select.Popup>
      </Select.Positioner>
    </Select.Portal>
  </Select.Root>
  <Combobox.Root
    v-else-if="part === 'combobox'"
    v-model="model"
    :items="people"
    :multiple="multiple"
    :item-to-string-label="nameOf"
  >
    <Combobox.Input aria-label="Person" />
    <Combobox.Trigger data-testid="trigger">Open</Combobox.Trigger>
    <Combobox.Portal>
      <Combobox.Positioner>
        <Combobox.Popup>
          <Combobox.List>
            <Combobox.Item v-for="person in people" :key="person.name" :value="person">
              {{ person.name }}
            </Combobox.Item>
          </Combobox.List>
        </Combobox.Popup>
      </Combobox.Positioner>
    </Combobox.Portal>
  </Combobox.Root>
  <Menu.Root v-else-if="part === 'menu'">
    <Menu.Trigger data-testid="trigger">Open</Menu.Trigger>
    <Menu.Portal>
      <Menu.Positioner>
        <Menu.Popup>
          <Menu.RadioGroup v-model="model">
            <Menu.RadioItem v-for="person in people" :key="person.name" :value="person">
              {{ person.name }}
            </Menu.RadioItem>
          </Menu.RadioGroup>
        </Menu.Popup>
      </Menu.Positioner>
    </Menu.Portal>
  </Menu.Root>
  <RadioGroup v-else-if="part === 'radio'" v-model="model">
    <label v-for="person in people" :key="person.name">
      <Radio :value="person" /> {{ person.name }}
    </label>
  </RadioGroup>
  <Tabs.Root v-else-if="part === 'tabs'" v-model="model">
    <Tabs.List>
      <Tabs.Tab v-for="person in people" :key="person.name" :value="person">
        {{ person.name }}
      </Tabs.Tab>
    </Tabs.List>
    <Tabs.Panel v-for="person in people" :key="person.name" :value="person" class="content">
      {{ person.name }} content
    </Tabs.Panel>
  </Tabs.Root>
  <Accordion.Root v-else-if="part === 'accordion'" v-model="model" :multiple="multiple">
    <Accordion.Item v-for="person in people" :key="person.name" :value="person">
      <Accordion.Header>
        <Accordion.Trigger>{{ person.name }}</Accordion.Trigger>
      </Accordion.Header>
      <Accordion.Panel class="content">{{ person.name }} content</Accordion.Panel>
    </Accordion.Item>
  </Accordion.Root>
  <NavigationMenu.Root v-else v-model="model">
    <NavigationMenu.List>
      <NavigationMenu.Item v-for="person in people" :key="person.name" :value="person">
        <NavigationMenu.Trigger
          >{{ person.name }} <NavigationMenu.Icon><svg /></NavigationMenu.Icon
        ></NavigationMenu.Trigger>
        <NavigationMenu.Content class="content">{{ person.name }} content</NavigationMenu.Content>
      </NavigationMenu.Item>
    </NavigationMenu.List>
    <NavigationMenu.Portal>
      <NavigationMenu.Positioner>
        <NavigationMenu.Popup>
          <NavigationMenu.Viewport />
        </NavigationMenu.Popup>
      </NavigationMenu.Positioner>
    </NavigationMenu.Portal>
  </NavigationMenu.Root>
</template>

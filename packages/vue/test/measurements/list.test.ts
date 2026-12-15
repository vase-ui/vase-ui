// Measurements for the list of Combobox, Menu, Menubar and Select, with plain Vue and no code of
// the library. Each one states what Vue does, so that the list has code only where Vue does not do
// it.
import { expect, test } from 'vitest';
import { createApp, defineComponent, h, nextTick, onMounted, onUnmounted, shallowRef } from 'vue';

test('a keyed reorder of a `v-for` moves the elements in their parent, and mounts and unmounts no item', async () => {
  const mounts: string[] = [];
  const Item = defineComponent({
    props: { name: { type: String, required: true } },
    setup(props) {
      onMounted(() => mounts.push(`mount ${props.name}`));
      onUnmounted(() => mounts.push(`unmount ${props.name}`));
      return () => h('div', props.name);
    },
  });
  const names = shallowRef(['a', 'b', 'c']);
  const list = document.body.appendChild(document.createElement('div'));
  const app = createApp({
    setup: () => () => names.value.map((name) => h(Item, { key: name, name })),
  });
  app.mount(list);
  const before = [...list.children];
  mounts.length = 0;
  names.value = ['c', 'a', 'b'];
  await nextTick();
  expect([...list.children].map((each) => before.indexOf(each))).toEqual([2, 0, 1]);
  expect(mounts).toEqual([]);
  app.unmount();
  list.remove();
});

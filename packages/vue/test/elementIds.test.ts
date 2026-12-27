import { describe, expect, test } from 'vitest';
import { nextTick, reactive } from 'vue';
import PartsNamedById from './fixtures/PartsNamedById.vue';
import TwoLabels from './fixtures/TwoLabels.vue';
import { hydrate, mount, renderOnServer, settle } from './render';
import { waitFor } from './waitFor';

interface Scene {
  id?: string | null | undefined;
  shown?: boolean;
}

// For each family of `PartsNamedById.vue`, the parts that each attribute names.
const FAMILIES: Record<string, Record<string, string[]>> = {
  accordion: { 'aria-labelledby': ['trigger'] },
  'accordion panel': { 'aria-controls': ['panel'] },
  collapsible: { 'aria-controls': ['panel'] },
  combobox: { 'aria-labelledby': ['label'] },
  'combobox group': { 'aria-labelledby': ['label'] },
  dialog: { 'aria-labelledby': ['title'], 'aria-describedby': ['description'] },
  field: { 'aria-labelledby': ['label'], 'aria-describedby': ['description', 'error'] },
  fieldset: { 'aria-labelledby': ['legend'] },
  menu: { 'aria-labelledby': ['label'] },
  meter: { 'aria-labelledby': ['label'] },
  popover: { 'aria-labelledby': ['title'], 'aria-describedby': ['description'] },
  progress: { 'aria-labelledby': ['label'] },
  select: { 'aria-labelledby': ['label'] },
  'select group': { 'aria-labelledby': ['label'] },
  slider: { 'aria-labelledby': ['label'] },
  tabs: { 'aria-labelledby': ['tab'] },
  'tabs panel': { 'aria-controls': ['panel'] },
  toast: { 'aria-labelledby': ['title'], 'aria-describedby': ['description'] },
};
const families = Object.keys(FAMILIES);

/** Expects that each attribute of `family` holds the ids that `idOf` gives for its parts. */
function expectNamed(family: string, idOf: (part: string) => string) {
  const naming = document.querySelector('[data-names]')!;
  for (const [attribute, parts] of Object.entries(FAMILIES[family]!)) {
    expect(naming, attribute).toHaveAttribute(attribute, parts.map(idOf).join(' '));
  }
}

function idOfElement(part: string) {
  const { id } = document.querySelector(`[data-part=${part}]`)!;
  expect(id).not.toBe('');
  return id;
}

async function mountFamily(family: string, scene: Scene, updated?: () => void) {
  const { unmount } = mount(PartsNamedById, { family, scene, updated });
  await waitFor(() => expect(document.querySelector('[data-names]')).not.toBeNull());
  await settle();
  return unmount;
}

describe('the id of an element that another part names', () => {
  test.each(families)(
    '%s: the id of the `element` slot, and none without an id',
    async (family) => {
      const scene = reactive<Scene>({ id: 'own' });
      await mountFamily(family, scene);
      expectNamed(family, (part) => `own-${part}`);
      scene.id = 'other';
      await nextTick();
      expectNamed(family, (part) => `other-${part}`);
      scene.id = null;
      await nextTick();
      const naming = document.querySelector('[data-names]')!;
      for (const attribute of Object.keys(FAMILIES[family]!)) {
        expect(naming).not.toHaveAttribute(attribute);
      }
      scene.id = undefined;
      await nextTick();
      expectNamed(family, idOfElement);
    },
  );

  test.each(families)('%s: the hydration of the id of the `element` slot', async (family) => {
    const props = { family, scene: { id: 'own' } };
    const root = await renderOnServer('PartsNamedById', props);
    hydrate(PartsNamedById, props, root);
    await waitFor(() => expectNamed(family, (part) => `own-${part}`));
  });

  test.each(['field', 'fieldset', 'meter', 'progress', 'select', 'slider'])(
    '%s: the first of two labels while its element has an id, else the second',
    async (family) => {
      const scene = reactive<Scene>({ id: 'own' });
      mount(TwoLabels, { family, scene });
      await settle();
      const naming = document.querySelector('[data-names]')!;
      expect(naming).toHaveAttribute('aria-labelledby', 'own-label');
      scene.id = null;
      await nextTick();
      expect(naming).toHaveAttribute('aria-labelledby', 'second');
      scene.id = 'own';
      await nextTick();
      expect(naming).toHaveAttribute('aria-labelledby', 'own-label');
    },
  );

  // The root of a toast and the panel of a tab render again for another value of the part too.
  test.each(families.filter((family) => family !== 'toast' && family !== 'tabs'))(
    '%s: the generated id takes one render less than the id of the `element` slot',
    async (family) => {
      let renders = 0;
      const updated = () => {
        renders += 1;
      };
      async function rendersForParts(id?: string) {
        const scene = reactive<Scene>({ id, shown: false });
        const unmount = await mountFamily(family, scene, updated);
        renders = 0;
        scene.shown = true;
        await settle();
        expectNamed(family, idOfElement);
        unmount();
        return renders;
      }
      const generated = await rendersForParts();
      expect(await rendersForParts('own')).toBe(generated + 1);
    },
  );
});

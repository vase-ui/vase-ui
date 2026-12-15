import { describe, expect, it } from 'vitest';
import { screen, waitFor } from '#test-utils';
import BlankIds from '../../test/fixtures/BlankIds.vue';
import { mount } from '../../test/render';

interface Row {
  name: string;
  // Two copies reveal ids that both parts derive from the same blank override.
  twice?: boolean;
  // The element whose name and description each copy must keep.
  named?: (k: string) => {
    testId: string;
    name: string;
    description?: string;
    nativeLabel?: boolean;
  };
  // The test id of a part that mounts after the first render. The row waits for it first.
  ready?: string;
}

const REFERENCE_ATTRIBUTES = [
  'aria-activedescendant',
  'aria-controls',
  'aria-describedby',
  'aria-labelledby',
  'aria-owns',
  'for',
];

function blankIds() {
  return [...document.querySelectorAll('[id]')]
    .filter((element) => element.id.trim() === '')
    .map((element) => element.outerHTML.slice(0, 80));
}

function duplicateIds() {
  const counts = new Map<string, number>();
  for (const element of document.querySelectorAll('[id]')) {
    counts.set(element.id, (counts.get(element.id) ?? 0) + 1);
  }
  return [...counts].filter(([, count]) => count > 1).map(([id]) => id);
}

// Each ID reference must name at least one id, and each id that it names must be on an element.
function unresolvedReferences() {
  const unresolved: string[] = [];
  for (const element of document.querySelectorAll('*')) {
    for (const attribute of REFERENCE_ATTRIBUTES) {
      const value = element.getAttribute(attribute);
      if (value === null) {
        continue;
      }
      const ids = value.split(/\s+/).filter(Boolean);
      if (ids.length === 0 || ids.some((id) => document.getElementById(id) === null)) {
        unresolved.push(`${attribute}="${value}" on ${element.tagName.toLowerCase()}`);
      }
    }
  }
  return unresolved;
}

const rows: Row[] = [
  ...(['Title', 'Description', 'Trigger', 'Popup'] as const).map((part): Row => ({
    name: `Dialog.${part}`,
    named: (k) => ({ testId: `popup${k}`, name: `Title ${k}`, description: `Description ${k}` }),
  })),
  {
    name: 'AlertDialog.Title',
    named: (k) => ({ testId: `popup${k}`, name: `Title ${k}` }),
  },
  ...(['Title', 'Description', 'Trigger', 'Popup'] as const).map((part): Row => ({
    name: `Popover.${part}`,
    named: (k) => ({ testId: `popup${k}`, name: `Title ${k}`, description: `Description ${k}` }),
  })),
  {
    name: 'PreviewCard.Trigger',
    ready: 'ready',
  },
  ...(['Input', 'Label', 'Description', 'Error'] as const).map((part): Row => ({
    name: part === 'Input' ? part : `Field.${part}`,
    twice: true,
    named: (k) => ({
      testId: `control${k}`,
      name: `Name ${k}`,
      description: `Hint ${k} Wrong ${k}`,
      nativeLabel: true,
    }),
  })),
];

describe.each([
  { blank: 'an empty id', id: '' },
  { blank: 'an id of white space only', id: '\n\t ' },
])('VUE-93: $blank counts as no id', ({ id }) => {
  it.each(rows)('$name', async ({ name, twice, named, ready }) => {
    const copies = twice ? ['1', '2'] : ['1'];
    mount(BlankIds, { name, id, copies });
    if (ready) {
      await screen.findByTestId(ready);
    }

    for (const k of copies) {
      const expected = named?.(k);
      if (!expected) {
        continue;
      }
      const element = await screen.findByTestId(expected.testId);
      await waitFor(() => expect(element).toHaveAccessibleName(expected.name));
      if (expected.description !== undefined) {
        expect(element).toHaveAccessibleDescription(expected.description);
      }
      if (expected.nativeLabel) {
        const label = screen.getByText<HTMLLabelElement>(expected.name, { selector: 'label' });
        expect(label.control).toBe(element);
      }
    }

    expect(blankIds()).toEqual([]);
    expect(duplicateIds()).toEqual([]);
    expect(unresolvedReferences()).toEqual([]);
  });
});

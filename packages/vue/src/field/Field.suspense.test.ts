import { expect } from 'vitest';
import { userEvent } from 'vitest/browser';
import { nextTick, reactive } from 'vue';
import { recordValidate } from '../../test/field';
import FieldControlId from '../../test/fixtures/FieldControlId.vue';
import FieldInitialValue from '../../test/fixtures/FieldInitialValue.vue';
import FieldLabelDiscard from '../../test/fixtures/FieldLabelDiscard.vue';
import FieldPendingChange from '../../test/fixtures/FieldPendingChange.vue';
import FieldPendingControl from '../../test/fixtures/FieldPendingControl.vue';
import FieldPendingFirst from '../../test/fixtures/FieldPendingFirst.vue';
import FieldPendingHydration from '../../test/fixtures/FieldPendingHydration.vue';
import FieldSuspense from '../../test/fixtures/FieldSuspense.vue';
import { hydrate, mount, renderOnServer, settle } from '../../test/render';
import { mountPending, replacementTest, showPending, suspenseTest } from '../../test/suspense';
import { waitFor } from '../../test/waitFor';

suspenseTest('the input drops the description and error that Suspense discards', async () => {
  const { discard, root } = await mountPending(FieldSuspense);
  const input = root.querySelector('input');
  expect(input).toHaveAttribute('aria-describedby', 'hint error');
  await discard();
  expect(input).not.toHaveAttribute('aria-describedby');
});

suspenseTest.each([
  ['Root', 'original', 'attached'],
  ['Root', 'replacement', 'attached'],
  ['Root', 'original', 'detached'],
  ['Item', 'original', 'attached'],
  ['Item', 'replacement', 'attached'],
  ['Item', 'original', 'detached'],
])(
  'in Field.%s the %s label focuses the server input before and after reveal (%s container)',
  async (part, labelKind, container) => {
    const item = part === 'Item';
    const props = { item, scene: { replace: false } };
    const root = await renderOnServer('FieldPendingHydration', props);
    const original = root.querySelector('label')!;
    const input = root.querySelector('input')!;
    const serverId = input.id;
    expect(serverId).not.toBe('own');
    const gate = Promise.withResolvers<void>();
    const scene = reactive(props.scene);
    if (container === 'detached') root.remove();
    hydrate(FieldPendingHydration, { item, scene, gate: gate.promise }, root);
    if (container === 'detached') document.body.append(root);
    expect(original).toHaveAttribute('for', serverId);
    scene.replace = labelKind === 'replacement';
    await settle();
    const label = root.querySelector('label')!;
    if (scene.replace) expect(label).not.toBe(original);
    else expect(label).toBe(original);
    expect(input).toHaveAttribute('id', serverId);
    await userEvent.click(label);
    expect(input).toHaveFocus();
    expect(label).toHaveAttribute('for', serverId);

    input.blur();
    gate.resolve();
    await waitFor(() => expect(input).toHaveAttribute('id', 'own'));
    expect(label).toHaveAttribute('for', 'own');
    await userEvent.click(label);
    expect(input).toHaveFocus();
  },
);

suspenseTest('labels forget the ids of controls that Suspense discards', async () => {
  const scene = reactive({ pending: false });
  const { root } = mount(FieldControlId, { scene });
  const labels = root.querySelectorAll('label');
  // Each label comes before its control, so it names the id of the field until the mount.
  const [fieldId, itemId] = [...labels].map((label) => label.htmlFor);
  const discard = await showPending(scene);
  expect(labels[0]).toHaveAttribute('for', fieldId);
  expect(labels[0]).not.toHaveAttribute('data-filled');
  expect(labels[1]).toHaveAttribute('for', itemId);
  await discard();
  expect(labels[0]).not.toHaveAttribute('for', 'old');
  expect(labels[0]).not.toHaveAttribute('data-filled');
  expect(labels[0]).not.toHaveAttribute('data-dirty');
  expect(labels[1]).not.toHaveAttribute('for', 'item');

  const discardAgain = await showPending(scene);
  expect(labels[0]).toHaveAttribute('for', fieldId);
  expect(labels[1]).toHaveAttribute('for', itemId);
  await discardAgain();
});

suspenseTest(
  'a label does not name a control that Suspense discarded with the label after it',
  async () => {
    const { discard, root } = await mountPending(FieldPendingControl);
    await discard();
    expect(root.querySelector('label')).toHaveAttribute('for');
    expect(root.querySelector('label')).not.toHaveAttribute('for', 'old');
  },
);

suspenseTest('the first visible input starts clean after a discard', async () => {
  const { discard, root } = await mountPending(FieldInitialValue);
  await discard();
  expect(root.querySelector('.field')).not.toHaveAttribute('data-dirty');
});

replacementTest('a second control changes the field only when Suspense reveals it', async () => {
  const changes: boolean[] = [];
  const validated: unknown[] = [];
  const scene = reactive({ pending: false, value: 'second' });
  const { promise, resolve } = Promise.withResolvers<void>();
  const { root } = mount(FieldPendingChange, {
    scene,
    gate: promise,
    'onUpdate:dirty': (dirty: boolean) => changes.push(dirty),
    ...recordValidate(validated),
  });
  await nextTick();
  scene.pending = true;
  await nextTick();
  expect(root.querySelector('input')).toHaveValue('first');
  expect(root.querySelector('label')).toHaveAttribute('for', 'first');
  expect(root.querySelector('output')).toHaveTextContent('first');

  scene.pending = false;
  await nextTick();
  expect(root.querySelector('input')).toHaveValue('first');
  expect(root.querySelector('label')).toHaveAttribute('for', 'first');
  expect(root.firstElementChild).not.toHaveAttribute('data-dirty');
  expect(changes).toEqual([]);
  expect(validated).toEqual([]);

  scene.pending = true;
  await nextTick();
  scene.value = '';
  await nextTick();
  expect(root.firstElementChild).toHaveAttribute('data-filled');
  expect(changes).toEqual([]);
  expect(validated).toEqual([]);
  resolve();
  await waitFor(() => expect(root.querySelector('input')).toHaveValue(''));
  expect(root.querySelector('label')).toHaveAttribute('for', 'second');
  expect(root.firstElementChild).not.toHaveAttribute('data-filled');
  expect(root.firstElementChild).toHaveAttribute('data-dirty');
  expect(changes).toEqual([true]);
  expect(validated).toEqual(['']);
});

suspenseTest('the slider drops the id of a field label that Suspense discards', async () => {
  const { discard, root } = await mountPending(FieldLabelDiscard);
  expect(root.querySelector('[role=group]')).toHaveAttribute('aria-labelledby', 'old');
  await discard();
  expect(root.querySelector('[role=group]')).not.toHaveAttribute('aria-labelledby');
});

suspenseTest(
  'the first input to mount supplies the initial value if another waits for reveal',
  async () => {
    const changes: boolean[] = [];
    const scene = reactive({ pending: true, value: 'old', live: true });
    const { root } = mount(FieldPendingFirst, {
      scene,
      'onUpdate:dirty': (dirty: boolean) => changes.push(dirty),
    });
    const discard = await showPending(scene);
    expect(root.querySelector('input')).toHaveValue('fresh');
    await discard();
    expect(root.querySelector('output')).toHaveTextContent('fresh / fresh');
    expect(root.firstElementChild).toHaveAttribute('data-filled');
    expect(changes).toEqual([]);
  },
);

suspenseTest(
  'a change before the first input mounts does not mark the field dirty or validate',
  async () => {
    const changes: boolean[] = [];
    const validated: unknown[] = [];
    const scene = reactive({ pending: true, value: 'first' });
    const { root } = mount(FieldPendingFirst, {
      scene,
      'onUpdate:dirty': (dirty: boolean) => changes.push(dirty),
      ...recordValidate(validated),
    });
    const discard = await showPending(scene);
    scene.value = 'second';
    await nextTick();
    expect(root.querySelector('output')!.textContent?.trim()).toBe('/');
    await discard();
    expect(changes).toEqual([]);
    expect(validated).toEqual([]);
  },
);

import { expect } from 'vitest';
import { nextTick, reactive } from 'vue';
import { recordValidate } from '../../test/field';
import FieldControlId from '../../test/fixtures/FieldControlId.vue';
import FieldInitialValue from '../../test/fixtures/FieldInitialValue.vue';
import FieldLabelDiscard from '../../test/fixtures/FieldLabelDiscard.vue';
import FieldPendingChange from '../../test/fixtures/FieldPendingChange.vue';
import FieldSuspense from '../../test/fixtures/FieldSuspense.vue';
import { mount } from '../../test/render';
import { mountPending, suspenseTest } from '../../test/suspense';
import { waitFor } from '../../test/waitFor';

suspenseTest('the input drops the description and error that Suspense discards', async () => {
  const { discard, root } = await mountPending(FieldSuspense);
  const input = root.querySelector('input');
  expect(input).toHaveAttribute('aria-describedby', 'hint error');
  await discard();
  expect(input).not.toHaveAttribute('aria-describedby');
});

suspenseTest('labels forget the ids of controls that Suspense discards', async () => {
  const { discard, root } = await mountPending(FieldControlId);
  const labels = root.querySelectorAll('label');
  expect(labels[0]).toHaveAttribute('for', 'old');
  expect(labels[0]).toHaveAttribute('data-filled');
  expect(labels[1]).toHaveAttribute('for', 'item');
  await discard();
  expect(labels[0]).not.toHaveAttribute('for', 'old');
  expect(labels[0]).not.toHaveAttribute('data-filled');
  expect(labels[0]).not.toHaveAttribute('data-dirty');
  expect(labels[1]).not.toHaveAttribute('for', 'item');
});

suspenseTest('the first visible input starts clean after a discard', async () => {
  const { discard, root } = await mountPending(FieldInitialValue);
  await discard();
  expect(root.querySelector('.field')).not.toHaveAttribute('data-dirty');
});

suspenseTest('a second control changes the field only when Suspense reveals it', async () => {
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
  expect(root.querySelector('output')).toHaveTextContent('first');

  scene.pending = false;
  await nextTick();
  expect(root.querySelector('input')).toHaveValue('first');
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

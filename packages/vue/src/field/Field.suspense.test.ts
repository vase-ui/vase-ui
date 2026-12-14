import { expect } from 'vitest';
import FieldControlId from '../../test/fixtures/FieldControlId.vue';
import FieldInitialValue from '../../test/fixtures/FieldInitialValue.vue';
import FieldLabelDiscard from '../../test/fixtures/FieldLabelDiscard.vue';
import FieldSuspense from '../../test/fixtures/FieldSuspense.vue';
import { mountPending, suspenseTest } from '../../test/suspense';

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

suspenseTest('the slider drops the id of a field label that Suspense discards', async () => {
  const { discard, root } = await mountPending(FieldLabelDiscard);
  expect(root.querySelector('[role=group]')).toHaveAttribute('aria-labelledby', 'old');
  await discard();
  expect(root.querySelector('[role=group]')).not.toHaveAttribute('aria-labelledby');
});

import { expect, test } from 'vitest';
import { createError, developmentText } from './createError';

test('the text of an error gives each value as it is', () => {
  expect(createError(46, "a$&b$'c$$d").message).toBe(
    'Vase UI error #46: The handle has no trigger with the id "a$&b$\'c$$d". Give this id to a trigger of the root, or open the popup with the id of one of its triggers.',
  );
});

test('the text for the errors page starts with the code, as a development error does', () => {
  expect(developmentText(3)).toBe(
    'Vase UI error #3: <Avatar.{0}> must be inside <Avatar.Root>. Without a root the part has no image status to read. Put the part inside <Avatar.Root>.',
  );
});

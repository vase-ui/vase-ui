import { expect, test, vi } from 'vitest';
import { input, item, mountTree, openWithKey } from '../../test/menuFilter';
import { waitFor } from '../../test/waitFor';

vi.mock('../common/platform', async () => {
  const actual = await vi.importActual<typeof import('../common/platform')>('../common/platform');
  return {
    ...actual,
    platform: { ...actual.platform, os: { ...actual.platform.os, android: true } },
  };
});

test('on Android, the list filters at each `input` of a composition, and its end gives no second change', async () => {
  const queries: string[] = [];
  const { trigger } = await mountTree({
    entries: [{ key: 'Apple' }, { key: 'Banana' }],
    provider: { onValueChange: (query: string) => queries.push(query) },
  });
  await openWithKey(trigger);
  const element = input()!;
  element.dispatchEvent(new CompositionEvent('compositionstart', { data: '' }));
  element.value = 'ap';
  element.dispatchEvent(
    new InputEvent('input', { inputType: 'insertCompositionText', data: 'ap', isComposing: true }),
  );
  await waitFor(() => expect(item('Banana')).not.toBeVisible());
  expect(queries).toEqual(['ap']);
  element.dispatchEvent(new CompositionEvent('compositionend', { data: 'ap' }));
  expect(queries).toEqual(['ap']);
});

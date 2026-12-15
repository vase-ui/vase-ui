import { expect, test } from 'vitest';
import { reactive } from 'vue';
import MeasureKeyedLink from '../fixtures/MeasureKeyedLink.vue';
import MeasureRegisteredButton from '../fixtures/MeasureRegisteredButton.vue';
import { flushMicrotasks } from '../flushMicrotasks';
import { probe } from '../probes';
import { createAppOf } from '../render';

test('a probe fails if a watcher throws while the expected element appears', async () => {
  const scene = reactive({ shown: false, key: 1 });
  const app = createAppOf(
    MeasureKeyedLink,
    {
      scene,
      log: {
        add() {
          throw new Error('watch boom');
        },
      },
    },
    false,
  );
  const supported = await probe(app, async (root) => {
    scene.shown = true;
    await flushMicrotasks();
    return root.querySelector('a') !== null;
  });
  expect(supported).toBe(false);
});

test('a probe does not unmount an app whose mount throws', async () => {
  const app = createAppOf(MeasureRegisteredButton, {}, false);
  app.mount = () => {
    throw new Error('mount failed');
  };
  expect(await probe(app, () => true)).toBe(false);
});

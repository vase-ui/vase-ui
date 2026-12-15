import { expect, it } from 'vitest';
import config from '../vitest.config';
import vue36 from '../vitest.vue-3.6.config';

const ordinary = { app: 'vdom', testApp: 'vdom', testParts: 'vdom' };
const modes = new Map([
  ['chromium', ordinary],
  ['firefox', ordinary],
  ['webkit', ordinary],
  ['vapor', { app: 'vdom', testApp: 'vapor', testParts: 'vdom' }],
  ['vapor-parts', { app: 'vdom-interop', testApp: 'vapor', testParts: 'vapor' }],
  ['vdom app, vdom parts', ordinary],
  ['vapor app, vdom parts', { app: 'vapor-interop', testApp: 'vdom', testParts: 'vdom' }],
  ['vdom app, vapor parts', { app: 'vdom-interop', testApp: 'vdom', testParts: 'vapor' }],
  ['vapor app, vapor parts', { app: 'vapor', testApp: 'vdom', testParts: 'vapor' }],
]);

it.each(['test', 'vue-minor'])(
  'sets the app and part modes of each browser project in %s',
  (mode) => {
    const matrix = vue36({ command: 'serve', mode });
    const seen = new Set<string>();
    for (const project of [...(config.test?.projects ?? []), ...(matrix.test?.projects ?? [])]) {
      if (typeof project !== 'object' || !('test' in project)) continue;
      const test = project.test;
      for (const instance of test?.browser?.instances ?? []) {
        const name = (instance.name ?? instance.browser).split(' (')[0];
        seen.add(name);
        expect({ ...test?.provide, ...instance.provide }, name).toEqual(modes.get(name));
      }
    }
    expect(seen).toEqual(new Set(modes.keys()));
  },
);

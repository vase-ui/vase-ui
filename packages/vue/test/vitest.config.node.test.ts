import { expect, it } from 'vitest';
import { configDefaults } from 'vitest/config';
import config from '../vitest.config';
import vue36 from '../vitest.vue-3.6.config';

const browsers = ['chromium', 'firefox', 'webkit'];
const ordinary = { app: 'vdom', testApp: 'vdom', testParts: 'vdom' };
const setups = [
  ['vdom app, vdom parts', ordinary],
  ['vapor app, vdom parts', { app: 'vapor-interop', testApp: 'vdom', testParts: 'vdom' }],
  ['vdom app, vapor parts', { app: 'vdom-interop', testApp: 'vdom', testParts: 'vapor' }],
  ['vapor app, vapor parts', { app: 'vapor', testApp: 'vdom', testParts: 'vapor' }],
] as const;
const expected = [
  ...browsers.map((browser) => ({ name: browser, browser, provide: ordinary })),
  ...browsers.flatMap((browser) => {
    const suffix = browser === 'chromium' ? '' : ` (${browser})`;
    return [
      { name: `vapor${suffix}`, browser, provide: { ...ordinary, testApp: 'vapor' } },
      {
        name: `vapor-parts${suffix}`,
        browser,
        provide: { app: 'vapor-interop', testApp: 'vapor', testParts: 'vapor' },
      },
    ];
  }),
  ...setups.flatMap(([setup, provide]) =>
    browsers.map((browser) => ({ name: `${setup} (${browser})`, browser, provide })),
  ),
];

function byName(a: { name: string }, b: { name: string }) {
  return a.name.localeCompare(b.name);
}

it('sets the app and part modes of each browser project', () => {
  const instances = [];
  for (const project of [...(config.test?.projects ?? []), ...(vue36.test?.projects ?? [])]) {
    if (typeof project !== 'object' || !('test' in project)) continue;
    const test = project.test;
    for (const instance of test?.browser?.instances ?? []) {
      expect(test?.include).toEqual(['src/**/*.test.{ts,tsx}', 'test/**/*.test.{ts,tsx}']);
      expect(test?.exclude).toEqual([...configDefaults.exclude, '**/*.node.test.{ts,tsx}']);
      instances.push({
        name: instance.name ?? instance.browser,
        browser: instance.browser,
        provide: { ...test?.provide, ...instance.provide },
      });
    }
  }
  expect(instances.sort(byName)).toEqual(expected.toSorted(byName));
});

import assert from 'node:assert/strict';
import { globSync, readFileSync } from 'node:fs';
import { basename, dirname, join } from 'node:path';
import { test } from 'node:test';
import { REPOSITORY_ROOT } from '../parity/repository.ts';
import { CLASS_NAMES_WITHOUT_RULE, classNamesWithoutRule } from './demoClassRules.ts';
import { classNamesOfVue } from './demoClasses.ts';

test('a class name of a color in the theme has a rule, and a class name of another color has none', async () => {
  assert.deepEqual(await classNamesWithoutRule(['text-red-400', 'text-red-300']), ['text-red-300']);
});

test('the class names of the Tailwind demos that have no rule are the names of the list, and no other', async () => {
  const folders = new Map<string, Set<string>>();
  // A CSS-module demo takes its styles from its style sheet. Each other file of a demo belongs to a
  // Tailwind demo, also a component that both variants import.
  const paths = globSync('docs/demos/**/*.{vue,ts}', { cwd: REPOSITORY_ROOT }).filter(
    (path) => !path.includes('/css-modules/'),
  );
  for (const path of paths) {
    const text = readFileSync(join(REPOSITORY_ROOT, path), 'utf8');
    for (const className of classNamesOfVue({ name: basename(path), text })) {
      folders.set(className, (folders.get(className) ?? new Set()).add(dirname(path)));
    }
  }
  const withoutRule = await classNamesWithoutRule([...folders.keys()]);
  const problems = [
    ...withoutRule
      .filter((className) => !CLASS_NAMES_WITHOUT_RULE.has(className))
      .map(
        (className) =>
          `The class name ${className} adds no rule to docs/demos/tailwind.css. Folders: ${[...(folders.get(className) ?? [])].join(', ')}. Use a class name that gives a rule, with a color of the theme. Add a name that must have no rule, such as the marker group, to CLASS_NAMES_WITHOUT_RULE with its reason.`,
      ),
    ...[...CLASS_NAMES_WITHOUT_RULE]
      .filter((className) => !withoutRule.includes(className))
      .map(
        (className) =>
          `The class name ${className} is in CLASS_NAMES_WITHOUT_RULE, but ${folders.has(className) ? 'it adds a rule to docs/demos/tailwind.css' : 'no Tailwind demo has it'}. Delete it from the list.`,
      ),
  ];
  assert.deepEqual(problems, []);
});

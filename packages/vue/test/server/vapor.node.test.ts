import {
  mkdirSync,
  mkdtempDisposableSync,
  readFileSync,
  readdirSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { expect, it } from 'vitest';
import { writeVaporSource } from '../../scripts/vapor.ts';

it('marks each part once and resolves script imports from both parts and modules', () => {
  using root = mkdtempDisposableSync(join(tmpdir(), 'vapor-'));
  const src = join(root.path, 'src/tabs');
  const output = join(root.path, 'vapor/tabs');
  mkdirSync(src, { recursive: true });
  writeFileSync(
    join(src, 'Indicator.vue'),
    '<script lang="ts" setup>import { script } from "../tabs/prehydrationScript.min";</script>',
  );
  const part = '<script setup vapor lang="ts"></script>';
  writeFileSync(join(src, 'Tab.vue'), part);
  writeFileSync(
    join(src, 'measure.ts'),
    "export { script } from './nested/prehydrationScript.min';",
  );
  writeFileSync(join(src, 'prehydrationScript.min.ts'), 'export const script = "";');
  writeFileSync(join(src, 'Tab.spec.vue'), part);

  writeVaporSource(root.path);

  expect(readdirSync(output).sort()).toEqual(['Indicator.vue', 'Tab.vue', 'measure.ts']);
  expect(readFileSync(join(output, 'Indicator.vue'), 'utf8')).toBe(
    '<script lang="ts" setup vapor>import { script } from "#prehydration/tabs";</script>',
  );
  expect(readFileSync(join(output, 'Tab.vue'), 'utf8')).toBe(part);
  expect(readFileSync(join(output, 'measure.ts'), 'utf8')).toBe(
    "export { script } from '#prehydration/tabs/nested';",
  );
});

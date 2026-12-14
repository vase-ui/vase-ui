import { globSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';

// A comment above the script can also contain the tag.
const SCRIPT_SETUP = /^<script\b[^>]*\bsetup\b/m;

export function vaporSfc(code: string, file: string): string {
  if (!SCRIPT_SETUP.test(code)) {
    throw new Error(`${file} has no <script setup>, so it cannot compile as a Vapor component.`);
  }
  return code
    .replace(SCRIPT_SETUP, (tag) => `${tag} vapor`)
    .replace("from './prehydrationScript.min'", `from '#prehydration/${dirname(file)}'`);
}

// The app compiles the parts with its own Vue. Keep each relative import in the same tree.
export function writeVaporSource(): void {
  rmSync('vapor', { recursive: true, force: true });
  for (const file of globSync('**/*.{ts,vue}', {
    cwd: 'src',
    exclude: ['**/*.{test,spec}.*', 'nuxt.ts', 'common/testUtils.ts', '**/prehydrationScript.*.ts'],
  })) {
    const code = readFileSync(join('src', file), 'utf8');
    const output = join('vapor', file);
    mkdirSync(dirname(output), { recursive: true });
    writeFileSync(output, file.endsWith('.vue') ? vaporSfc(code, file) : code);
  }
}

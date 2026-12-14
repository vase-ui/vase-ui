import { globSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, posix } from 'node:path';

// A comment above the script can also contain the tag.
export const SCRIPT_SETUP = /^<script\b[^>]*\ssetup\b[^>]*>/m;
export const VAPOR_ATTRIBUTE = /\svapor(?=\s|>)/;
const PREHYDRATION_IMPORT = /(['"])(\.{1,2}\/(?:[^'"\n]*\/)?prehydrationScript\.min)\1/g;

export function vaporFiles(root: string): string[] {
  return globSync('**/*.{ts,vue}', {
    cwd: root,
    exclude: ['**/*.{test,spec}.*', 'nuxt.ts', 'common/testUtils.ts', '**/prehydrationScript.*.ts'],
  }).map((file) => file.replaceAll('\\', '/'));
}

export function vaporSource(code: string, file: string): string {
  if (file.endsWith('.vue')) {
    const tag = SCRIPT_SETUP.exec(code)?.[0];
    if (!tag) {
      throw new Error(`${file} has no <script setup>, so it cannot compile as a Vapor component.`);
    }
    if (!VAPOR_ATTRIBUTE.test(tag)) {
      code = code.replace(SCRIPT_SETUP, () => tag.replace(/\ssetup\b/, '$& vapor'));
    }
  }
  return code.replace(PREHYDRATION_IMPORT, (_, quote: string, specifier: string) => {
    const target = posix.dirname(posix.join(posix.dirname(file), specifier));
    return `${quote}#prehydration/${target}${quote}`;
  });
}

// The app compiles the parts with its own Vue. Keep each relative import in the same tree.
export function writeVaporSource(root = '.'): void {
  const src = join(root, 'src');
  const vapor = join(root, 'vapor');
  rmSync(vapor, { recursive: true, force: true });
  for (const file of vaporFiles(src)) {
    const output = join(vapor, file);
    mkdirSync(dirname(output), { recursive: true });
    writeFileSync(output, vaporSource(readFileSync(join(src, file), 'utf8'), file));
  }
}

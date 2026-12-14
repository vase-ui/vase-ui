import expectations from './expectedFailures.json' with { type: 'json' };

export const files: Record<string, { fails: Record<string, Record<string, string>> }> =
  expectations.files;
export const causes: Record<string, { summary: string; link: string; fixedOnMinor: boolean }> =
  expectations.causes;

export function failuresFor(file: string, project: string) {
  const setup = project.split(' (')[0];
  const fails: Record<string, string> = {};
  for (const [name, setups] of Object.entries(files[file]?.fails ?? {})) {
    if (setups[setup]) fails[name] = setups[setup];
  }
  return fails;
}

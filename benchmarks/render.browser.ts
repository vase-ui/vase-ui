// The checks of `time.ts` in Chromium, with a fixture that renders no control. The name has no
// `.test`, because `pnpm test:benchmarks` runs in a job that has no browser.
import assert from 'node:assert/strict';
import { rmSync } from 'node:fs';
import { join } from 'node:path';
import { after, before, test } from 'node:test';
import { chromium, type Browser } from 'playwright';
import { buildApp, buildHydrationApp, type App } from './build.ts';
import { startPreview } from './runner.ts';
import { controlsOf, MOUNT_INSTANCES, SETUPS, VISITS } from './scenarios.ts';
import { sample } from './time.ts';

const FOLDER = 'render-check';
const DIST = join(import.meta.dirname, 'dist', FOLDER);

let browser: Browser;
let server: Awaited<ReturnType<typeof startPreview>>;

before(async () => {
  browser = await chromium.launch();
  server = await startPreview();
});

after(async () => {
  await browser.close();
  await server.close();
  rmSync(DIST, { recursive: true, force: true });
});

/** Builds the page of a harness component for a visit, and runs the visit once. */
async function visitOf(
  setupId: string,
  component: string,
  scenario: string,
  kind: 'mount' | 'hydration',
): Promise<Awaited<ReturnType<typeof sample>>> {
  const setup = SETUPS.find((item) => item.id === setupId);
  const visit = VISITS.find((item) => item.scenario === scenario && item.kind === kind);
  assert.ok(setup && visit);
  const page = `${setupId}-${component}-${kind}`;
  const app: App = {
    setup,
    entry: kind === 'mount' ? setup.entry : setup.hydrateEntry,
    scenarioFile: join(import.meta.dirname, 'harness/vue', `${component}.vue`),
    outDir: join(DIST, page),
  };
  await (kind === 'mount' ? buildApp(app) : buildHydrationApp(app));
  const query = kind === 'mount' ? `count=${String(MOUNT_INSTANCES)}&manual` : 'manual';
  return sample(browser, visit, new URL(`${FOLDER}/${page}/?${query}`, server.origin).href);
}

for (const setup of ['vdom', 'vapor']) {
  test(`${setup}: a mount visit fails when the instances hold no control`, async () => {
    const [control] = controlsOf('Slider');
    await assert.rejects(visitOf(setup, 'NoControl', 'Slider', 'mount'), {
      message: `0 of ${String(MOUNT_INSTANCES)} instances rendered ${String(control)}.`,
    });
  });

  test(`${setup}: a hydration visit fails when the instance holds no control`, async () => {
    const [control] = controlsOf('AllComponents');
    await assert.rejects(visitOf(setup, 'NoControl', 'AllComponents', 'hydration'), {
      message: `0 of 1 instances rendered ${String(control)}.`,
    });
  });

  test(`${setup}: a mount visit gives its measures when each instance holds its control`, async () => {
    const measures = await visitOf(setup, 'EmptyApp', 'Dialog', 'mount');
    assert.deepEqual(Object.keys(measures), ['mount', 'heap']);
  });
}

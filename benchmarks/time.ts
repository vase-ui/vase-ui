import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { parseArgs } from 'node:util';
import { errors, type Browser, type CDPSession, type Page } from 'playwright';
import { hydrationApp, librariesOf, libraryApp, SERVER_RENDER_ERROR_FILE } from './build.ts';
import { installDriver, type Action, type Condition } from './harness/driver.ts';
import type { TimeResults } from './results.ts';
import {
  browserTypeOf,
  machine,
  PLAYWRIGHT_VERSION,
  readResults,
  reasonOf,
  startPreview,
  textOf,
  timeout,
  writeResults,
} from './runner.ts';
import {
  appSetupOf,
  controlsOf,
  FILTER,
  LIBRARIES,
  LONG_LIST_OPTIONS,
  metricOf,
  MOUNT_INSTANCES,
  SETUPS,
  VISITS,
  type Library,
  type Measure,
  type Setup,
  type Visit,
} from './scenarios.ts';

type Measures = Partial<Record<Measure, number>>;

const CPU_THROTTLE = 4;
/** The untimed open and close pairs before the timed ones. */
const WARM_UP_PAIRS = 5;
/**
 * A visit that takes longer fails, so that one fault does not stop the job. In the slowest library,
 * the six opens of a list of 1,000 options take more than a minute on `ubuntu-latest`.
 */
const VISIT_TIMEOUT = 180_000;

function measure(page: Page, action: Action, condition: Condition): Promise<number> {
  return page.evaluate(
    ([pageAction, pageCondition]) => window.benchmarkDriver.measure(pageAction, pageCondition),
    [action, condition] as const,
  );
}

/** Closes the popup with a real Escape press. The time starts at the `keydown` event. */
async function close(page: Page): Promise<number> {
  // The time of a close depends on the point of the frame at the press: about 5 ms or about 17 ms.
  // Each press starts after two frames, so each close starts at the same point.
  await page.evaluate(() => window.benchmarkDriver.nextFrames());
  await page.evaluate(() => {
    window.benchmarkDriver.measureNextKeydown({ kind: 'closed' });
  });
  await page.keyboard.press('Escape');
  return page.evaluate(() => window.benchmarkDriver.keydownMeasure());
}

/**
 * Opens the popup from a closed state. Dialog and Popover open with a click on the trigger. Menu
 * and Select open with ArrowDown on the focused trigger, and Combobox with ArrowDown on the focused
 * input.
 */
async function open(page: Page, scenario: string): Promise<number> {
  if (scenario === 'Dialog' || scenario === 'Popover') {
    return measure(page, { kind: 'click' }, { kind: 'open' });
  }
  await page.evaluate<void, 'input' | 'trigger'>(
    (target) => window.benchmarkDriver.focus(target),
    scenario === 'Combobox' ? 'input' : 'trigger',
  );
  // A Combobox can open when its input gets the focus. Then a real Escape press closes it, so
  // that the timed ArrowDown opens the popup of each library from the same state.
  if (await page.evaluate(() => window.benchmarkDriver.isOpen())) {
    await close(page);
  }
  return measure(page, { kind: 'arrowDown' }, { kind: 'open' });
}

async function openAndCloseToWarmUp(page: Page, scenario: string): Promise<void> {
  for (let pair = 0; pair < WARM_UP_PAIRS; pair++) {
    await open(page, scenario);
    await close(page);
  }
}

async function usedHeap(cdp: CDPSession): Promise<number> {
  await cdp.send('HeapProfiler.collectGarbage');
  const { usedSize } = await cdp.send('Runtime.getHeapUsage');
  return usedSize;
}

/** The address of the page of a visit, from the folder `dist`. */
function pathOf(visit: Visit, setup: Setup, library: Library): string {
  const app = `${setup.id}/${library.id}/${visit.scenario}/`;
  switch (visit.kind) {
    case 'mount':
      return `${app}?count=${String(MOUNT_INSTANCES)}&manual`;
    case 'popup':
      return app;
    case 'list':
      return `${app}?options=${String(LONG_LIST_OPTIONS)}`;
    case 'hydration':
      return `hydration/${setup.id}/${library.id}/?manual`;
  }
}

/** Runs the steps of a visit on a loaded page. */
async function runSteps(page: Page, cdp: CDPSession | undefined, visit: Visit): Promise<Measures> {
  const { scenario } = visit;
  switch (visit.kind) {
    case 'mount': {
      const heapBefore = cdp && (await usedHeap(cdp));
      const mount = await measure(
        page,
        { kind: 'start' },
        { kind: 'instances', count: MOUNT_INSTANCES },
      );
      return cdp && heapBefore !== undefined
        ? { mount, heap: (await usedHeap(cdp)) - heapBefore }
        : { mount };
    }
    case 'popup': {
      await openAndCloseToWarmUp(page, scenario);
      return { open: await open(page, scenario), close: await close(page) };
    }
    case 'list': {
      await openAndCloseToWarmUp(page, scenario);
      const openLong = await open(page, scenario);
      // After a long list opens, WebKit can delay the first check by a frame even without a key press.
      await page.evaluate(() => window.benchmarkDriver.nextFrames());
      const highlight = await measure(page, { kind: 'arrowDown' }, { kind: 'highlight' });
      if (scenario !== 'Combobox') {
        return { openLong, highlight };
      }
      const filter = await measure(
        page,
        { kind: 'type', text: FILTER.text },
        { kind: 'options', count: FILTER.options },
      );
      return { openLong, highlight, filter };
    }
    case 'hydration':
      return { hydrate: await measure(page, { kind: 'start' }, { kind: 'hydrated' }) };
  }
}

/**
 * Fails when an instance of the scenario does not hold its controls. A library can render no control
 * and throw no error, and the timed step finds only the elements of the harness.
 */
async function requireControls(page: Page, scenario: string): Promise<void> {
  const reason = await page.evaluate((controls) => {
    const instances = Array.from(document.querySelectorAll('[data-bench="instance"]'));
    for (const control of controls) {
      const rendered = instances.filter((instance) => instance.querySelector(control)).length;
      if (rendered === 0 || rendered < instances.length) {
        return `${String(rendered)} of ${String(instances.length)} instances rendered ${control}.`;
      }
    }
    return undefined;
  }, controlsOf(scenario));
  if (reason !== undefined) {
    throw new Error(reason);
  }
}

/** Runs one visit of the page of an app in a new context, and gives its measures. */
export async function sample(browser: Browser, visit: Visit, url: string): Promise<Measures> {
  const context = await browser.newContext();
  const limit = timeout(VISIT_TIMEOUT);
  try {
    await context.addInitScript(installDriver);
    const page = await context.newPage();
    const messages: Promise<string>[] = [];
    page.on('console', (message) => {
      if (message.type() === 'error' || message.type() === 'warning') {
        messages.push(textOf(message));
      }
    });
    page.on('pageerror', (error) => messages.push(Promise.resolve(error.message)));
    const run = async () => {
      await page.goto(url);
      if (!(await page.evaluate(() => crossOriginIsolated))) {
        throw new Error('The page is not cross-origin isolated.');
      }
      await page.evaluate(() => window.benchmarkDriver.nextFrames());
      const cdp =
        browser.browserType().name() === 'chromium' ? await context.newCDPSession(page) : undefined;
      await cdp?.send('Emulation.setCPUThrottlingRate', { rate: CPU_THROTTLE });
      return runSteps(page, cdp, visit);
    };
    const measures = await Promise.race([run(), limit.promise]);
    const [message] = await Promise.all(messages);
    if (message !== undefined) {
      throw new Error(message);
    }
    await requireControls(page, visit.scenario);
    return measures;
  } finally {
    limit.clear();
    await context.close();
  }
}

/**
 * Runs one round of a visit: one sample of each case. A case fails at its first error, but a page
 * load that runs out says little about a library. The first time for a case, the round then has no
 * measures for any case, because `compare` pairs the samples of two cases by round. `timedOut` holds
 * the names of these cases, and the second time fails the case.
 */
export async function runVisit<Case extends { name: string }>(
  cases: readonly Case[],
  run: (item: Case) => Promise<Measures>,
  timedOut: Set<string>,
): Promise<{ measured: [Case, Measures][]; failed: [Case, string][] }> {
  const measured: [Case, Measures][] = [];
  const failed: [Case, string][] = [];
  let counts = true;
  for (const item of cases) {
    try {
      measured.push([item, await run(item)]);
    } catch (error) {
      const reason = reasonOf(error);
      // In a visit, only `page.goto` has a time limit of Playwright.
      if (error instanceof errors.TimeoutError && !timedOut.has(item.name)) {
        timedOut.add(item.name);
        counts = false;
        console.log(`${item.name}: ${reason} This round of the visit does not count.`);
      } else {
        failed.push([item, reason]);
        console.log(`${item.name}: ${reason}`);
      }
    }
  }
  return { measured: counts ? measured : [], failed };
}

function shuffled<T>(items: readonly T[]): T[] {
  const result = [...items];
  for (let index = result.length - 1; index > 0; index--) {
    const other = Math.floor(Math.random() * (index + 1));
    [result[index], result[other]] = [result[other] as T, result[index] as T];
  }
  return result;
}

function setupOf(id: Setup['id']): Setup {
  const setup = SETUPS.find((item) => item.id === id);
  if (setup === undefined) {
    throw new Error(`scenarios.ts has no setup ${id}.`);
  }
  return setup;
}

/** A library in a setup of the job, with the setup of its app. */
interface Entry {
  setup: Setup;
  library: Library;
  appSetup: Setup;
}

/**
 * The libraries that a job times in a setup. Base UI is the reference from React: its samples go
 * with those of `vdom`. `vapor` times each Vue library.
 */
function entriesOf(setup: Setup): Entry[] {
  const libraries =
    setup.id === 'vdom'
      ? LIBRARIES
      : setup.id === 'vapor'
        ? LIBRARIES.filter((library) => library.framework === 'vue')
        : librariesOf(setup);
  return libraries.map((library) => ({
    setup,
    library,
    appSetup: setupOf(appSetupOf(setup.id, library)),
  }));
}

async function main(): Promise<void> {
  const { values } = parseArgs({
    options: {
      engine: { type: 'string', default: 'chromium' },
      setup: { type: 'string', default: 'vdom' },
      rounds: { type: 'string', default: '30' },
    },
  });
  const engine = values.engine;
  const browserType = browserTypeOf(engine);
  // The setups of one job share each round, so the page can give the ratio of two of them.
  const setups = values.setup.split(',').map((id) => {
    const setup = SETUPS.find((item) => item.id === id && item.framework === 'vue');
    if (setup === undefined) {
      throw new Error(`--setup is a list of vdom, vdom-3.6, vapor-interop and vapor, not ${id}.`);
    }
    return setup;
  });
  const rounds = Number(values.rounds);
  const entries = setups.flatMap(entriesOf);
  const hasCdp = engine === 'chromium';

  /** The page of each entry for each visit, or a reason that the cell has no samples. */
  const cells = new Map<Visit, Map<Entry, { path: string } | { failed: string } | null>>();
  /** The metrics of each setup. */
  const metrics = new Map<Setup, TimeResults['metrics']>(setups.map((setup) => [setup, {}]));
  for (const visit of VISITS) {
    const visitCells = new Map<Entry, { path: string } | { failed: string } | null>();
    for (const entry of entries) {
      const { library, appSetup } = entry;
      const app =
        visit.kind === 'hydration'
          ? hydrationApp(appSetup, library)
          : libraryApp(appSetup, library, visit.scenario);
      const serverError = app && join(app.outDir, SERVER_RENDER_ERROR_FILE);
      visitCells.set(
        entry,
        app === undefined
          ? null
          : serverError !== undefined && existsSync(serverError)
            ? { failed: readFileSync(serverError, 'utf8') }
            : { path: pathOf(visit, appSetup, library) },
      );
    }
    cells.set(visit, visitCells);
    for (const measureName of visit.measures) {
      if (measureName === 'heap' && !hasCdp) {
        continue;
      }
      for (const [setup, setupMetrics] of metrics) {
        setupMetrics[metricOf(visit.scenario, measureName)] = Object.fromEntries(
          entries
            .filter((entry) => entry.setup === setup)
            .map((entry) => {
              const cell = visitCells.get(entry);
              return [
                entry.library.id,
                cell === null || cell === undefined ? null : 'failed' in cell ? cell : [],
              ];
            }),
        );
      }
    }
  }

  const server = await startPreview();
  const browser = await browserType.launch();
  const job = {
    browserVersion: browser.version(),
    playwright: PLAYWRIGHT_VERSION,
    machine: machine(),
    cpuThrottle: hasCdp ? CPU_THROTTLE : null,
    setups: setups.map((setup) => setup.id),
  };

  const timedOut = new Set<string>();

  try {
    for (let round = 1; round <= rounds; round++) {
      const roundStart = performance.now();
      for (const visit of VISITS) {
        const visitCells = cells.get(visit);
        const cases = shuffled(entries).flatMap((entry) => {
          const cell = visitCells?.get(entry);
          if (cell === null || cell === undefined || 'failed' in cell) {
            return [];
          }
          const name = `${visit.scenario} ${visit.kind}, ${entry.setup.id} ${entry.library.id}`;
          return [{ name, entry, url: new URL(cell.path, server.origin).href }];
        });
        const { measured, failed } = await runVisit(
          cases,
          ({ url }) => sample(browser, visit, url),
          timedOut,
        );
        for (const [{ entry }, reason] of failed) {
          const cell = { failed: reason };
          visitCells?.set(entry, cell);
          for (const measureName of visit.measures) {
            const metric = metrics.get(entry.setup)?.[metricOf(visit.scenario, measureName)];
            if (metric) {
              metric[entry.library.id] = cell;
            }
          }
        }
        for (const [{ entry }, measures] of measured) {
          for (const [measureName, value] of Object.entries(measures)) {
            const metric = metricOf(visit.scenario, measureName as Measure);
            const samples = metrics.get(entry.setup)?.[metric]?.[entry.library.id];
            if (Array.isArray(samples)) {
              samples.push(measureName === 'heap' ? value : Math.round(value * 100) / 100);
            }
          }
        }
      }
      const results = readResults();
      const time = results.time as Record<string, Record<string, TimeResults>> | undefined;
      const parts = Object.fromEntries(
        [...metrics].map(([setup, setupMetrics]) => [
          setup.id,
          { ...job, rounds: round, metrics: setupMetrics } satisfies TimeResults,
        ]),
      );
      writeResults({ ...results, time: { ...time, [engine]: { ...time?.[engine], ...parts } } });
      console.log(
        `Round ${String(round)} of ${String(rounds)}: ${String(Math.round((performance.now() - roundStart) / 1000))} s`,
      );
    }
  } finally {
    await browser.close();
    await server.close();
  }
}

if (import.meta.main) {
  await main();
}

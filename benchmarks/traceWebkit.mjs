import { installDriver } from './harness/driver.ts';
import { browserTypeOf, machine, PLAYWRIGHT_VERSION, startPreview } from './runner.ts';
import { LONG_LIST_OPTIONS, VISITS } from './scenarios.ts';
import { runSteps } from './time.ts';

const server = await startPreview();
const browser = await browserTypeOf('webkit').launch();
console.log('WebKit', browser.version(), PLAYWRIGHT_VERSION, machine());
const rounds = Number(process.argv[2] ?? 24);
try {
  for (let round = 0; round < rounds; round++) {
    for (const setup of ['vdom', 'vapor-interop']) {
      for (const visit of VISITS.filter((v) => v.kind === 'list')) {
        for (const library of round % 2 ? ['vase-ui', 'reka-ui'] : ['reka-ui', 'vase-ui']) {
          const context = await browser.newContext();
          const group = [setup, library, visit.scenario].join('/');
          const immediate = round % 3 === 1;
          try {
            await context.addInitScript(installDriver);
            const page = await context.newPage();
            const errors = [];
            page.on('pageerror', (e) => errors.push(e.message));
            page.on('console', (m) => {
              if (['error', 'warning'].includes(m.type())) errors.push(m.text());
            });
            await page.goto(new URL(group + '/?options=' + LONG_LIST_OPTIONS, server.origin).href);
            if (!(await page.evaluate(() => globalThis.crossOriginIsolated)))
              throw Error('No isolation');
            await page.evaluate(() => globalThis.benchmarkDriver.nextFrames());
            const measures = await runSteps(page, undefined, visit, immediate);
            const mode = immediate ? 'immediate' : 'settled';
            console.log('WKVERIFY ' + JSON.stringify({ round, mode, group, ...measures, errors }));
          } finally {
            await context.close();
          }
        }
      }
    }
  }
} finally {
  await browser.close();
  await server.close();
}

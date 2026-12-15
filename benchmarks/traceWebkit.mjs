import { installDriver } from './harness/driver.ts';
import { browserTypeOf, machine, PLAYWRIGHT_VERSION, startPreview } from './runner.ts';
import { LONG_LIST_OPTIONS, VISITS } from './scenarios.ts';
import { runSteps } from './time.ts';

function instrument(mode) {
  if (mode === 'plain') return installDriver;
  const source = installDriver
    .toString()
    .replace(
      'const TIMEOUT = 5000;',
      `
      const TIMEOUT = 5000;
      const mode = '${mode}';
      const now = () => performance.now();
      const raf = window.requestAnimationFrame.bind(window);
      const timer = window.setTimeout.bind(window);
      let origin, openEnd, done, lastFrame;
      const events = [];
      const record = (name, value = null) => events.push([name, now(), value]);
      const mark = (name) => { if(done) record(name,done()); };
      window.requestAnimationFrame = cb => raf(time => {
        lastFrame = time;
        const tracking = !!done;
        if(tracking) mark('raf');
        cb(time);
        if(tracking) mark('rafEnd');
      });
      window.setTimeout = (cb, ms, ...args) => {
        if(typeof cb !== 'function') return timer(cb,ms,...args);
        const label = 'timer:' + (ms ?? 0);
        const id = timer(function(...a) {
          const tracking = !!done;
          if(tracking) mark(label + '#' + id);
          cb.apply(this,a);
          if(tracking) mark('timerEnd#' + id);
        },ms,...args);
        if(done) record('set:' + label + '#' + id);
        return id;
      };
      for(const event of ['focus','blur','scroll','resize','pointermove','selectionchange','input','transitionend','animationend']) {
        window.addEventListener(event, () => mark(event), true);
      }
      const channel = new MessageChannel();
      channel.port1.onmessage = () => mark('message');
      window.readTrace = () => events.map(([k,t,v])=>[k,+(t-origin).toFixed(2),v]);
    `,
    )
    .replace(
      'const start = performance.now();',
      `
      if (condition.kind === 'highlight') {
        done = isDone;
        events.push(['openEnd',openEnd,null],['frameTime',lastFrame,null]);
        record('initial',activeOption()?.textContent);
      }
      const start = performance.now();
      if(done) origin = start;
    `,
    )
    .replace(
      'run();\n            check(start',
      `
        if (!done || mode !== 'idle') run();
        if (done) {
          mark('sync');
          queueMicrotask(() => {
            mark('micro');
            queueMicrotask(() => {
              mark('micro2');
              if(mode==='flush') {
                document.body.getBoundingClientRect();
                mark('flush');
              }
            });
          });
          channel.port2.postMessage(0);
          raf(() => mark('nextFrame'));
        }
        check(start`,
    )
    .replace(
      'document.body.getBoundingClientRect();\n        if (isDone()) {',
      `
        mark('check');
        document.body.getBoundingClientRect();
        mark('layout');
        if (isDone() || (condition.kind==='highlight' && mode==='idle')) {
          if(condition.kind==='open') openEnd=now();
          if(condition.kind==='highlight') record('result',activeOption()?.textContent);
    `,
    )
    .replace(
      '      }),\n    measureNextKeydown:',
      `        if(condition.kind==='highlight') raf(() => mark('sameFrame'));\n      }),\n    measureNextKeydown:`,
    );
  if (!source.includes("mark('sync')") || !source.includes("mark('check')"))
    throw Error('No trace');
  return { content: '(' + source + ')()' };
}

const browser = await browserTypeOf('webkit').launch();
const server = await startPreview();
console.log('WebKit', browser.version(), PLAYWRIGHT_VERSION, machine());
const rounds = Number(process.argv[2] ?? 32);
try {
  for (let round = 0; round < rounds; round++) {
    const mode = ['normal', 'settle', 'normal', 'idle', 'normal', 'flush', 'normal', 'plain'][
      round % 8
    ];
    for (const setup of ['vdom', 'vapor-interop']) {
      for (const visit of VISITS.filter((v) => v.kind === 'list')) {
        for (const library of round % 2 ? ['vase-ui', 'reka-ui'] : ['reka-ui', 'vase-ui']) {
          const context = await browser.newContext();
          const group = [setup, library, visit.scenario].join('/');
          try {
            await context.addInitScript(instrument(mode));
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
            const { openLong, highlight } = await runSteps(page, undefined, visit, mode);
            await page.evaluate(() => globalThis.benchmarkDriver.nextFrames());
            const trace = await page.evaluate(() => globalThis.readTrace?.() ?? []);
            console.log(
              'WKTRACE ' +
                JSON.stringify({ round, mode, group, openLong, highlight, trace, errors }),
            );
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

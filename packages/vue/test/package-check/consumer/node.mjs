import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { createSSRApp, h } from 'vue';
import { renderToString } from 'vue/server-renderer';
import * as vaseUi from '@vase-ui/vue';
import { Avatar } from '@vase-ui/vue/avatar';
import { Calendar } from '@vase-ui/vue/calendar';
import { MultiPart } from '@vase-ui/vue/multi-part';
import { ScriptedPart } from '@vase-ui/vue/scripted-part';
import { SinglePart } from '@vase-ui/vue/single-part';

assert.equal(vaseUi.SinglePart, SinglePart);
assert.equal(vaseUi.MultiPart, MultiPart);

const html = await renderToString(h(SinglePart, { orientation: 'vertical' }, () => 'text'));
assert.equal(html, '<div data-single-part data-orientation="vertical"><!--[-->text<!--]--></div>');

await assert.rejects(import('@vase-ui/vue/common/part-marker'));

const scriptedHtml = await renderToString(h(ScriptedPart));
assert.ok(scriptedHtml.includes('data-scripted-part-ran'), scriptedHtml);

// In production, Vue gives the scope id of a page to a part only when the root of the part is one
// element. These parts have a comment beside their root in the template.
const page = {
  __scopeId: 'data-v-page',
  render: () =>
    h(Calendar.Root, { today: Temporal.PlainDate.from('2026-12-26') }, () =>
      h(Calendar.Months, null, {
        month: ({ month }) =>
          h(Calendar.Month, { month }, () => [
            h(Calendar.Caption, { id: 'caption' }),
            h(Calendar.Weekday, { id: 'weekday', weekday: 1 }),
            h(Calendar.ViewTrigger, { id: 'view-trigger' }),
          ]),
      }),
    ),
};
const pageHtml = await renderToString(createSSRApp(page));
for (const id of ['caption', 'weekday', 'view-trigger']) {
  const [tag] = pageHtml.match(new RegExp(`<[^>]* id="${id}"[^>]*>`));
  assert.match(tag, / data-v-page/);
}

const errors = [];
const imageWithNoRoot = createSSRApp({ render: () => h(Avatar.Image) });
imageWithNoRoot.config.errorHandler = (error) => errors.push(error.message);
await renderToString(imageWithNoRoot);
assert.deepEqual(errors, ['Vase UI error #3 ["Image"]: https://vase-ui.com/errors#3']);

// Vue checks props only in its development build, and `vue` reads NODE_ENV when it loads.
execFileSync(process.execPath, [fileURLToPath(new URL('development.mjs', import.meta.url))], {
  stdio: 'inherit',
  env: { ...process.env, NODE_ENV: 'development' },
});

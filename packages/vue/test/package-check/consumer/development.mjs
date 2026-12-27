import assert from 'node:assert/strict';
import { createSSRApp, h } from 'vue';
import { renderToString } from 'vue/server-renderer';
import { Avatar } from '@vase-ui/vue/avatar';
import { Select } from '@vase-ui/vue/select';
import { Tooltip } from '@vase-ui/vue/tooltip';
import { propTypeWarnings } from './propTypes.mjs';

const warnings = [];
const app = createSSRApp({
  render: () =>
    h(Tooltip.Root, () => h(Select.Root, () => h(Tooltip.Trigger, { as: Select.Trigger }))),
});
app.config.warnHandler = (message) => warnings.push(message);

const html = await renderToString(app);
assert.ok(html.includes('aria-haspopup="listbox"'), html);
assert.deepEqual(warnings, []);

const errors = [];
const imageWithNoRoot = createSSRApp({ render: () => h(Avatar.Image) });
imageWithNoRoot.config.errorHandler = (error) => errors.push(error.message);
// After the setup throws, Vue warns that the component has no render function.
imageWithNoRoot.config.warnHandler = () => {};
await renderToString(imageWithNoRoot);
assert.deepEqual(errors, [
  'Vase UI error #3: <Avatar.Image> must be inside <Avatar.Root>. Without a root the part has no image status to read. Put the part inside <Avatar.Root>.',
]);

const refusedValues = await propTypeWarnings();
assert.ok(
  refusedValues.length === 0,
  `Vue refuses a value that the declared type of a prop allows. Declare the type that the runtime type lacks in scripts/globalTypes.d.ts.\n${refusedValues.join('\n')}`,
);

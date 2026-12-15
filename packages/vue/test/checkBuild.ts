import { expect, inject } from 'vitest';
import { getCurrentInstance, h } from 'vue';
import { Button } from '@vase-ui/vue/button';
import { Checkbox } from '@vase-ui/vue/checkbox';
import { Input } from '@vase-ui/vue/input';
import { NumberField } from '@vase-ui/vue/number-field';
import { OTPField } from '@vase-ui/vue/otp-field';
import { Toggle } from '@vase-ui/vue/toggle';
import { ToggleGroup } from '@vase-ui/vue/toggle-group';
import { Toolbar } from '@vase-ui/vue/toolbar';
import { createRenderer } from './createRenderer';
import { isVaporApp } from './testApp';
import Buttons from './fixtures/Buttons.vue';
import Inputs from './fixtures/Inputs.vue';
import NumberFields from './fixtures/NumberFields.vue';
import OTPFields from './fixtures/OTPFields.vue';
import Toggles from './fixtures/Toggles.vue';
import ToggleGroupParts from './fixtures/ToggleGroupParts.vue';
import ToolbarParts from './fixtures/ToolbarParts.vue';

const fixtures = {
  Buttons,
  Inputs,
  NumberFields,
  OTPFields,
  Toggles,
  ToggleGroupParts,
  ToolbarParts,
};
const parts = {
  Button,
  Checkbox,
  Input,
  NumberField: NumberField.Root,
  OTPField: OTPField.Root,
  Toggle,
  ToggleGroup,
  Toolbar: Toolbar.Root,
};

function checkComponents(components: Record<string, object>, vapor: boolean) {
  for (const [name, component] of Object.entries(components)) {
    expect('__vapor' in component && component.__vapor === true, name).toBe(vapor);
  }
}

checkComponents(fixtures, inject('app').startsWith('vapor'));
checkComponents(parts, inject('testParts') === 'vapor');

const { render } = createRenderer();
let vaporRoot: boolean | undefined;
const { unmount, container } = await render(() => {
  const root = getCurrentInstance()?.root;
  if (root) vaporRoot = 'vapor' in root && root.vapor === true;
  return h('span');
});
unmount();
container.remove();
const vaporApp = inject('testApp') === 'vapor';
expect(vaporRoot, 'createRenderer root').toBe(vaporApp);
expect(isVaporApp, 'isVaporApp').toBe(vaporApp);

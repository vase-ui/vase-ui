import { expect, inject } from 'vitest';
import { Button } from '@vase-ui/vue/button';
import { Checkbox } from '@vase-ui/vue/checkbox';
import { Input } from '@vase-ui/vue/input';
import { NumberField } from '@vase-ui/vue/number-field';
import { OTPField } from '@vase-ui/vue/otp-field';
import { Toggle } from '@vase-ui/vue/toggle';
import { ToggleGroup } from '@vase-ui/vue/toggle-group';
import { Toolbar } from '@vase-ui/vue/toolbar';
import { createTestApp } from './testApp';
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

const app = inject('app');
const vaporParts = app === 'vapor' || app === 'vdom-interop';
const root = createTestApp({})._component;
expect('__vapor' in root, 'test app').toBe(inject('testApp') === 'vapor');
expect(inject('testParts')).toBe(vaporParts ? 'vapor' : 'vdom');
for (const [name, component] of Object.entries(fixtures)) {
  expect('__vapor' in component, name).toBe(app.startsWith('vapor'));
}
for (const [name, component] of Object.entries(parts)) {
  expect('__vapor' in component, name).toBe(vaporParts);
}

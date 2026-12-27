import { expect, inject } from 'vitest';
import { server } from 'vitest/browser';
import { Button } from '@vase-ui/vue/button';
import { Checkbox } from '@vase-ui/vue/checkbox';
import { Input } from '@vase-ui/vue/input';
import { NumberField } from '@vase-ui/vue/number-field';
import { OTPField } from '@vase-ui/vue/otp-field';
import { Toggle } from '@vase-ui/vue/toggle';
import { ToggleGroup } from '@vase-ui/vue/toggle-group';
import { Toolbar } from '@vase-ui/vue/toolbar';
import type { AppKind } from './render';
import MultiPartItem from './package-check/src/multi-part/item/MultiPartItem.vue';
import SinglePart from './package-check/src/single-part/SinglePart.vue';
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
  MultiPartItem,
  NumberField: NumberField.Root,
  OTPField: OTPField.Root,
  SinglePart,
  Toggle,
  ToggleGroup,
  Toolbar: Toolbar.Root,
};

function checkComponents(components: Record<string, object>, vapor: boolean) {
  for (const [name, component] of Object.entries(components)) {
    expect('__vapor' in component && component.__vapor, name).toBe(vapor);
  }
}

// A case that needs another app skips itself, so no test fails when a project gives the wrong app. The
// name of a project without an app is the name of a browser.
const APPS: Record<string, AppKind> = {
  'vapor-parts': 'vapor-interop',
  'vdom app, vdom parts': 'vdom',
  'vapor app, vdom parts': 'vapor-interop',
  'vapor app, vapor parts': 'vapor',
  'vdom app, vapor parts': 'vdom-interop',
};
const project = server.config.name!.replace(/ \(\w+\)$/, '');
const app = APPS[project] ?? 'vdom';

expect(inject('app'), `app of the project ${project}`).toBe(app);
checkComponents(fixtures, app.startsWith('vapor'));
checkComponents(parts, /vapor.parts$/.test(project));

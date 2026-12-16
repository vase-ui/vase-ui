import { expect, inject, it } from 'vitest';
import { DateField } from '@vase-ui/vue/date-field';
import { DatePicker } from '@vase-ui/vue/date-picker';
import { DateRangePicker } from '@vase-ui/vue/date-range-picker';
import { ScrollArea } from '@vase-ui/vue/scroll-area';
import { TimeClock } from '@vase-ui/vue/time-clock';
import { TimeField } from '@vase-ui/vue/time-field';
import { TimePicker } from '@vase-ui/vue/time-picker';
import StyleDisableScrollbar from '../../src/scroll-area/StyleDisableScrollbar.vue';
import PrehydrationScript from '../../src/tabs/PrehydrationScript.vue';
import SinglePart from '../package-check/src/single-part/SinglePart.vue';

const parts = {
  'DateField.Input': DateField.Input,
  'DateField.Root': DateField.Root,
  'DatePicker.Root': DatePicker.Root,
  'DateRangePicker.Root': DateRangePicker.Root,
  PrehydrationScript,
  'ScrollArea.Root': ScrollArea.Root,
  SinglePart,
  StyleDisableScrollbar,
  'TimeClock.Root': TimeClock.Root,
  'TimeField.Root': TimeField.Root,
  'TimePicker.Root': TimePicker.Root,
};

it.each(Object.entries(parts))('%s uses the part build of the Node project', (_, part) => {
  expect('__vapor' in part && part.__vapor).toBe(inject('testParts') === 'vapor');
});

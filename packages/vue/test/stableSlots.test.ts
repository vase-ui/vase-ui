import { describe, expect, it, vi } from 'vitest';
import { reactive } from 'vue';
import { mount } from './render';
import { flushMicrotasks, screen, waitFor, waitForPositioned } from '#test-utils';
import DatePickerPositionerSlots from './fixtures/DatePickerPositionerSlots.vue';
import DateRangePickerPositionerSlots from './fixtures/DateRangePickerPositionerSlots.vue';
import TimePickerPositionerSlots from './fixtures/TimePickerPositionerSlots.vue';

const partsWithPopup = [
  {
    name: 'DatePicker.Positioner',
    Fixture: DatePickerPositionerSlots,
  },
  {
    name: 'DateRangePicker.Positioner',
    Fixture: DateRangePickerPositionerSlots,
  },
  {
    name: 'TimePicker.Positioner',
    Fixture: TimePickerPositionerSlots,
  },
];

describe('a part that renders another part, with a popup below it', () => {
  async function renderPartAgain(part: (typeof partsWithPopup)[number], hasElementSlot: boolean) {
    const onInnerRender = vi.fn();
    const { Fixture } = part;
    const scene = reactive({ active: false });
    mount(Fixture, { scene, hasElementSlot, onInnerRender });
    const positioner = await screen.findByTestId('positioner');
    await waitForPositioned(positioner);
    await flushMicrotasks();
    expect(positioner).toHaveAttribute('data-active', 'false');
    expect(onInnerRender).toHaveBeenCalled();
    onInnerRender.mockClear();

    scene.active = true;
    await waitFor(() => expect(positioner).toHaveAttribute('data-active', 'true'));
    await flushMicrotasks();

    return onInnerRender;
  }

  it.each(partsWithPopup)(
    '$name does not render the content again when the part renders',
    async (part) => {
      expect(await renderPartAgain(part, false)).not.toHaveBeenCalled();
    },
  );

  it.each(partsWithPopup)(
    '$name does not render the content of the element slot again when the part renders',
    async (part) => {
      expect(await renderPartAgain(part, true)).not.toHaveBeenCalled();
    },
  );
});

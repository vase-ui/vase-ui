import { describe, expect, onTestFinished, test } from 'vitest';
import { server, userEvent } from 'vitest/browser';
import { nextTick, reactive } from 'vue';
import type {
  SliderRootChangeEventDetails,
  SliderRootCommitEventDetails,
} from '@vase-ui/vue/slider';
import { dataAttributes } from '../../test/field';
import SliderInToolbar from '../../test/fixtures/SliderInToolbar.vue';
import SliderLabelToggle from '../../test/fixtures/SliderLabelToggle.vue';
import SliderPartAlone from '../../test/fixtures/SliderPartAlone.vue';
import SliderParts from '../../test/fixtures/SliderParts.vue';
import SliderSlots from '../../test/fixtures/SliderSlots.vue';
import { takeReportedMessages } from '../../test/reportedMessages';
import { mount, mountError, settle } from '../../test/render';

type Attrs = Record<string, unknown>;

async function mountSlider(props: {
  root?: Attrs;
  thumbs?: Attrs[];
  thumbText?: string;
  label?: 'before' | 'after';
  labelAttrs?: Attrs;
  value?: 'before' | 'after';
  field?: Attrs;
  fieldset?: { native: boolean; disabled: boolean };
}) {
  const { root, exposed } = mount(SliderParts, props);
  await nextTick();
  const inputs = () => [...root.querySelectorAll<HTMLInputElement>('input[type=range]')];
  return {
    root,
    exposed,
    group: root.querySelector<HTMLElement>('[role=group]')!,
    inputs,
    input: (index = 0) => inputs()[index]!,
    thumb: (index = 0) => inputs()[index]!.parentElement!,
    values: () => inputs().map((input) => input.valueAsNumber),
    output: () => root.querySelector('output')!,
    label: () => root.querySelector<HTMLLabelElement>('[role=group] label')!,
    focused: () => document.activeElement as HTMLElement,
  };
}

/** Props of `Slider.Root` with `v-model`, which write each event in `log`. */
function sliderModel(log: string[], modelValue: unknown, write = true) {
  const root = reactive<Attrs>({
    modelValue,
    onValueChange: (value: unknown, details: SliderRootChangeEventDetails) =>
      log.push(`change ${String(value)} ${details.reason} ${details.activeThumbIndex}`),
    onValueCommitted: (value: unknown, details: SliderRootCommitEventDetails) =>
      log.push(`commit ${String(value)} ${details.reason}`),
  });
  root['onUpdate:modelValue'] = (value: unknown) => {
    log.push(`update ${String(value)}`);
    if (write) root.modelValue = value;
  };
  return root;
}

async function press(input: HTMLInputElement, keys: string) {
  input.focus();
  await userEvent.keyboard(keys);
  await nextTick();
}

describe('the parts', () => {
  test('render their elements with the state attributes; the thumb holds a range input; a template ref has the element', async () => {
    const { root, exposed, group, input, thumb } = await mountSlider({
      root: { defaultValue: 30 },
      label: 'before',
      value: 'after',
      thumbText: 'Volume',
    });
    expect(group.tagName).toBe('DIV');
    expect(exposed.root.element).toBe(group);
    expect(exposed.control.element).toBe(group.querySelector('[style*="touch-action"]'));
    expect(exposed.control.element).not.toHaveAttribute('tabindex');
    expect(exposed.thumbs[0].element).toBe(thumb());
    expect(exposed.thumbs[0].input).toBe(input());
    expect(root.querySelector('[role=group] label')!.tagName).toBe('LABEL');
    expect(root.querySelector('output')).toHaveAttribute('aria-live', 'off');
    const parts = group.querySelectorAll('[data-orientation]');
    expect(parts).toHaveLength(6);
    for (const part of [group, ...parts]) {
      // The output writes the values as text.
      expect(dataAttributes(part)).toEqual(
        part.localName === 'output'
          ? ['data-allow-mismatch', 'data-orientation']
          : ['data-orientation'],
      );
    }
    expect(input().type).toBe('range');
    // The input has the place and the size of the thumb.
    expect(input().getBoundingClientRect().toJSON()).toEqual(
      thumb().getBoundingClientRect().toJSON(),
    );
    expect(input().getAttributeNames().sort()).toEqual([
      'aria-labelledby',
      'aria-orientation',
      'id',
      'max',
      'min',
      'step',
      'style',
      'type',
      'value',
    ]);
  });

  test.each(['horizontal', 'vertical'])(
    'in a %s slider, the box of the input is the box of its thumb, so a screen reader marks the thumb',
    async (orientation) => {
      for (const thumbAlignment of ['center', 'edge']) {
        const { input, thumb } = await mountSlider({
          root: { defaultValue: 30, orientation, thumbAlignment },
        });
        await settle();
        const box = thumb().getBoundingClientRect().toJSON();
        expect(box).toMatchObject({ width: 10, height: 10 });
        expect(input().getBoundingClientRect().toJSON(), thumbAlignment).toEqual(box);
      }
    },
  );

  test('autofocus of a thumb goes to its input', async () => {
    const { input, thumb } = await mountSlider({ thumbs: [{ autofocus: true }] });
    expect(input()).toHaveAttribute('autofocus');
    expect(thumb()).not.toHaveAttribute('autofocus');
  });

  test('the element slot renders the elements of the developer; the input of a thumb can be in a Teleport', async () => {
    const target = document.body.appendChild(document.createElement('div'));
    const { root, exposed } = mount(SliderSlots, { target });
    await nextTick();
    const section = root.querySelector('section')!;
    expect(section).toHaveAttribute('role', 'group');
    expect(section).toHaveAttribute('data-values', '20,60');
    expect(exposed.root.element).toBe(section);
    expect(exposed.label.element).toBe(root.querySelector('.Label'));
    expect(exposed.value.element.textContent).toBe('20 to 60');
    expect(exposed.control.element).toBe(root.querySelector('.Control'));
    expect(exposed.track.element).toBe(root.querySelector('.Track'));
    expect(exposed.indicator.element).toBe(root.querySelector('.StyledDiv'));
    expect(exposed.thumb.element).toBe(root.querySelector('.Thumb'));
    const [start, end] = [
      root.querySelector<HTMLInputElement>('.Input')!,
      target.querySelector('input')!,
    ];
    expect(exposed.thumb.input).toBe(start);
    expect([start.value, end.value, end.name]).toEqual(['20', '60', 'volume']);
    // The `element` slot gives the input another `id`, and the parts name it.
    expect(root.querySelector('.Label')).toHaveAttribute('for', 'start-input');
    expect(exposed.value.element).toHaveAttribute('for', `start-input ${end.id}`);
    end.focus();
    await userEvent.keyboard('{ArrowRight}');
    await nextTick();
    expect(section).toHaveAttribute('data-values', '20,61');
    expect(new FormData(root.querySelector('form')!).getAll('volume')).toEqual(['20']);
    target.remove();
  });

  test('the attributes of a thumb: aria-*, tabindex, autofocus, focus, blur and keydown go to the input; the others to the thumb; the developer wins on each', async () => {
    const log: string[] = [];
    const record = (name: string) => (event: Event) =>
      log.push(`${name} ${(event.currentTarget as Element).localName}`);
    const { input, thumb } = await mountSlider({
      thumbs: [
        {
          class: 'Thumb',
          'data-kind': 'start',
          'aria-label': 'Start',
          'aria-orientation': 'vertical',
          tabindex: -1,
          style: { position: 'relative' },
          onFocus: record('focus'),
          onBlur: record('blur'),
          onKeydown: record('keydown'),
          onKeydownCapture: record('keydown capture'),
          onFocusin: record('focusin'),
          onInput: record('input'),
          onClick: record('click'),
        },
      ],
    });
    expect(thumb()).toHaveClass('Thumb');
    expect(thumb()).toHaveAttribute('data-kind', 'start');
    expect(thumb().style.position).toBe('relative');
    expect(input()).toHaveAttribute('aria-label', 'Start');
    expect(input()).toHaveAttribute('aria-orientation', 'vertical');
    expect(input()).toHaveAttribute('tabindex', '-1');
    expect(input()).not.toHaveAttribute('aria-labelledby');
    expect(thumb()).not.toHaveAttribute('aria-label');
    await press(input(), '{ArrowRight}');
    input().dispatchEvent(new Event('input', { bubbles: true }));
    input().blur();
    thumb().click();
    expect(log).toEqual([
      'focus input',
      'focusin div',
      'keydown capture input',
      'keydown input',
      'input div',
      'blur input',
      'click div',
    ]);
  });
});

describe('the value', () => {
  test('with no model and no default it is min; a number makes one thumb, an array one value for each thumb', async () => {
    const one = await mountSlider({ root: { min: 10 } });
    expect(one.values()).toEqual([10]);
    const range = await mountSlider({ root: { defaultValue: [70, 20] }, thumbs: [{}, {}] });
    expect(range.values()).toEqual([20, 70]);
    expect(range.output()).toBeNull();
  });

  test('a controlled slider shows only what the parent writes; undefined makes it uncontrolled with its value', async () => {
    const log: string[] = [];
    const root = sliderModel(log, 50, false);
    const { input, values } = await mountSlider({ root });
    await press(input(), '{ArrowRight}');
    await settle();
    expect(log).toEqual(['change 51 keyboard 0', 'update 51', 'commit 51 keyboard']);
    expect(values()).toEqual([50]);
    root.modelValue = undefined;
    await nextTick();
    expect(values()).toEqual([50]);
    await press(input(), '{ArrowRight}');
    expect(values()).toEqual([51]);
  });

  test('a value of the parent shows at the nearest value of the grid, with no event; max off the grid gives the last value below it', async () => {
    const log: string[] = [];
    const root = sliderModel(log, 33);
    Object.assign(root, { step: 10 });
    const { values, output } = await mountSlider({ root, value: 'after' });
    expect(values()).toEqual([30]);
    root.modelValue = 35;
    await nextTick();
    expect(values()).toEqual([40]);
    expect(output().textContent).toBe('40');
    Object.assign(root, { min: 6, max: 108, modelValue: 200 });
    await nextTick();
    expect(values()).toEqual([106]);
    expect(log).toEqual([]);
  });

  test('an action on a model off the grid or out of order gives one event with the shown form', async () => {
    const log: string[] = [];
    const root = sliderModel(log, Object.freeze([2, 1]));
    const { input } = await mountSlider({ root, thumbs: [{}, {}] });
    input(0).dispatchEvent(new Event('input', { bubbles: true }));
    await settle();
    expect(log).toEqual(['change 1,2 input-change 0', 'update 1,2', 'commit 1,2 input-change']);
    log.length = 0;
    input(0).dispatchEvent(new Event('input', { bubbles: true }));
    expect(log).toEqual([]);
  });

  test('the input shows its value when max grows over it', async () => {
    const root = reactive<Attrs>({ modelValue: 150, max: 100 });
    const { values } = await mountSlider({ root });
    expect(values()).toEqual([100]);
    root.max = 200;
    await nextTick();
    expect(values()).toEqual([150]);
  });

  test('a decimal step gives exact values', async () => {
    const { input, values } = await mountSlider({
      root: { defaultValue: 0.2, min: 0, max: 1, step: 0.1 },
    });
    await press(input(), '{ArrowRight}');
    expect(values()).toEqual([0.3]);
  });

  test('with max not above min each value is min, and no action changes it; a development build warns', async () => {
    const log: string[] = [];
    const root = sliderModel(log, 50);
    Object.assign(root, { min: 10, max: 10 });
    const { input, values, thumb, root: element } = await mountSlider({ root });
    expect(takeReportedMessages()).toEqual([
      'console.warn: Vase UI: Slider `max` must be greater than `min`. With `max` at or below `min`, the slider has no range of values to choose from. Set `max` above `min`.',
    ]);
    expect(values()).toEqual([10]);
    expect(thumb().style.insetInlineStart).toBe('0%');
    await press(input(), '{ArrowRight}{End}');
    const control = element.querySelector<HTMLElement>('[style*="touch-action"]')!;
    control.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, buttons: 1 }));
    control.dispatchEvent(new PointerEvent('pointerup', { bubbles: true }));
    expect(log).toEqual([]);
  });

  test('a thumb with no value changes nothing', async () => {
    const log: string[] = [];
    const { input } = await mountSlider({ root: sliderModel(log, [20]), thumbs: [{}, {}] });
    await press(input(1), '{ArrowRight}');
    expect(log).toEqual([]);
    expect(input(1).parentElement!.style.insetInlineStart).toBe('');
  });
});

describe('the events', () => {
  test('VUE-147: a change gives one valueChange with the native event and then one update:modelValue; a cancel keeps the value and each input', async () => {
    const log: string[] = [];
    const root = sliderModel(log, [20, 40]);
    const events: SliderRootChangeEventDetails[] = [];
    let cancel = false;
    root.onValueChange = (value: unknown, details: SliderRootChangeEventDetails) => {
      log.push(`change ${String(value)}`);
      events.push(details);
      if (cancel) details.cancel();
    };
    root.name = 'volume';
    const { input, values } = await mountSlider({ root, thumbs: [{}, {}] });
    await press(input(1), '{ArrowLeft}');
    expect(log).toEqual(['change 20,39', 'update 20,39', 'commit 20,39 keyboard']);
    expect(events[0]!.event).toBeInstanceOf(KeyboardEvent);
    expect(events[0]!.event.target).toBe(input(1));
    expect(input(1).name).toBe('volume');
    expect(events[0]!.activeThumbIndex).toBe(1);
    cancel = true;
    log.length = 0;
    await press(input(1), '{ArrowLeft}');
    input(0).value = '30';
    input(0).dispatchEvent(new Event('input', { bubbles: true }));
    await settle();
    expect(log).toEqual(['change 20,38', 'change 30,39']);
    expect(values()).toEqual([20, 39]);
    expect(events[2]!.reason).toBe('input-change');
    expect(events[2]!.event.type).toBe('input');
  });

  test('a native input event changes the thumb to its limit at most and commits; a change event gives nothing', async () => {
    const log: string[] = [];
    const root = sliderModel(log, [20, 40, 80]);
    const { input, values } = await mountSlider({ root, thumbs: [{}, {}, {}] });
    input(1).value = '90';
    input(1).dispatchEvent(new Event('input', { bubbles: true }));
    input(1).dispatchEvent(new Event('change', { bubbles: true }));
    await settle();
    expect(values()).toEqual([20, 80, 80]);
    expect(log).toEqual([
      'change 20,80,80 input-change 1',
      'update 20,80,80',
      'commit 20,80,80 input-change',
    ]);
  });
});

describe('the keys', () => {
  test.each([
    {
      orientation: 'horizontal',
      dir: 'ltr',
      up: ['ArrowUp', 'ArrowRight'],
      down: ['ArrowDown', 'ArrowLeft'],
    },
    {
      orientation: 'horizontal',
      dir: 'rtl',
      up: ['ArrowUp', 'ArrowLeft'],
      down: ['ArrowDown', 'ArrowRight'],
    },
    {
      orientation: 'vertical',
      dir: 'ltr',
      up: ['ArrowUp', 'ArrowRight'],
      down: ['ArrowDown', 'ArrowLeft'],
    },
    {
      orientation: 'vertical',
      dir: 'rtl',
      up: ['ArrowUp', 'ArrowLeft'],
      down: ['ArrowDown', 'ArrowRight'],
    },
  ])(
    '$orientation, $dir: $up go one step up and $down one step down; Shift with an arrow, Page Up and Page Down a large step; Home and End to the ends',
    async ({ orientation, dir, up, down }) => {
      const { input, values } = await mountSlider({
        root: { defaultValue: 50, orientation, dir, largeStep: 20 },
      });
      // The native control has the axis of the slider in each browser.
      expect(input().style.writingMode).toBe(orientation === 'vertical' ? 'vertical-lr' : '');
      const after = async (key: string) => {
        await press(input(), key);
        return values()[0];
      };
      expect(await after(`{${up[0]}}`)).toBe(51);
      expect(await after(`{${up[1]}}`)).toBe(52);
      expect(await after(`{${down[0]}}`)).toBe(51);
      expect(await after(`{${down[1]}}`)).toBe(50);
      expect(await after(`{Shift>}{${up[1]}}{/Shift}`)).toBe(70);
      expect(await after('{PageDown}')).toBe(50);
      expect(await after('{PageUp}')).toBe(70);
      expect(await after(`{Shift>}{${down[0]}}{/Shift}`)).toBe(50);
      expect(await after('{End}')).toBe(100);
      expect(await after('{Home}')).toBe(0);
      expect(input()).toHaveAttribute('aria-orientation', orientation);
      // A large step stops at the ends.
      expect(await after(`{${up[0]}}`)).toBe(1);
      expect(await after(`{Shift>}{${down[1]}}{/Shift}`)).toBe(0);
      expect(await after(`{${up[1]}}`)).toBe(1);
      expect(await after('{PageDown}')).toBe(0);
      expect(await after('{End}{ArrowDown}')).toBe(99);
      expect(await after(`{Shift>}{${up[0]}}{/Shift}`)).toBe(100);
      expect(await after(`{${down[1]}}`)).toBe(99);
      expect(await after('{PageUp}')).toBe(100);
    },
  );

  test('a key prevents its default action and stops at the ends with no event; End gives the largest value of the grid', async () => {
    const log: string[] = [];
    const root = sliderModel(log, 95);
    const prevented: boolean[] = [];
    Object.assign(root, {
      step: 10,
      max: 99,
      onKeydown: (event: KeyboardEvent) => prevented.push(event.defaultPrevented),
    });
    const { input, values } = await mountSlider({ root });
    await press(input(), '{End}{ArrowRight}{Enter}');
    expect(values()).toEqual([90]);
    expect(prevented).toEqual([true, true, false]);
    expect(log).toEqual(['change 90 keyboard 0', 'update 90', 'commit 90 keyboard']);
  });

  test('a large step off the grid goes on to the next value of the grid in the direction of the key', async () => {
    const { input, values } = await mountSlider({
      root: { defaultValue: 20, step: 2, largeStep: 5 },
    });
    await press(input(), '{PageUp}');
    expect(values()).toEqual([26]);
    await press(input(), '{PageDown}');
    expect(values()).toEqual([20]);
  });

  test('a key from a value of the parent off the grid goes to the next value of the grid', async () => {
    const log: string[] = [];
    const { input, values } = await mountSlider({ root: sliderModel(log, 5.4698) });
    expect(values()).toEqual([5]);
    await press(input(), '{ArrowRight}');
    expect(values()).toEqual([6]);
    expect(log[0]).toBe('change 6 keyboard 0');
  });

  test('a keydown listener of a thumb gets each key, and its preventDefault() keeps the value, as on a native range input', async () => {
    const log: string[] = [];
    const keys: string[] = [];
    const { input, values } = await mountSlider({
      root: sliderModel(log, 50),
      thumbs: [
        {
          onKeydown: (event: KeyboardEvent) => {
            keys.push(event.key);
            event.preventDefault();
          },
        },
      ],
    });
    await press(input(), '{ArrowRight}{End}{PageDown}{Enter}');
    await settle();
    expect(keys).toEqual(['ArrowRight', 'End', 'PageDown', 'Enter']);
    expect(values()).toEqual([50]);
    expect(log).toEqual([]);
  });

  test('the keys change the value of a slider in a shadow root', async () => {
    const host = document.body.appendChild(document.createElement('div'));
    onTestFinished(() => host.remove());
    const shadow = host.attachShadow({ mode: 'open' });
    const { root } = mount(SliderParts, { root: { defaultValue: 50 } }, shadow);
    await nextTick();
    const input = root.querySelector<HTMLInputElement>('input[type=range]')!;
    await press(input, '{ArrowRight}');
    expect(input.valueAsNumber).toBe(51);
  });

  test('in a range, a key stops at the limit of the thumb, with the least distance; Home and End go to the limits', async () => {
    const { input, values } = await mountSlider({
      root: { defaultValue: [20, 40, 80], minStepsBetweenValues: 5 },
      thumbs: [{}, {}, {}],
    });
    await press(input(1), '{End}');
    expect(values()).toEqual([20, 75, 80]);
    await press(input(1), '{Home}');
    expect(values()).toEqual([20, 25, 80]);
    await press(input(1), '{ArrowLeft}');
    expect(values()).toEqual([20, 25, 80]);
  });

  test('Ctrl, Alt and Meta with a key change nothing and keep the shortcut of the browser', async () => {
    const log: string[] = [];
    const prevented: boolean[] = [];
    const root = sliderModel(log, 50);
    root.onKeydown = (event: KeyboardEvent) => prevented.push(event.defaultPrevented);
    const { input, values } = await mountSlider({ root });
    for (const modifier of ['Control', 'Alt', 'Meta']) {
      for (const key of ['ArrowRight', 'ArrowDown', 'PageUp', 'End']) {
        await press(input(), `{${modifier}>}{${key}}{/${modifier}}`);
        await settle();
      }
    }
    expect(values()).toEqual([50]);
    expect(log).toEqual([]);
    expect(prevented).not.toContain(true);
    // An `input` event of a later task changes the value.
    input().value = '60';
    input().dispatchEvent(new Event('input', { bubbles: true }));
    expect(log).toEqual(['change 60 input-change 0', 'update 60', 'commit 60 input-change']);
  });

  // Chromium and WebKit change a range input at an arrow key with Ctrl, Alt or Meta.
  test.runIf(server.browser !== 'firefox')(
    'the thumb refuses the input event of a key with Ctrl and writes its value back',
    async () => {
      const inputs: string[] = [];
      const { input } = await mountSlider({
        root: { defaultValue: 50 },
        thumbs: [
          { onInput: (event: Event) => inputs.push((event.target as HTMLInputElement).value) },
        ],
      });
      await press(input(), '{Control>}{ArrowRight}{/Control}');
      expect(inputs).toEqual(['50']);
      expect(input().value).toBe('50');
    },
  );

  test('the toolbar around the slider ignores the keys of a thumb, which bubble through it; a button in the root stays an item of the toolbar', async () => {
    const { root } = mount(SliderInToolbar);
    await nextTick();
    const keys: string[] = [];
    root.querySelector('[role=toolbar]')!.addEventListener('keydown', (event) => {
      keys.push((event as KeyboardEvent).key);
    });
    const input = root.querySelector<HTMLInputElement>('input[type=range]')!;
    await press(input, '{ArrowRight}{End}');
    expect(keys).toEqual(['ArrowRight', 'End']);
    expect(document.activeElement).toBe(input);
    expect(input.value).toBe('100');
    root.querySelector<HTMLElement>('#first')!.focus();
    await userEvent.keyboard('{ArrowRight}');
    expect(document.activeElement).toBe(root.querySelector('#inside'));
  });

  test('a listener of valueChange that moves the focus keeps it there', async () => {
    const { input, focused } = await mountSlider({
      root: { defaultValue: 50, onValueChange: () => document.getElementById('after')!.focus() },
    });
    input().focus({ focusVisible: false });
    await userEvent.keyboard('{ArrowRight}');
    expect(focused().id).toBe('after');
  });

  test('the keys of the input bubble from it', async () => {
    const keys: string[] = [];
    const { root, input, values } = await mountSlider({ root: { defaultValue: 50 } });
    root.addEventListener('keydown', (event) => keys.push(event.key));
    await press(input(), '{ArrowRight}{Home}{End}{PageDown}{PageUp}');
    expect(values()).toEqual([100]);
    expect(keys).toEqual(['ArrowRight', 'Home', 'End', 'PageDown', 'PageUp']);
  });
});

describe('the direction', () => {
  test('the thumbs follow the direction of the root element at the mount, at the focus of a thumb and at a key', async () => {
    const container = document.body.appendChild(document.createElement('div'));
    container.dir = 'rtl';
    const { root } = mount(SliderParts, { root: { defaultValue: 30 } }, container);
    await nextTick();
    const input = root.querySelector<HTMLInputElement>('input[type=range]')!;
    const thumb = input.parentElement!;
    expect(thumb.style.translate).toBe('50% -50%');
    container.dir = 'ltr';
    input.focus();
    await nextTick();
    expect(thumb.style.translate).toBe('-50% -50%');
    container.dir = 'rtl';
    await userEvent.keyboard('{ArrowRight}');
    await nextTick();
    expect(input.valueAsNumber).toBe(29);
    expect(thumb.style.translate).toBe('50% -50%');
    container.remove();
  });
});

describe('the active thumb', () => {
  test('is the thumb whose input has the focus; in a range it has z-index 2, and after a blur 1; a disabled thumb is not active', async () => {
    const thumbs = reactive<Attrs[]>([{}, {}]);
    const { input, thumb } = await mountSlider({ root: { defaultValue: [20, 40] }, thumbs });
    const zIndexes = () => [thumb(0).style.zIndex, thumb(1).style.zIndex];
    expect(zIndexes()).toEqual(['', '']);
    input(1).focus();
    await nextTick();
    expect(zIndexes()).toEqual(['', '2']);
    input(0).focus();
    await nextTick();
    expect(zIndexes()).toEqual(['2', '']);
    input(0).blur();
    await nextTick();
    expect(zIndexes()).toEqual(['1', '']);
    thumbs[0]!.disabled = true;
    input(1).focus();
    await nextTick();
    expect(zIndexes()).toEqual(['', '2']);
  });

  test('a single thumb has z-index 1 while it has the focus', async () => {
    const { input, thumb } = await mountSlider({});
    input().focus();
    await nextTick();
    expect(thumb().style.zIndex).toBe('1');
    input().blur();
    await nextTick();
    expect(thumb().style.zIndex).toBe('');
  });
});

describe('the names', () => {
  test('Slider.Label is the label of the first input; the root and each input have its id in aria-labelledby', async () => {
    const { group, label, inputs } = await mountSlider({
      root: { defaultValue: [20, 40] },
      thumbs: [{}, {}],
      label: 'after',
    });
    expect(label().htmlFor).toBe(inputs()[0]!.id);
    expect(group).toHaveAttribute('aria-labelledby', label().id);
    for (const input of inputs()) expect(input).toHaveAttribute('aria-labelledby', label().id);
  });

  test('VUE-201: a click on Slider.Label gives the first input the focus and the focus ring; a listener of the developer can prevent it', async () => {
    const labelAttrs = reactive<Attrs>({});
    const { label, input, thumb, focused } = await mountSlider({
      root: { defaultValue: [20, 40] },
      thumbs: [{}, {}],
      label: 'before',
      labelAttrs,
    });
    // A press gives the second input the focus with no focus ring.
    await userEvent.click(thumb(1));
    expect(focused()).toBe(input(1));
    expect(input(1).matches(':focus-visible')).toBe(false);
    await userEvent.click(label());
    expect(focused()).toBe(input(0));
    expect(input(0).matches(':focus-visible')).toBe(true);
    input(0).blur();
    labelAttrs.onClick = (event: MouseEvent) => event.preventDefault();
    await nextTick();
    await userEvent.click(label());
    expect(focused()).toBe(document.body);
  });

  test('VUE-93: an empty id of Slider.Label or Slider.Thumb is no id; an id of the developer wins', async () => {
    const thumbs = reactive([{ id: '' }]);
    const labelAttrs = reactive({ id: ' ' });
    const { label, input, group } = await mountSlider({ thumbs, label: 'before', labelAttrs });
    expect(label().id).not.toBe(' ');
    expect(label().id).not.toBe('');
    expect(input().id).not.toBe('');
    expect(label().htmlFor).toBe(input().id);
    thumbs[0]!.id = 'volume';
    labelAttrs.id = 'volume-label';
    await nextTick();
    expect(label()).toHaveAttribute('for', 'volume');
    expect(group).toHaveAttribute('aria-labelledby', 'volume-label');
  });

  test('a label that unmounts names nothing', async () => {
    const scene = reactive({ shown: true });
    const { root } = mount(SliderLabelToggle, { scene });
    await nextTick();
    const group = root.querySelector('[role=group]')!;
    expect(group).toHaveAttribute('aria-labelledby');
    scene.shown = false;
    await nextTick();
    expect(group).not.toHaveAttribute('aria-labelledby');
    expect(root.querySelector('input[type=range]')).not.toHaveAttribute('aria-labelledby');
  });

  test('an aria-label of the developer on the root or on a thumb stops the aria-labelledby of the part', async () => {
    const { group, input } = await mountSlider({
      root: { 'aria-label': 'Volume', defaultValue: [20, 40] },
      thumbs: [{ 'aria-label': 'Start' }, { 'aria-labelledby': 'elsewhere' }],
      label: 'before',
    });
    expect(group).not.toHaveAttribute('aria-labelledby');
    expect(input(0)).not.toHaveAttribute('aria-labelledby');
    expect(input(1)).toHaveAttribute('aria-labelledby', 'elsewhere');
  });

  test('the legend of a Fieldset.Root names a slider with no label and its thumbs; an aria-label or aria-labelledby of the developer on the root stops only the name of the root, and a blank one stops no name', async () => {
    const root = reactive<Attrs>({});
    const { group, input } = await mountSlider({
      root,
      fieldset: { native: false, disabled: false },
    });
    expect(group).toHaveAttribute('aria-labelledby', 'legend');
    expect(input()).toHaveAttribute('aria-labelledby', 'legend');
    for (const [name, value] of [
      ['aria-label', 'Volume'],
      ['aria-label', ''],
      ['aria-labelledby', ''],
      ['aria-labelledby', null],
    ] as const) {
      root[name] = value;
      await nextTick();
      if (value === 'Volume') expect(group).toHaveAttribute('aria-label', value);
      if (value === '') expect(group).toHaveAttribute('aria-labelledby', 'legend');
      else expect(group).not.toHaveAttribute('aria-labelledby');
      expect(input()).toHaveAttribute('aria-labelledby', 'legend');
      delete root[name];
      await nextTick();
      expect(group).toHaveAttribute('aria-labelledby', 'legend');
    }
  });
});

describe('the text', () => {
  test('Slider.Value shows the formatted values; aria-valuetext comes from the attribute, getAriaValueText, or format', async () => {
    const root = reactive<Attrs>({ defaultValue: [0.2, 0.5], min: 0, max: 1, step: 0.1 });
    const thumbs = reactive<Attrs[]>([
      {
        getAriaValueText: (text: string, value: number, index: number) =>
          `${text}|${value}|${index}`,
      },
      {},
    ]);
    const { output, input } = await mountSlider({ root, thumbs, value: 'before' });
    expect(output().textContent).toBe('0.2 – 0.5');
    expect(output()).toHaveAttribute('for', `${input(0).id} ${input(1).id}`);
    expect(input(0)).toHaveAttribute('aria-valuetext', '0.2|0.2|0');
    expect(input(1)).not.toHaveAttribute('aria-valuetext');
    Object.assign(root, { format: { style: 'percent' }, locale: 'de-DE' });
    thumbs[0]!['aria-valuetext'] = 'low';
    await nextTick();
    expect(output().textContent).toBe('20\u00a0% – 50\u00a0%');
    expect(input(0)).toHaveAttribute('aria-valuetext', 'low');
    expect(input(1)).toHaveAttribute('aria-valuetext', '50\u00a0%');
  });

  test('the default locale is en-US', async () => {
    const { output } = await mountSlider({
      root: { defaultValue: 1234.5, max: 2000, step: 0.5 },
      value: 'after',
    });
    expect(output().textContent).toBe('1,234.5');
  });
});

describe('disabled', () => {
  test('a disabled slider has data-disabled on each part and disabled inputs; a key does nothing', async () => {
    const root = reactive<Attrs>({ defaultValue: 50, disabled: true });
    const { group, inputs, values } = await mountSlider({ root, label: 'before', value: 'after' });
    for (const part of [group, ...group.querySelectorAll('[data-orientation]')]) {
      expect(part).toHaveAttribute('data-disabled');
    }
    expect(inputs().every((input) => input.disabled)).toBe(true);
    root.disabled = false;
    await nextTick();
    expect(group).not.toHaveAttribute('data-disabled');
    expect(values()).toEqual([50]);
  });

  test('a disabled thumb has data-disabled and a disabled input; the others stay enabled', async () => {
    const { thumb, input } = await mountSlider({
      root: { defaultValue: [20, 40] },
      thumbs: [{ disabled: true }, {}],
    });
    expect(thumb(0)).toHaveAttribute('data-disabled');
    expect(input(0).disabled).toBe(true);
    expect(thumb(1)).not.toHaveAttribute('data-disabled');
    expect(input(1).disabled).toBe(false);
  });
});

describe('the order of the thumbs', () => {
  test('a thumb takes its place in the document; index wins', async () => {
    const thumbs = reactive<Attrs[]>([{ key: 'b' }]);
    const { inputs, values } = await mountSlider({ root: { defaultValue: [20, 40] }, thumbs });
    thumbs.unshift({ key: 'a' });
    await settle();
    expect(values()).toEqual([20, 40]);
    thumbs.splice(0, 2, { key: 'c', index: 1 }, { key: 'd', index: 0 });
    await settle();
    expect(values()).toEqual([40, 20]);
    expect(inputs()).toHaveLength(2);
  });
});

// The cases throw in `setup`, so they are the last of the file.
describe('a part outside a root', () => {
  test.each(['Label', 'Value', 'Control', 'Track', 'Indicator', 'Thumb'] as const)(
    'Slider.%s throws an error that says so',
    (part) => {
      const error = mountError(SliderPartAlone, { part });
      expect((error as Error).message).toBe(
        `Vase UI error #62: <Slider.${part}> must be inside <Slider.Root>. Without a root the part has no value to show or to change. Put the part inside <Slider.Root>.`,
      );
      takeReportedMessages();
    },
  );
});

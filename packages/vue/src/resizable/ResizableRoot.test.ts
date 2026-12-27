import { describe, expect, onTestFinished, test, vi } from 'vitest';
import { userEvent } from 'vitest/browser';
import { nextTick, reactive } from 'vue';
import type { ResizableLayout, ResizableRootChangeEventDetails } from '@vase-ui/vue/resizable';
import type { UseToastManagerReturnValue } from '@vase-ui/vue/toast';
import ResizableLayoutFixture from '../../test/fixtures/ResizableLayout.vue';
import ResizableKeptAlive from '../../test/fixtures/ResizableKeptAlive.vue';
import ResizableSwap from '../../test/fixtures/ResizableSwap.vue';
import ToastParts from '../../test/fixtures/ToastParts.vue';
import { takeReportedMessages } from '../../test/reportedMessages';
import { mount, mountError, settle } from '../../test/render';
import {
  byKey,
  doubleClick,
  drag,
  frames,
  grows,
  key,
  panelsAndHandles,
  part,
  press,
  release,
  moveTo,
  widthOf,
  type LayoutPart,
  type LayoutSpec,
} from '../../test/resizable';
import ResizableOutsideRoot from '../../test/fixtures/ResizableOutsideRoot.vue';

async function mountLayout(spec: LayoutSpec, frame?: string) {
  const layout = reactive(spec);
  const { root, exposed } = mount(ResizableLayoutFixture, {
    spec: layout,
    ...(frame && { frame }),
  });
  await settle();
  return { root, spec: layout, exposed, at: (key: string) => byKey(root, key) };
}

const three = () => panelsAndHandles('a', 'b', 'c');

/** Root props that write each event in `log`. With `write`, the parent writes `v-model`. */
function logged(log: unknown[][], model?: { value: ResizableLayout | null | undefined }) {
  return {
    ...(model && { modelValue: model.value }),
    onLayoutChange: (layout: ResizableLayout, details: ResizableRootChangeEventDetails) =>
      log.push(['layoutChange', layout, details.reason, details.event.type]),
    'onUpdate:modelValue': (layout: ResizableLayout) => log.push(['update', layout]),
    onLayoutCommitted: (layout: ResizableLayout, details: { reason: string; event: Event }) =>
      log.push(['layoutCommitted', layout, details.reason, details.event.type]),
    onDraggingChange: (dragging: boolean) => log.push(['draggingChange', dragging]),
  };
}

describe('the root', () => {
  test.each([
    { name: 'horizontal', orientation: 'horizontal', direction: 'row' },
    { name: 'vertical', orientation: 'vertical', direction: 'column' },
  ] as const)(
    'is a div with display: flex and data-orientation, $name',
    async ({ orientation, direction }) => {
      const { at } = await mountLayout({ root: { orientation }, parts: three() });
      const root = at('root');
      expect(root.tagName).toBe('DIV');
      expect(root.style.display).toBe('flex');
      expect(root.style.flexDirection).toBe(direction);
      expect(root).toHaveAttribute('data-orientation', orientation);
      expect(root).not.toHaveAttribute('role');
    },
  );

  test('the style and the class of the developer merge, and the value of the developer wins', async () => {
    const onKeydown = vi.fn();
    const { at } = await mountLayout({
      root: { class: 'Root', style: { display: 'grid', color: 'red' }, onKeydown },
      parts: three(),
    });
    const root = at('root');
    expect(root).toHaveClass('Root');
    expect(root.style.display).toBe('grid');
    expect(root.style.flexDirection).toBe('row');
    expect(root.style.color).toBe('red');
    await key(at('h1'), '{ArrowRight}');
    expect(onKeydown).toHaveBeenCalledTimes(1);
  });

  test('data-disabled and data-dragging; the default slot gets the state and the sizes', async () => {
    const { root, spec, at } = await mountLayout({
      root: { defaultLayout: { a: 20 } },
      parts: three(),
    });
    const slot = () => JSON.parse(root.querySelector('.root-state')!.textContent!);
    expect(slot()).toEqual({
      state: { orientation: 'horizontal', disabled: false, dragging: false },
      sizes: { a: 20, b: 40, c: 40 },
    });
    await press(at('h1'));
    expect(at('root')).toHaveAttribute('data-dragging');
    expect(slot().state.dragging).toBe(true);
    await release();
    expect(at('root')).not.toHaveAttribute('data-dragging');
    spec.root!.disabled = true;
    await nextTick();
    expect(at('root')).toHaveAttribute('data-disabled');
    expect(slot().state.disabled).toBe(true);
  });

  test('a template ref has element', async () => {
    const { exposed, at } = await mountLayout({ parts: three() });
    expect((exposed.panels.a as { element: HTMLElement }).element).toBe(at('a'));
  });
});

describe('prop: defaultLayout', () => {
  test.each([
    { name: 'an entry for each panel', layout: { a: 20, b: 30, c: 50 }, sizes: ['20', '30', '50'] },
    { name: 'a lacking panel', layout: { a: 50 }, sizes: ['50', '25', '25'] },
    {
      name: 'an entry with no panel',
      layout: { a: 30, b: 30, c: 30, gone: 10 },
      sizes: ['33.334', '33.333', '33.333'],
    },
    { name: 'strings in percent', layout: { a: '20', b: '30%' }, sizes: ['20', '30', '50'] },
    { name: 'a length', layout: { a: '100px' }, sizes: ['25', '37.5', '37.5'] },
  ])('gives each panel its size: $name', async ({ layout, sizes }) => {
    const { root } = await mountLayout({ root: { defaultLayout: layout }, parts: three() });
    expect(grows(root, 'a', 'b', 'c')).toEqual(sizes);
  });

  test('an entry that is not a size gives the share that is left, with a warning', async () => {
    const { root } = await mountLayout({
      root: { defaultLayout: { a: '1fr', b: 30 } },
      parts: three(),
    });
    expect(grows(root, 'a', 'b', 'c')).toEqual(['35', '30', '35']);
    expect(takeReportedMessages()).toEqual([
      'console.warn: Vase UI: The layout gives the panel "a" the size "1fr", which is not valid. The root ignores this size, so the panel takes its `defaultSize`, or an equal share of the space that is left. Use a number of 0 or more, or a string of such a number with an optional unit: "%", "px", "em", "rem", "vh" or "vw".',
    ]);
  });

  test('a later change has no effect', async () => {
    const { root, spec } = await mountLayout({
      root: { defaultLayout: { a: 20 } },
      parts: three(),
    });
    spec.root!.defaultLayout = { a: 60 };
    await nextTick();
    expect(grows(root, 'a')).toEqual(['20']);
  });
});

describe('prop: modelValue', () => {
  test('a controlled root shows a drag only after the parent writes the layout', async () => {
    const log: unknown[][] = [];
    const { root, spec, at } = await mountLayout({
      root: { ...logged(log), modelValue: { a: 30, b: 30, c: 40 } },
      parts: three(),
    });
    await drag(at('h1'), 40);
    expect(log).toContainEqual(['update', { a: 40, b: 20, c: 40 }]);
    expect(grows(root, 'a', 'b', 'c')).toEqual(['30', '30', '40']);
    spec.root!.modelValue = { a: 40, b: 20, c: 40 };
    await nextTick();
    expect(grows(root, 'a', 'b', 'c')).toEqual(['40', '20', '40']);
  });

  test('v-model follows each change; {} gives each panel its first size again', async () => {
    const { root, spec, at } = await mountLayout({ root: { modelValue: {} }, parts: three() });
    spec.root!['onUpdate:modelValue'] = (layout: ResizableLayout) => {
      spec.root!.modelValue = layout;
    };
    await drag(at('h1'), 40);
    expect(spec.root!.modelValue).toEqual({ a: 43.334, b: 23.333, c: 33.333 });
    expect(grows(root, 'a', 'b', 'c')).toEqual(['43.334', '23.333', '33.333']);
    spec.root!.modelValue = {};
    await nextTick();
    expect(grows(root, 'a', 'b', 'c')).toEqual(['33.334', '33.333', '33.333']);
  });

  test('null is a layout with no entries, and the root stays controlled; undefined makes it uncontrolled', async () => {
    const { root, spec, at } = await mountLayout({
      root: { modelValue: { a: 20, b: 30, c: 50 }, defaultLayout: { a: 50, b: 25, c: 25 } },
      parts: three(),
    });
    spec.root!.modelValue = null;
    await nextTick();
    expect(grows(root, 'a', 'b', 'c')).toEqual(['33.334', '33.333', '33.333']);
    await drag(at('h1'), 40);
    expect(grows(root, 'a', 'b', 'c')).toEqual(['33.334', '33.333', '33.333']);
    spec.root!.modelValue = undefined;
    await nextTick();
    await drag(at('h1'), 40);
    expect(grows(root, 'a', 'b', 'c')).toEqual(['43.334', '23.333', '33.333']);
  });

  test('a new object with the same entries changes nothing', async () => {
    const log: unknown[][] = [];
    const { spec, root } = await mountLayout({
      root: { ...logged(log), modelValue: { a: 20, b: 30, c: 50 } },
      parts: three(),
    });
    spec.root!.modelValue = { a: 20, b: 30, c: 50 };
    await nextTick();
    expect(grows(root, 'a', 'b', 'c')).toEqual(['20', '30', '50']);
    expect(log).toEqual([]);
  });
});

describe('change events', () => {
  test('a drag gives layoutChange, then update:modelValue, for each move, and one layoutCommitted at the release', async () => {
    const log: unknown[][] = [];
    const { at } = await mountLayout({ root: logged(log), parts: three() });
    const start = await press(at('h1'));
    await moveTo({ x: start.x + 20, y: start.y });
    await moveTo({ x: start.x + 40, y: start.y });
    await release();
    expect(log).toEqual([
      ['draggingChange', true],
      ['layoutChange', { a: 38.334, b: 28.333, c: 33.333 }, 'drag', 'pointermove'],
      ['update', { a: 38.334, b: 28.333, c: 33.333 }],
      ['layoutChange', { a: 43.334, b: 23.333, c: 33.333 }, 'drag', 'pointermove'],
      ['update', { a: 43.334, b: 23.333, c: 33.333 }],
      ['draggingChange', false],
      ['layoutCommitted', { a: 43.334, b: 23.333, c: 33.333 }, 'drag', 'pointerup'],
    ]);
  });

  test('a key gives layoutChange, update:modelValue and layoutCommitted with the reason keyboard', async () => {
    const log: unknown[][] = [];
    const { at } = await mountLayout({
      root: { ...logged(log), defaultLayout: { a: 30, b: 30 } },
      parts: three(),
    });
    await key(at('h1'), '{ArrowRight}');
    expect(log).toEqual([
      ['layoutChange', { a: 31, b: 29, c: 40 }, 'keyboard', 'keydown'],
      ['update', { a: 31, b: 29, c: 40 }],
      ['layoutCommitted', { a: 31, b: 29, c: 40 }, 'keyboard', 'keydown'],
    ]);
  });

  test('the layout of each event is a new object', async () => {
    const layouts: ResizableLayout[] = [];
    const { at } = await mountLayout({
      root: {
        onLayoutChange: (layout: ResizableLayout) => layouts.push(layout),
        'onUpdate:modelValue': (layout: ResizableLayout) => layouts.push(layout),
      },
      parts: three(),
    });
    await key(at('h1'), '{ArrowRight}');
    await key(at('h1'), '{ArrowRight}');
    expect(layouts[0]).toBe(layouts[1]);
    expect(layouts[2]).not.toBe(layouts[0]);
  });

  test.each([
    { name: 'a drag', act: (at: (key: string) => HTMLElement) => drag(at('h1'), 40) },
    { name: 'a key', act: (at: (key: string) => HTMLElement) => key(at('h1'), '{ArrowRight}') },
    { name: 'a double click', act: (at: (key: string) => HTMLElement) => doubleClick(at('h1')) },
  ])('details.cancel() keeps the layout, with no update and no commit: $name', async ({ act }) => {
    const log: unknown[][] = [];
    const { root, at } = await mountLayout({
      root: {
        ...logged(log),
        defaultLayout: { a: 50, b: 25, c: 25 },
        modelValue: { a: 20, b: 40, c: 40 },
        onLayoutChange: (_: unknown, details: ResizableRootChangeEventDetails) => {
          log.push(['layoutChange']);
          details.cancel();
        },
      },
      parts: three(),
    });
    await act(at);
    expect(new Set(log.map(([name]) => name))).toEqual(
      new Set([
        'layoutChange',
        ...(log.some(([name]) => name === 'draggingChange') ? ['draggingChange'] : []),
      ]),
    );
    expect(grows(root, 'a', 'b', 'c')).toEqual(['20', '40', '40']);
  });

  test('nothing at the mount, and nothing for a key that gives the layout that the root has', async () => {
    const log: unknown[][] = [];
    const { at } = await mountLayout({
      root: { ...logged(log), defaultLayout: { a: 100, b: 0, c: 0 } },
      parts: three(),
    });
    expect(log).toEqual([]);
    await key(at('h1'), '{End}');
    expect(log).toEqual([]);
  });
});

describe('one drag in a root', () => {
  test('a press on another handle while a drag runs starts nothing; after the release it starts its own', async () => {
    const log: unknown[][] = [];
    const { root, at } = await mountLayout({ root: logged(log), parts: three() });
    await press(at('h1'));
    // A second pointer of the browser: the focus moves, but no drag starts.
    at('h2').dispatchEvent(
      new PointerEvent('pointerdown', { pointerId: 9, button: 0, buttons: 1, bubbles: true }),
    );
    expect(at('h2')).not.toHaveAttribute('data-dragging');
    await release();
    await drag(at('h2'), -40);
    expect(grows(root, 'a', 'b', 'c')).toEqual(['33.334', '23.333', '43.333']);
    expect(log.filter(([name]) => name === 'draggingChange')).toHaveLength(4);
  });

  test('each root has its own drag', async () => {
    const { at, root } = await mountLayout({
      parts: [
        { kind: 'panel', key: 'a' },
        { kind: 'handle', key: 'h1' },
        {
          kind: 'panel',
          key: 'b',
          inner: { root: { orientation: 'vertical' }, parts: panelsAndHandles('x', 'y') },
        },
      ],
    });
    const inner = root.querySelector<HTMLElement>('[data-key="inner-root"] [role="separator"]')!;
    // A made pointer has no capture.
    inner.setPointerCapture = () => {};
    await press(at('h1'));
    inner.dispatchEvent(
      new PointerEvent('pointerdown', { pointerId: 9, button: 0, buttons: 1, bubbles: true }),
    );
    await nextTick();
    expect(at('h1')).toHaveAttribute('data-dragging');
    expect(inner).toHaveAttribute('data-dragging');
    inner.dispatchEvent(new PointerEvent('pointerup', { pointerId: 9, bubbles: true }));
    await release();
  });
});

describe('prop: pushPanels', () => {
  // The middle panel has a least size of 20, so a move of the first handle goes on into the last
  // panel only when the root pushes the panels.
  const pushing = (pushPanels: boolean) => ({
    root: { pushPanels, defaultLayout: { a: 30, b: 30, c: 40 } },
    parts: three().map((each) => (each.key === 'b' ? { ...each, attrs: { minSize: 20 } } : each)),
  });

  test.each([
    {
      name: 'pushes the next panels',
      pushPanels: true,
      dragged: ['60', '20', '20'],
      keyed: ['50', '20', '30'],
      max: '80',
    },
    {
      name: 'stops at the next panel',
      pushPanels: false,
      dragged: ['40', '20', '40'],
      keyed: ['40', '20', '40'],
      max: '40',
    },
  ])('a drag and a key: $name', async ({ pushPanels, dragged, keyed, max }) => {
    const dragRoot = await mountLayout(pushing(pushPanels));
    expect(dragRoot.at('h1')).toHaveAttribute('aria-valuemax', max);
    await drag(dragRoot.at('h1'), 120);
    expect(grows(dragRoot.root, 'a', 'b', 'c')).toEqual(dragged);
    const keyRoot = await mountLayout(pushing(pushPanels));
    await key(keyRoot.at('h1'), '{Shift>}{ArrowRight}{ArrowRight}{/Shift}');
    expect(grows(keyRoot.root, 'a', 'b', 'c')).toEqual(keyed);
  });
});

describe('prop: dragStep', () => {
  // The frame is 400 px wide, so 1% is 4 px.
  test.each([
    { name: 'a number of percent', dragStep: 5, distance: 29, sizes: ['55', '25', '20'] },
    { name: 'a percent string', dragStep: '5%', distance: 29, sizes: ['55', '25', '20'] },
    { name: 'pixels, up', dragStep: '40px', distance: 29, sizes: ['60', '20', '20'] },
    { name: 'pixels, down', dragStep: '40px', distance: -29, sizes: ['40', '40', '20'] },
    {
      name: 'pixels, below half a step',
      dragStep: '40px',
      distance: 16,
      sizes: ['50', '30', '20'],
    },
  ])('a drag moves in steps of $name; a key does not', async ({ dragStep, distance, sizes }) => {
    const { root, at } = await mountLayout({
      root: { dragStep, defaultLayout: { a: 50, b: 30, c: 20 } },
      parts: three(),
    });
    await drag(at('h1'), distance);
    expect(grows(root, 'a', 'b', 'c')).toEqual(sizes);
    await key(at('h2'), '{ArrowRight}');
    expect(grows(root, 'c')).not.toEqual(['20']);
    expect(Number(grows(root, 'c')[0])).toBeCloseTo(19, 3);
  });
});

describe('the panel space', () => {
  test('a handle that changes size changes the panel space, so a length has another percent', async () => {
    const { spec, at } = await mountLayout({
      parts: [
        { kind: 'panel', key: 'a', attrs: { minSize: '120px', defaultSize: 10 } },
        { kind: 'handle', key: 'h1', attrs: { style: 'flex: none; width: 0px' } },
        { kind: 'panel', key: 'b' },
      ],
    });
    expect(widthOf(at('a'))).toBeCloseTo(120, 0);
    spec.parts[1]!.attrs = { style: 'flex: none; width: 40px' };
    await nextTick();
    await frames(3);
    // The panels share 360 px, and 120 px is a third of them.
    expect(widthOf(at('b'))).toBeCloseTo(240, 0);
    expect(widthOf(at('a'))).toBeCloseTo(120, 0);
  });

  test('narrowing a root whose fixed pixel panel wraps a sibling panel taller gives no resize loop error when an ancestor is observed', async () => {
    const { root, spec, at } = await mountLayout({
      frame: 'width: 400px',
      parts: [
        { kind: 'panel', key: 'a', attrs: { defaultSize: '150px', minSize: '150px' } },
        { kind: 'handle', key: 'h1', attrs: { style: 'flex: none; width: 0px' } },
        {
          kind: 'panel',
          key: 'b',
          controls: Array.from({ length: 12 }, (_, index) => `btn-${index}`),
        },
      ],
    });
    const host = root.firstElementChild as HTMLElement;
    const beforeHeight = host.offsetHeight;
    const observer = new ResizeObserver(() => {});
    observer.observe(host);
    onTestFinished(() => observer.disconnect());
    await frames(3);
    const errors: string[] = [];
    const onError = (event: ErrorEvent) => errors.push(event.message);
    window.addEventListener('error', onError);
    onTestFinished(() => window.removeEventListener('error', onError));

    spec.frame = 'width: 200px';
    await nextTick();
    await frames(3);
    expect(errors).toEqual([]);
    expect(widthOf(at('a'))).toBeCloseTo(150, 0);
    expect(host.offsetHeight).toBeGreaterThan(beforeHeight);
  });

  test('a hidden root shows its sizes and takes the pixels of a fixed panel when it shows, and keeps them when it hides again', async () => {
    const { spec, at } = await mountLayout({
      frame: 'display: none; width: 400px; height: 100px',
      parts: [
        { kind: 'panel', key: 'nav', attrs: { defaultSize: '100px', rootResizeBehavior: 'fixed' } },
        { kind: 'handle', key: 'h1' },
        { kind: 'panel', key: 'main' },
      ],
    });
    // A root with no room has the length that the panel asked for, and has no value.
    expect(at('nav').style.flex).toBe('0 1 100px');
    expect(at('h1')).not.toHaveAttribute('aria-valuenow');
    spec.frame = 'width: 400px; height: 100px';
    await nextTick();
    await frames(3);
    expect(at('h1')).toHaveAttribute('aria-valuenow', '25');
    expect(widthOf(at('nav'))).toBeCloseTo(100, 0);
    spec.frame = 'display: none; width: 300px; height: 100px';
    await nextTick();
    await frames(2);
    spec.frame = 'width: 300px; height: 100px';
    await nextTick();
    await frames(3);
    expect(widthOf(at('nav'))).toBeCloseTo(100, 0);
    expect(widthOf(at('main'))).toBeCloseTo(200, 0);
  });

  test.each([
    { name: 'a length that waits', first: '100px' },
    { name: 'sizes in percent', first: 25 },
  ])(
    'while the root has no room, no drag starts, and a key and a method do nothing: $name',
    async ({ first }) => {
      const log: unknown[][] = [];
      const { at, exposed } = await mountLayout({
        frame: 'display: none; width: 400px; height: 100px',
        root: logged(log),
        parts: [
          {
            kind: 'panel',
            key: 'nav',
            attrs: { defaultSize: first, collapsible: true, minSize: 10 },
          },
          { kind: 'handle', key: 'h1' },
          { kind: 'panel', key: 'main' },
        ],
      });
      const flex = at('nav').style.flex;
      at('h1').dispatchEvent(
        new PointerEvent('pointerdown', { button: 0, buttons: 1, bubbles: true }),
      );
      at('h1').dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
      const nav = exposed.panels.nav as { collapse(): void; resize(size: number): void };
      nav.collapse();
      nav.resize(40);
      await nextTick();
      expect(log).toEqual([]);
      expect(at('nav').style.flex).toBe(flex);
    },
  );

  test('the root reads the direction of its element, also from an element around it', async () => {
    const { at } = await mountLayout({
      frame: 'width: 400px; height: 100px; direction: rtl',
      parts: panelsAndHandles('a', 'b'),
    });
    await key(at('h1'), '{ArrowRight}');
    expect(at('h1')).toHaveAttribute('aria-valuenow', '49');
  });
});

describe('prop: disabled', () => {
  test('each handle ignores the user; the app still changes the layout', async () => {
    const log: unknown[][] = [];
    const { root, spec, at } = await mountLayout({
      root: { ...logged(log), disabled: true, modelValue: { a: 30, b: 30, c: 40 } },
      parts: three(),
    });
    await drag(at('h1'), 40);
    await key(at('h2'), '{ArrowRight}');
    await doubleClick(at('h1'));
    expect(log).toEqual([]);
    spec.root!.modelValue = { a: 10, b: 10, c: 80 };
    await nextTick();
    expect(grows(root, 'a', 'b', 'c')).toEqual(['10', '10', '80']);
  });
});

describe('elements that are not panels', () => {
  test('keep their size, and are not in the panel space', async () => {
    const log: unknown[][] = [];
    const { at } = await mountLayout({
      root: logged(log),
      parts: [
        { kind: 'panel', key: 'a' },
        { kind: 'handle', key: 'h1' },
        { kind: 'element', key: 'extra', attrs: { style: 'width: 50px; flex: none' } },
        { kind: 'panel', key: 'b' },
      ],
    });
    expect(widthOf(at('extra'))).toBe(50);
    expect(widthOf(at('a'))).toBeCloseTo(175, 0);
    // The panel space is 350 px, so 35 px are 10%.
    await drag(at('h1'), 35);
    expect(log).toContainEqual(['update', { a: 60, b: 40 }]);
    expect(widthOf(at('extra'))).toBe(50);
  });

  test('an element that grows takes its room from the panels, and a fixed panel keeps its pixels', async () => {
    const { spec, at } = await mountLayout({
      parts: [
        { kind: 'panel', key: 'a', attrs: { defaultSize: '100px', rootResizeBehavior: 'fixed' } },
        { kind: 'handle', key: 'h1' },
        { kind: 'panel', key: 'b' },
        { kind: 'element', key: 'extra', attrs: { style: 'width: 0px; flex: none' } },
      ],
    });
    expect(widthOf(at('a'))).toBeCloseTo(100, 0);
    // The first delivery of the observer has the root too.
    await frames(2);
    part(spec, 'extra').attrs = { style: 'width: 100px; flex: none' };
    await nextTick();
    await frames(3);
    expect(widthOf(at('a'))).toBeCloseTo(100, 0);
    expect(widthOf(at('b'))).toBeCloseTo(200, 0);
  });
});

describe('panels that mount and unmount', () => {
  test('a panel that mounts with no entry gives update:modelValue alone, one time, at its place', async () => {
    const log: unknown[][] = [];
    const { root, spec, at } = await mountLayout({
      root: logged(log),
      parts: [
        { kind: 'panel', key: 'a' },
        { kind: 'handle', key: 'h1' },
        { kind: 'panel', key: 'middle', show: false },
        { kind: 'panel', key: 'b' },
      ],
    });
    expect(grows(root, 'a', 'b')).toEqual(['50', '50']);
    part(spec, 'middle').show = true;
    await settle();
    expect(at('a').getBoundingClientRect().left).toBeLessThan(
      at('middle').getBoundingClientRect().left,
    );
    expect(at('middle').getBoundingClientRect().left).toBeLessThan(
      at('b').getBoundingClientRect().left,
    );
    expect(grows(root, 'a', 'middle', 'b')).toEqual(['33.334', '33.333', '33.333']);
    expect(log).toEqual([['update', { a: 33.334, middle: 33.333, b: 33.333 }]]);
    expect(at('h1')).toHaveAttribute('aria-controls', 'a');
  });

  test.each(['constructor', '__proto__'])(
    'a panel id that an object also has is a key: %s',
    async (id) => {
      const log: unknown[][] = [];
      const { root, spec } = await mountLayout({
        root: { ...logged(log), defaultLayout: { a: 50, b: 50 } },
        parts: [
          { kind: 'panel', key: 'a' },
          { kind: 'panel', key: 'b' },
          { kind: 'panel', key: id, show: false },
        ],
      });
      part(spec, id).show = true;
      await settle();
      const layout = log[0]![1] as ResizableLayout;
      expect(Object.keys(layout)).toEqual(['a', 'b', id]);
      expect(Object.hasOwn(layout, id)).toBe(true);
      expect(JSON.parse(JSON.stringify(layout))).toEqual(
        JSON.parse(`{"a":33.334,"b":33.333,"${id}":33.333}`),
      );
      const sizes = JSON.parse(root.querySelector('.root-state')!.textContent!).sizes;
      expect(Object.keys(sizes)).toEqual(['a', 'b', id]);
    },
  );

  test('a panel that unmounts keeps its entry: the others share its room, and it gets its size back', async () => {
    const log: unknown[][] = [];
    const { root, spec, at } = await mountLayout({
      root: { ...logged(log), defaultLayout: { a: 60, b: 20, c: 20 } },
      parts: [
        { kind: 'panel', key: 'a' },
        { kind: 'handle', key: 'h1' },
        { kind: 'panel', key: 'b' },
        { kind: 'panel', key: 'c' },
      ],
    });
    part(spec, 'c').show = false;
    await settle();
    expect(grows(root, 'a', 'b')).toEqual(['75', '25']);
    // `sizes` has the panels that are mounted.
    expect(JSON.parse(root.querySelector('.root-state')!.textContent!).sizes).toEqual({
      a: 75,
      b: 25,
    });
    await drag(at('h1'), 40);
    expect(log).toContainEqual(['update', { c: 20, a: 68, b: 12 }]);
    part(spec, 'c').show = true;
    await settle();
    expect(grows(root, 'a', 'b', 'c')).toEqual(['68', '12', '20']);
    expect(log.filter(([name]) => name === 'update')).toHaveLength(1);
  });

  test('a handle that mounts or unmounts changes no size', async () => {
    const log: unknown[][] = [];
    const { root, spec } = await mountLayout({
      root: { ...logged(log), defaultLayout: { a: 60, b: 40 } },
      parts: [
        { kind: 'panel', key: 'a' },
        { kind: 'handle', key: 'h1', show: false },
        { kind: 'panel', key: 'b' },
      ],
    });
    part(spec, 'h1').show = true;
    await settle();
    part(spec, 'h1').show = false;
    await settle();
    expect(grows(root, 'a', 'b')).toEqual(['60', '40']);
    expect(log).toEqual([]);
  });

  test('a panel whose id changes is a panel that mounts', async () => {
    const log: unknown[][] = [];
    const { root, spec, at } = await mountLayout({
      root: { ...logged(log), defaultLayout: { a: 70, b: 30 } },
      parts: [
        { kind: 'panel', key: 'first', attrs: { id: 'a' } },
        { kind: 'panel', key: 'b' },
      ],
    });
    expect(grows(root, 'first')).toEqual(['70']);
    part(spec, 'first').attrs = { id: 'renamed' };
    await settle();
    expect(at('first')).toHaveAttribute('id', 'renamed');
    // The old entry stays for a panel that comes back, and the mounted panels share the rest.
    expect(log).toEqual([['update', { a: 70, renamed: 21, b: 9 }]]);
  });

  test('a handle names its new neighbors after a panel mounts and unmounts', async () => {
    const { spec, at } = await mountLayout({ parts: three() });
    expect(at('h2')).toHaveAttribute('aria-valuenow', '33');
    part(spec, 'h2').show = false;
    part(spec, 'c').show = false;
    await settle();
    expect(at('h1')).toHaveAttribute('aria-valuenow', '50');
    part(spec, 'h2').show = true;
    part(spec, 'c').show = true;
    await settle();
    expect(at('h1')).toHaveAttribute('aria-valuenow', '33');
    expect(at('h2')).toHaveAttribute('aria-valuenow', '33');
  });

  test('a keyed list that moves its panels keeps each size, and each handle names its new neighbors', async () => {
    const { root, spec, at } = await mountLayout({
      root: { defaultLayout: { a: 20, b: 30, c: 50 } },
      parts: three(),
    });
    const [a, h1, b, h2, c] = spec.parts;
    spec.parts = [c!, h1!, a!, h2!, b!];
    await settle();
    expect(grows(root, 'a', 'b', 'c')).toEqual(['20', '30', '50']);
    expect(at('h1')).toHaveAttribute('aria-controls', 'c');
    expect(at('h1')).toHaveAttribute('aria-valuenow', '50');
    expect(at('h2')).toHaveAttribute('aria-controls', 'a');
  });

  test('a v-if/v-else swap of two panels with one id keeps the size, with no warning', async () => {
    const swap = reactive({ second: false });
    const { root } = mount(ResizableSwap, { swap });
    await settle();
    const size = () => root.querySelector<HTMLElement>('#main')!.style.flexGrow;
    expect(size()).toBe('70');
    swap.second = true;
    await settle();
    expect(root.querySelector('#main')).toHaveAttribute('data-variant', 'second');
    expect(size()).toBe('70');
  });

  test('KeepAlive: a held panel gives its room to the others, and gets it back with no event', async () => {
    const log: unknown[][] = [];
    const scene = reactive({ show: true, root: logged(log) });
    const { root } = mount(ResizableKeptAlive, { scene });
    await settle();
    const grow = (id: string) => root.querySelector<HTMLElement>(`#${id}`)!.style.flexGrow;
    expect([grow('a'), grow('b'), grow('c')]).toEqual(['20', '30', '50']);
    scene.show = false;
    await settle();
    expect([grow('a'), grow('b')]).toEqual(['40', '60']);
    expect(root.querySelector('[data-key="h2"]')).toBeNull();
    expect(root.querySelector('[data-key="h1"]')).toHaveAttribute('aria-valuemax', '100');
    scene.show = true;
    await settle();
    expect([grow('a'), grow('b'), grow('c')]).toEqual(['20', '30', '50']);
    expect(log).toEqual([]);
  });

  test('KeepAlive: a held panel keeps its collapsed state, with no collapsedChange', async () => {
    const events: boolean[] = [];
    const scene = reactive({
      show: true,
      root: { defaultLayout: { a: 20, b: 80, c: 0 } },
      panel: {
        collapsible: true,
        minSize: 10,
        onCollapsedChange: (collapsed: boolean) => events.push(collapsed),
      },
    });
    const { root } = mount(ResizableKeptAlive, { scene });
    await settle();
    const panel = () => root.querySelector<HTMLElement>('#c')!;
    expect(panel()).toHaveAttribute('data-collapsed');
    const held = panel();
    scene.show = false;
    await settle();
    expect(held).toHaveAttribute('data-collapsed');
    scene.show = true;
    await settle();
    expect(panel()).toHaveAttribute('data-collapsed');
    expect(events).toEqual([]);
  });
});

describe('nested roots', () => {
  test('keep their layouts apart', async () => {
    const outer: unknown[][] = [];
    const inner: unknown[][] = [];
    const { at, root } = await mountLayout(
      {
        root: logged(outer),
        parts: [
          { kind: 'panel', key: 'a', attrs: { defaultSize: 60 } },
          { kind: 'handle', key: 'h1' },
          {
            kind: 'panel',
            key: 'b',
            inner: {
              root: { orientation: 'vertical', ...logged(inner) },
              parts: panelsAndHandles('x', 'y'),
            },
          },
        ],
      },
      'width: 400px; height: 400px',
    );
    const innerHandle = root.querySelector<HTMLElement>(
      '[data-key="inner-root"] [role="separator"]',
    )!;
    expect(innerHandle).toHaveAttribute('aria-controls', 'x');
    expect(at('h1')).toHaveAttribute('aria-controls', 'a');
    await drag(innerHandle, 0, 40);
    expect(inner).toContainEqual(['update', { x: 60, y: 40 }]);
    expect(outer).toEqual([]);
    await drag(at('h1'), 40);
    expect(outer).toContainEqual(['update', { a: 70, b: 30 }]);
  });
});

describe('F6', () => {
  // The last listener of the key reads it. At its end, a root adds a listener to the window, so a
  // listener of the document adds the last one after it. The last one then stops the action of the
  // browser: Firefox moves the focus out of the page for an F6 that no listener prevented.
  function recordPrevented() {
    const prevented: boolean[] = [];
    const read = (event: KeyboardEvent) => {
      prevented.push(event.defaultPrevented);
      event.preventDefault();
    };
    const listener = (event: KeyboardEvent) => {
      if (event.key === 'F6') window.addEventListener('keydown', read, { once: true });
    };
    document.addEventListener('keydown', listener);
    onTestFinished(() => document.removeEventListener('keydown', listener));
    return prevented;
  }

  function panes(
    controls: Record<string, string[]> = { a: ['A'], b: ['B'], c: ['C'] },
    keys = ['a', 'b', 'c'],
  ) {
    return panelsAndHandles(...keys).map((each) => ({
      ...each,
      controls: controls[each.key] ?? [],
    }));
  }

  /** A pane that holds a root with the parts. */
  function paneWithRoot(key: string, parts: LayoutPart[]): LayoutPart {
    return { kind: 'panel', key, inner: { root: { orientation: 'vertical' }, parts } };
  }

  const xAndY = () => panes({ x: ['X'], y: ['Y'] }, ['x', 'y']);

  const focused = () => document.activeElement?.id;

  const f6Event = () =>
    new KeyboardEvent('keydown', { key: 'F6', bubbles: true, cancelable: true });

  test.each([
    { name: 'F6 from a control', from: 'B', keys: '{F6}', to: 'C' },
    { name: 'Shift+F6 from a control', from: 'B', keys: '{Shift>}{F6}{/Shift}', to: 'A' },
    { name: 'F6 from a handle', from: 'h1', keys: '{F6}', to: 'B' },
    { name: 'Shift+F6 from a handle', from: 'h1', keys: '{Shift>}{F6}{/Shift}', to: 'A' },
    { name: 'F6 from the last pane', from: 'C', keys: '{F6}', to: 'A' },
    { name: 'Shift+F6 from the first pane', from: 'A', keys: '{Shift>}{F6}{/Shift}', to: 'C' },
    {
      name: 'F6 from a handle after the only pane with a control',
      from: 'h1',
      keys: '{F6}',
      to: 'A',
      parts: panes({ a: ['A'] }),
    },
    {
      name: 'F6 from the last pane of a root in the only pane',
      from: 'Y',
      keys: '{F6}',
      to: 'X',
      parts: [paneWithRoot('a', xAndY())],
    },
    {
      name: 'Shift+F6 from the first pane of a root in the only pane',
      from: 'X',
      keys: '{Shift>}{F6}{/Shift}',
      to: 'Y',
      parts: [paneWithRoot('a', xAndY())],
    },
    {
      name: 'F6 from the last pane of the innermost of three roots',
      from: 'Y',
      keys: '{F6}',
      to: 'X',
      parts: [paneWithRoot('a', [paneWithRoot('b', xAndY())])],
    },
    {
      name: 'Shift+F6 from the first pane of the innermost of three roots',
      from: 'X',
      keys: '{Shift>}{F6}{/Shift}',
      to: 'Y',
      parts: [paneWithRoot('a', [paneWithRoot('b', xAndY())])],
    },
    {
      name: 'F6 from the innermost of three roots, with another pane in the outermost root',
      from: 'Y',
      keys: '{F6}',
      to: 'C',
      parts: [
        paneWithRoot('a', [paneWithRoot('b', xAndY())]),
        ...panes({ c: ['C'] }, ['a', 'c']).slice(1),
      ],
    },
    {
      name: 'F6 from the last pane of a root in the last pane',
      from: 'Y',
      keys: '{F6}',
      to: 'A',
      parts: [...panes({ a: ['A'] }).slice(0, 2), paneWithRoot('b', xAndY())],
    },
    {
      name: 'F6 from the last pane of a root in an element that is not a pane',
      from: 'Y',
      keys: '{F6}',
      to: 'X',
      parts: [...panes(), { ...paneWithRoot('side', xAndY()), kind: 'element' as const }],
    },
  ])('moves the focus to the next pane, and loops: $name', async ({ from, keys, to, parts }) => {
    const prevented = recordPrevented();
    const { root } = await mountLayout({ parts: parts ?? panes() });
    (root.querySelector<HTMLElement>(`#${from}`) ?? byKey(root, from)).focus();
    await userEvent.keyboard(keys);
    expect(focused()).toBe(to);
    expect(prevented).toEqual([true]);
  });

  describe.each([
    { name: 'one pane', parts: panes({ a: ['A', 'B'] }, ['a']) },
    { name: 'a second pane with no control', parts: panes({ a: ['A', 'B'] }, ['a', 'c']) },
    {
      name: 'a second pane that is collapsed',
      root: { defaultLayout: { a: 100, c: 0 } },
      parts: panes({ a: ['A', 'B'], c: ['C'] }, ['a', 'c']).map((each) =>
        each.key === 'c' ? { ...each, attrs: { collapsible: true, minSize: 10 } } : each,
      ),
    },
    {
      name: 'one pane that holds a root with one pane',
      parts: [paneWithRoot('a', panes({ x: ['A', 'B'] }, ['x']))],
    },
    {
      name: 'one pane in each of three roots',
      parts: [paneWithRoot('a', [paneWithRoot('b', panes({ x: ['A', 'B'] }, ['x']))])],
    },
  ])('a root with $name', ({ root: rootProps, parts }) => {
    test.each(['{F6}', '{Shift>}{F6}{/Shift}'])('leaves %s to the page', async (keys) => {
      const prevented = recordPrevented();
      const { root } = await mountLayout({ root: rootProps, parts });
      root.querySelector<HTMLElement>('#B')!.focus();
      await userEvent.keyboard(keys);
      expect(focused()).toBe('B');
      expect(prevented).toEqual([false]);
    });
  });

  describe('with an open toast', () => {
    const f6 = '{F6}';
    const shiftF6 = '{Shift>}{F6}{/Shift}';
    const aAndB = () => panes({ a: ['A'], b: ['B'] }, ['a', 'b']);
    const onlyInner = () => [paneWithRoot('a', xAndY())];
    const innerLast = () => [...aAndB().slice(0, 2), paneWithRoot('b', xAndY())];

    /** The viewport is in the pane with the key `viewportIn`, or in the body. */
    async function mountWithToast(parts: LayoutPart[], viewportIn?: string) {
      const { root, spec } = await mountLayout({ parts });
      const list = reactive({ withoutViewport: false });
      const { exposed } = mount(ToastParts, {
        list,
        ...(viewportIn && { portal: { to: byKey(root, viewportIn) } }),
      });
      await settle();
      const manager = exposed.manager as UseToastManagerReturnValue;
      manager.add({ title: 'Saved', timeout: 0 });
      await settle();
      const viewport = document.querySelector('[data-testid="viewport"]')!;
      /** Presses the keys one after the other, and gives the place of the focus after each. */
      async function visit(from: string, ...keys: string[]) {
        root.querySelector<HTMLElement>(`#${from}`)!.focus();
        const places: (string | undefined)[] = [];
        for (const each of keys) {
          await userEvent.keyboard(each);
          places.push(document.activeElement === viewport ? 'toasts' : focused());
        }
        return places;
      }
      return { spec, list, manager, visit };
    }

    test.each([
      { name: 'F6', keys: [f6, f6, f6], places: ['B', 'toasts', 'A'] },
      { name: 'Shift+F6', keys: [shiftF6, shiftF6, shiftF6], places: ['toasts', 'B', 'A'] },
      {
        name: 'F6 from the last pane of a root in the only pane',
        parts: onlyInner(),
        from: 'Y',
        keys: [f6, f6],
        places: ['toasts', 'X'],
      },
      {
        name: 'Shift+F6 from the first pane of a root in the only pane',
        parts: onlyInner(),
        from: 'X',
        keys: [shiftF6, shiftF6],
        places: ['toasts', 'Y'],
      },
      {
        name: 'F6 from the last pane of a root in the last pane',
        parts: innerLast(),
        from: 'Y',
        keys: [f6, f6],
        places: ['toasts', 'A'],
      },
    ])(
      'goes from the end of the root to the toasts, then to the other end: $name',
      async ({ parts = aAndB(), from = 'A', keys, places }) => {
        const { visit } = await mountWithToast(parts);
        expect(await visit(from, ...keys)).toEqual(places);
      },
    );

    test.each([
      { name: 'Shift+F6 after F6', from: 'B', keys: [f6, shiftF6] },
      { name: 'F6 after Shift+F6', from: 'A', keys: [shiftF6, f6] },
      { name: 'Escape', from: 'B', keys: [f6, '{Escape}'] },
      { name: 'Shift+Tab', from: 'B', keys: [f6, '{Shift>}{Tab}{/Shift}'] },
    ])('goes from the toasts back to the pane: $name', async ({ from, keys }) => {
      const { visit } = await mountWithToast(aAndB());
      expect(await visit(from, ...keys)).toEqual(['toasts', from]);
    });

    test.each(['a close of the last toast', 'an unmount of the viewport'])(
      'goes from the toasts back to the pane at %s',
      async (end) => {
        const { visit, manager, list } = await mountWithToast(aAndB());
        expect(await visit('B', f6)).toEqual(['toasts']);
        if (end === 'an unmount of the viewport') list.withoutViewport = true;
        else manager.close();
        await settle();
        expect(focused()).toBe('B');
      },
    );

    test('goes from the only pane to the toasts, and back', async () => {
      const { visit } = await mountWithToast(panes({ a: ['A', 'B'] }, ['a']));
      expect(await visit('B', f6, f6)).toEqual(['toasts', 'B']);
    });

    test('goes on to the first pane that has a control then, and with no such pane back', async () => {
      const { spec, visit } = await mountWithToast(panes());
      expect(await visit('C', f6)).toEqual(['toasts']);
      part(spec, 'a').show = false;
      await settle();
      await userEvent.keyboard(f6);
      expect(focused()).toBe('B');
      expect(await visit('C', f6)).toEqual(['toasts']);
      part(spec, 'b').show = false;
      await settle();
      await userEvent.keyboard(f6);
      expect(focused()).toBe('C');
    });

    test('goes back when the first control at the other end is in the viewport', async () => {
      const { visit } = await mountWithToast(panes({ b: ['B'] }, ['a', 'b']), 'a');
      expect(await visit('B', f6, f6)).toEqual(['toasts', 'B']);
    });
  });

  test('at its end, leaves the key to a listener of the window', async () => {
    const { root } = await mountLayout({ parts: panes() });
    const prevent = (event: KeyboardEvent) => event.preventDefault();
    window.addEventListener('keydown', prevent);
    onTestFinished(() => window.removeEventListener('keydown', prevent));
    root.querySelector<HTMLElement>('#C')!.focus();
    await userEvent.keyboard('{F6}');
    expect(focused()).toBe('C');
  });

  test('moves no focus at the key after an F6 that the page stops', async () => {
    const { root } = await mountLayout({ parts: panes() });
    const c = root.querySelector<HTMLElement>('#C')!;
    c.focus();
    document.addEventListener('keydown', (event) => event.stopPropagation(), { once: true });
    c.dispatchEvent(f6Event());
    await userEvent.keyboard('x');
    expect(focused()).toBe('C');
  });

  test('loops in a frame', async () => {
    const frame = document.body.appendChild(document.createElement('iframe'));
    onTestFinished(() => frame.remove());
    const page = frame.contentDocument!;
    mount(ResizableLayoutFixture, { spec: { parts: panes() } }, page.body);
    await settle();
    const last = page.querySelector<HTMLElement>('#C')!;
    last.focus();
    expect(last.dispatchEvent(f6Event())).toBe(false);
    expect(page.activeElement?.id).toBe('A');
  });

  test('passes over a pane with no tabbable element and a pane of size 0; works in a disabled root', async () => {
    const { root, spec, exposed } = await mountLayout({
      root: { disabled: true },
      parts: panes({ a: ['A'], c: ['C'] }).map((each) =>
        each.key === 'c' ? { ...each, attrs: { collapsible: true, minSize: 10 } } : each,
      ),
    });
    spec.parts.push({ kind: 'handle', key: 'h3' }, { kind: 'panel', key: 'd', controls: ['D'] });
    await settle();
    (exposed.panels.c as { collapse(): void }).collapse();
    await settle();
    expect(byKey(root, 'c').style.flexGrow).toBe('0');
    root.querySelector<HTMLElement>('#A')!.focus();
    await userEvent.keyboard('{F6}');
    expect(focused()).toBe('D');
  });

  test('a nested root gives the key to the outer root at its last pane', async () => {
    const { root } = await mountLayout({
      parts: panes({ a: ['A'], c: ['C'] }).map((each) =>
        each.key === 'b' ? paneWithRoot('b', xAndY()) : each,
      ),
    });
    root.querySelector<HTMLElement>('#Y')!.focus();
    await userEvent.keyboard('{F6}');
    expect(focused()).toBe('C');
    root.querySelector<HTMLElement>('#X')!.focus();
    await userEvent.keyboard('{F6}');
    expect(focused()).toBe('Y');
  });

  test('a root in an element of the outer root that is not a panel loops in itself', async () => {
    const prevented = recordPrevented();
    const { root } = await mountLayout({
      parts: [
        ...panes({ a: ['A'], b: ['B'] }).slice(0, 3),
        {
          kind: 'element',
          key: 'side',
          controls: ['Side'],
        },
      ],
    });
    // The control in the element that is not a panel is in no pane.
    root.querySelector<HTMLElement>('#Side')!.focus();
    await userEvent.keyboard('{F6}');
    expect(focused()).toBe('Side');
    expect(prevented).toEqual([false]);
  });

  test('a control in a shadow tree counts for its pane', async () => {
    const { root } = await mountLayout({ parts: panes({ a: [], b: ['B'], c: ['C'] }) });
    const shadow = byKey(root, 'a')
      .appendChild(document.createElement('div'))
      .attachShadow({ mode: 'open' });
    shadow.innerHTML = '<slot></slot><button id="in-shadow">In shadow</button>';
    shadow.querySelector<HTMLElement>('#in-shadow')!.focus();
    await userEvent.keyboard('{F6}');
    expect(focused()).toBe('B');
  });

  test('passes over a details with no summary, which takes no focus', async () => {
    const { root } = await mountLayout({ parts: panes() });
    byKey(root, 'b').prepend(document.createElement('details'));
    root.querySelector<HTMLElement>('#A')!.focus();
    await userEvent.keyboard('{F6}');
    expect(focused()).toBe('B');
  });

  test('does not prevent the key when no pane has a control, nor with Ctrl, Alt or Meta, nor after a listener prevented it', async () => {
    const prevented = recordPrevented();
    const { root } = await mountLayout({ parts: panes({}) });
    byKey(root, 'h1').focus();
    await userEvent.keyboard('{F6}');
    expect(document.activeElement).toBe(byKey(root, 'h1'));

    const withControls = await mountLayout({ parts: panes() });
    const b = withControls.root.querySelector<HTMLElement>('#B')!;
    for (const keys of ['{Control>}{F6}{/Control}', '{Alt>}{F6}{/Alt}', '{Meta>}{F6}{/Meta}']) {
      b.focus();
      await userEvent.keyboard(keys);
      expect(document.activeElement).toBe(b);
    }
    b.addEventListener('keydown', (event) => event.preventDefault());
    await userEvent.keyboard('{F6}');
    expect(document.activeElement).toBe(b);
    expect(prevented).toEqual([false, false, false, false, true]);
  });
});

describe('development warnings', () => {
  test.each([
    {
      name: 'two panels with one id',
      parts: [
        { kind: 'panel' as const, key: 'a', attrs: { id: 'same' } },
        { kind: 'panel' as const, key: 'b', attrs: { id: 'same' } },
      ],
      message:
        'Two panels of one root have the id "same". The layout has one size for each id, so the panels cannot have sizes of their own. Give each panel an id of its own.',
    },
    {
      name: 'sizes that cannot sum to 100',
      parts: [
        { kind: 'panel' as const, key: 'a', attrs: { minSize: 60 } },
        { kind: 'panel' as const, key: 'b', attrs: { minSize: 60 } },
      ],
      message:
        'The sizes of the panels cannot sum to 100. The minimum and maximum sizes of the panels leave no layout that fills the root. Raise a `maxSize` or lower a `minSize`.',
    },
    {
      name: 'a collapsible panel that cannot collapse',
      parts: [
        { kind: 'panel' as const, key: 'a', attrs: { collapsible: true, minSize: 0 } },
        { kind: 'panel' as const, key: 'b' },
      ],
      message:
        'The panel "a" is collapsible, and its `minSize` is not greater than its `collapsedSize`. A collapsible panel collapses when it goes below its `minSize`, so this panel cannot collapse. Give the panel a `minSize` that is greater than its `collapsedSize`.',
    },
    {
      name: 'each panel fixed',
      parts: [
        { kind: 'panel' as const, key: 'a', attrs: { rootResizeBehavior: 'fixed' } },
        { kind: 'panel' as const, key: 'b', attrs: { rootResizeBehavior: 'fixed' } },
      ],
      message:
        'Each panel of the root is fixed. A fixed panel keeps its size in pixels when the root changes size, so no panel can take the change, and each panel is proportional. Leave the `rootResizeBehavior` of one panel at `proportional`.',
    },
    {
      name: 'a size prop that is not valid',
      parts: [
        { kind: 'panel' as const, key: 'a', attrs: { minSize: '1fr' } },
        { kind: 'panel' as const, key: 'b' },
      ],
      message:
        'The panel "a" has the minSize "1fr", which is not valid. The panel ignores this size. Use a number of 0 or more, or a string of such a number with an optional unit: "%", "px", "em", "rem", "vh" or "vw".',
    },
  ])('warns one time: $name', async ({ parts, message }) => {
    const { spec } = await mountLayout({ parts });
    spec.parts = [...spec.parts];
    await settle();
    expect(takeReportedMessages()).toEqual([`console.warn: Vase UI: ${message}`]);
  });

  test('a v-if/v-else swap of panels with one id gives no warning', async () => {
    const swap = reactive({ second: false });
    mount(ResizableSwap, { swap });
    await settle();
    swap.second = true;
    await settle();
    expect(takeReportedMessages()).toEqual([]);
  });
});

// The case throws in `setup`, so it is the last of the file.
describe('a part outside the root', () => {
  test('throws an error that names the part and the root', () => {
    expect(String(mountError(ResizableOutsideRoot))).toContain(
      'Vase UI error #53: <Resizable.Panel> must be inside <Resizable.Root>. Without a root the part has no size to read or to change. Put the part inside <Resizable.Root>.',
    );
    takeReportedMessages();
  });
});

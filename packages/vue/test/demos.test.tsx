/// <reference types="vite/client" />
import { afterEach, describe, expect, it, onTestFinished, vi } from 'vitest';
import { userEvent } from 'vitest/browser';
import type { Component } from 'vue';
import {
  expectNoAxeViolations,
  finishAnimations,
  fireEvent,
  flushMicrotasks,
  hydrate,
  mockBrowserToday,
  mockToday,
  renderOnServer,
  screen,
  takeReportedMessages,
  waitFor,
  waitSingleFrame,
  within,
} from '#test-utils';
import { createAppOf, mount } from './render';
import DemoHost from './fixtures/DemoHost.vue';
import DemoFrameSlots from './fixtures/DemoFrameSlots.vue';
import DemoStyles from './fixtures/DemoStyles.vue';
import FormsToast from './fixtures/FormsToast.vue';
import { mountDemo } from './mountDemo';
import { demoVariant } from '../../../docs/.vitepress/components/demoVariant.ts';
import { DEMO_VARIANT_STORAGE_KEY } from '../../../docs/.vitepress/components/demoVariantStorageKey.ts';
import '../../../docs/demos/tailwind.css';
import VeeValidateRules from '../../../docs/examples/forms/VeeValidateRules.vue';

const modules = import.meta.glob<{ default: Component }>(
  [
    '../../../docs/demos/*/*/{css-modules,tailwind}/index.vue',
    '../../../docs/examples/*/demos/*/index.vue',
  ],
  { eager: true },
);

const demos = Object.entries(modules).map(([path, { default: Demo }]) => ({
  name: /\/docs\/(?:demos\/)?(.+?)(?:\/(?:css-modules|tailwind))?\/index\.vue$/.exec(path)![1],
  variant: path.endsWith('/tailwind/index.vue') ? 'tailwind' : 'css-modules',
  // The server command takes a path from the root of this package. A key of the glob is relative
  // to this file.
  file: path.replace(/^\.\.\//, ''),
  Demo,
}));

const sources = import.meta.glob<string>(
  ['../../../docs/demos/**/*.{vue,ts}', '../../../docs/examples/*/demos/**/*.{vue,ts}'],
  { query: '?raw', import: 'default', eager: true },
);

function sourcesThatMatch(pattern: RegExp) {
  expect(Object.keys(sources)).not.toHaveLength(0);
  return Object.entries(sources)
    .filter(([, source]) => pattern.test(source))
    .map(([path]) => path);
}

// Vitest cuts a `$name` value after 40 characters, so two long names can get one title. A `%s`
// value is not cut.
describe.each(demos.map((demo) => [`${demo.name} (${demo.variant})`, demo] as const))(
  '%s',
  (_title, { file, variant, Demo }) => {
    it('mounts with no Vue warning and has no axe violation', async () => {
      mockToday('2026-11-14');
      const { root } = mount(DemoHost, { demos: [{ Demo, variant }] });
      expect(root.querySelector(`[data-demo="${variant}"] > *`)).toBeInTheDocument();
      // Axe checks the page as the first frame paints it. A scroll area measures its viewport in
      // that frame, and the viewport becomes a tab stop.
      await waitSingleFrame();
      await waitSingleFrame();

      await expectNoAxeViolations(root);
    });

    it('hydrates the server render with no mismatch', async () => {
      const serverHtml = await renderOnServer(file);
      // A reader opens the site on another day than the day of its build.
      mockBrowserToday('month');
      await hydrate(Demo, { serverHtml, create: createAppOf });
    });
  },
);

describe('the style sheet of the Tailwind demos', () => {
  // The style sheet has `h-8` and `dark:text-white`, because the Button demo has them.
  it.each([
    {
      name: 'a frame gets utilities and preflight',
      props: { variant: 'tailwind' },
      selector: 'button',
      expected: { height: '32px', 'padding-top': '0px' },
    },
    {
      name: 'an element in <body> outside each frame gets utilities only',
      props: {},
      selector: '.h-8',
      expected: { height: '32px', 'box-sizing': 'content-box' },
    },
    {
      name: 'a CSS-module frame gets nothing',
      props: { variant: 'css-modules' },
      selector: '.h-8',
      expected: { height: '0px', 'box-sizing': 'content-box' },
    },
    {
      name: 'dark: follows the class dark',
      props: { variant: 'tailwind', dark: true },
      selector: 'button',
      expected: { color: 'rgb(255, 255, 255)' },
    },
  ])('$name', ({ props, selector, expected }) => {
    const { root: container } = mount(DemoStyles, props);
    const style = getComputedStyle(container.querySelector(selector)!);

    expect(
      Object.fromEntries(Object.keys(expected).map((name) => [name, style.getPropertyValue(name)])),
    ).toEqual(expected);
  });
});

describe('the frame of a demo', () => {
  afterEach(() => {
    demoVariant.value = 'css-modules';
    delete document.documentElement.dataset.demoVariant;
    localStorage.removeItem(DEMO_VARIANT_STORAGE_KEY);
    scrollTo(0, 0);
  });

  /** The last step of a selection is a call of `scrollBy`, so the test can wait for it. */
  function spyOnScroll() {
    const spy = vi.spyOn(window, 'scrollBy');
    onTestFinished(() => {
      spy.mockRestore();
    });
    return spy;
  }

  it('shows the other variant, keeps the choice and swaps the sources when the reader selects it', async () => {
    const scrollBy = spyOnScroll();
    const { container, user } = await mountDemo(DemoFrameSlots, { sources: true });
    const frame = container.querySelector('.demo-frame');
    const [cssSource, tailwindSource] = container.querySelectorAll('.demo-source');
    const select = screen.getByRole('combobox', { name: 'Styling method' });
    expect(frame).toHaveAttribute('data-demo', 'css-modules');
    expect(frame).toHaveTextContent('CSS Modules demo');
    expect(select).toHaveValue('css-modules');
    expect(select).toHaveAttribute('autocomplete', 'off');
    expect(getComputedStyle(cssSource).display).toBe('block');
    expect(getComputedStyle(tailwindSource).display).toBe('none');

    await user.selectOptions(select, 'tailwind');
    await waitFor(() => expect(scrollBy).toHaveBeenCalledTimes(1));

    expect(frame).toHaveAttribute('data-demo', 'tailwind');
    expect(frame).toHaveTextContent('Tailwind demo');
    expect(document.documentElement.dataset.demoVariant).toBe('tailwind');
    expect(localStorage.getItem(DEMO_VARIANT_STORAGE_KEY)).toBe('tailwind');
    expect(getComputedStyle(cssSource).display).toBe('none');
    expect(getComputedStyle(tailwindSource).display).toBe('block');

    await user.selectOptions(select, 'css-modules');
    await waitFor(() => expect(scrollBy).toHaveBeenCalledTimes(2));

    expect(frame).toHaveAttribute('data-demo', 'css-modules');
    expect(document.documentElement.dataset.demoVariant).toBeUndefined();
    expect(localStorage.getItem(DEMO_VARIANT_STORAGE_KEY)).toBe('css-modules');
    expect(getComputedStyle(cssSource).display).toBe('block');
    expect(getComputedStyle(tailwindSource).display).toBe('none');
  });

  it('shows the stored variant after the mount, as the script in the head set it', async () => {
    document.documentElement.dataset.demoVariant = 'tailwind';

    const { container } = await mountDemo(DemoFrameSlots);

    const frame = container.querySelector('.demo-frame');
    expect(frame).toHaveAttribute('data-demo', 'tailwind');
    expect(frame).toHaveTextContent('Tailwind demo');
    expect(screen.getByRole('combobox', { name: 'Styling method' })).toHaveValue('tailwind');
  });

  it.each([
    {
      name: 'only the default slot',
      variant: 'css-modules',
      text: 'CSS Modules demo',
    },
    {
      name: 'only the tailwind slot',
      variant: 'tailwind',
      text: 'Tailwind demo',
    },
  ])('shows its slot and no select with $name', async ({ variant, text }) => {
    const { container } = await mountDemo(DemoFrameSlots, { only: variant });

    const frame = container.querySelector('.demo-frame');
    expect(frame).toHaveAttribute('data-demo', variant);
    expect(frame).toHaveTextContent(text);
    expect(screen.queryByRole('combobox')).toBeNull();
  });

  it('keeps the select at its place in the window when the demo above it changes height', async () => {
    const scrollBy = spyOnScroll();
    const { container, user } = await mountDemo(DemoFrameSlots, { resize: true });
    const select = screen.getByRole('combobox', { name: 'Styling method' });
    const frame = container.querySelector('.demo-frame')!;
    scrollTo(0, document.documentElement.scrollHeight);
    const top = select.getBoundingClientRect().top;
    const height = frame.getBoundingClientRect().height;

    await user.selectOptions(select, 'tailwind');
    await waitFor(() => expect(scrollBy).toHaveBeenCalledTimes(1));

    expect(frame.getBoundingClientRect().height).toBeGreaterThan(height + 200);
    expect(Math.abs(select.getBoundingClientRect().top - top)).toBeLessThan(1);
  });
});

describe('toast/promise', () => {
  it('handles the rejection of the promise that the manager returns', async () => {
    const reported: Promise<unknown>[] = [];
    const record = ({ promise }: PromiseRejectionEvent) => {
      reported.push(promise);
    };
    window.addEventListener('unhandledrejection', record);
    onTestFinished(() => window.removeEventListener('unhandledrejection', record));
    // The demo rejects its promise when this number is 0.3 or less.
    vi.spyOn(Math, 'random').mockReturnValue(0);
    vi.useFakeTimers();
    onTestFinished(() => {
      vi.useRealTimers();
      vi.restoreAllMocks();
    });
    const { Demo } = demos.find(
      ({ name, variant }) => name === 'toast/promise' && variant === 'css-modules',
    )!;
    await mountDemo(Demo);

    await fireEvent.click(screen.getByRole('button', { name: 'Run promise' }));
    vi.advanceTimersByTime(2000);
    await flushMicrotasks();
    expect(within(screen.getByRole('group')).getByText('Error: operation failed')).toBeVisible();

    // The browser reports each rejection that has no handler in the sequence of the rejections:
    // https://html.spec.whatwg.org/multipage/webappapis.html#notify-about-rejected-promises
    // This rejection is later than the rejection of the demo, so its report is the last one.
    const last = Promise.reject(new Error('The last rejection of the case.'));
    await new Promise<void>((resolve) => {
      const resolveAtLast = ({ promise }: PromiseRejectionEvent) => {
        if (promise === last) {
          window.removeEventListener('unhandledrejection', resolveAtLast);
          resolve();
        }
      };
      window.addEventListener('unhandledrejection', resolveAtLast);
    });

    expect(reported.map((promise) => promise === last)).toEqual([true]);
    // Vitest writes a rejection to the console while a test has a listener for the report.
    expect(takeReportedMessages()).toEqual(['console.error: [object PromiseRejectionEvent]']);
  });
});

describe('toast viewport focus', () => {
  it.each(demos.filter(({ name }) => name === 'toast/hero'))(
    'F6 gives the $variant viewport a visible outline around the toast',
    async ({ Demo }) => {
      await mountDemo(Demo);
      const button = screen.getByRole('button', { name: 'Create toast' });
      await userEvent.click(button);
      const region = screen.getByRole('region', { name: 'Notifications' });
      await userEvent.keyboard('{F6}');
      expect(region).toHaveFocus();
      expect(region.matches(':focus-visible')).toBe(true);
      expect(region.offsetHeight).toBeGreaterThan(0);
      expect(region.offsetWidth).toBeGreaterThan(0);
      expect(getComputedStyle(region).outlineStyle).not.toBe('none');
    },
  );
});

describe('the Tailwind toast demos', () => {
  const tailwind = (name: string) =>
    demos.find((demo) => demo.name === name && demo.variant === 'tailwind')!.Demo;

  it.each([
    { name: 'toast/hero', Demo: tailwind('toast/hero') },
    { name: 'toast/position', Demo: tailwind('toast/position') },
    { name: 'handbook-forms/components/toast', Demo: FormsToast },
  ])(
    '$name: moves a toast in its leave while the toast has the `inert` attribute',
    async ({ Demo }) => {
      // The enter ends at once. The leave lasts until the case ends it.
      const style = document.head.appendChild(document.createElement('style'));
      style.textContent =
        '.v-enter-active { transition-duration: 0.01ms !important } .v-leave-active { transition-duration: 100s !important }';
      onTestFinished(() => style.remove());
      await mountDemo(Demo);
      await fireEvent.click(screen.getByRole('button', { name: 'Create toast' }));
      const toast = await screen.findByRole('group');
      const offset = () => new DOMMatrix(getComputedStyle(toast).transform).m42;
      await waitFor(() => {
        expect(toast).not.toHaveClass('toast-starting');
        expect(offset()).toBe(0);
      });
      await fireEvent.click(within(toast).getByRole('button'));
      await waitFor(() => expect(toast).toHaveClass('toast-ending'));
      expect(toast).toHaveAttribute('inert');
      await finishAnimations(toast);
      // The slide moves the toast by 150% of its height.
      expect(Math.abs(offset())).toBeGreaterThan(50);
    },
  );
});

describe('the form library demos of the Forms page', () => {
  it('updates the VeeValidate field only when the control emits a model update', async () => {
    await mountDemo(VeeValidateRules);
    const input = screen.getByRole('textbox', { name: 'Username' });

    await fireEvent.change(input, { target: { value: 'x' } });
    expect(input).not.toHaveAttribute('data-dirty');
    expect(screen.queryByText('Too short')).toBeNull();

    await fireEvent.input(input, { target: { value: 'y' } });
    await waitFor(() => expect(screen.getByText('Too short')).toBeVisible());
    expect(input).toHaveAttribute('data-dirty');
    await fireEvent.blur(input);
    expect(input).toHaveAttribute('data-touched');
  });

  it.each([{ name: 'handbook-forms/vee-validate' }, { name: 'handbook-forms/tanstack-form' }])(
    '$name: a failed submit moves the focus to the first invalid control',
    async ({ name }) => {
      const [Hero, Demo] = ['handbook-forms/hero', name].map(
        (demoName) => demos.find((demo) => demo.name === demoName)!.Demo,
      );
      // The page has the first demo above this demo, and the fields of both demos have the same
      // names. After a failed submit of the first demo, a search in the document finds its
      // controls first.
      const { user } = await mountDemo(DemoHost, {
        demos: [
          { Demo: Hero, variant: 'tailwind', testId: 'hero' },
          { Demo, variant: 'tailwind', testId: 'demo' },
        ],
      });
      const hero = within(screen.getByTestId('hero'));
      const demo = within(screen.getByTestId('demo'));
      const submit = demo.getByRole('button', { name: 'Launch server' });
      await user.click(hero.getByRole('button', { name: 'Launch server' }));
      await waitFor(() => expect(hero.getByRole('textbox', { name: 'Server name' })).toHaveFocus());

      await user.click(submit);

      await waitFor(() => expect(demo.getByRole('textbox', { name: 'Server name' })).toHaveFocus());

      await user.keyboard('api-server-01');
      await user.click(submit);

      // In the VeeValidate demo, the element named `region` is a hidden input. It moves the focus
      // to the combobox.
      await waitFor(() => expect(demo.getByRole('combobox', { name: 'Region' })).toHaveFocus());
    },
  );
});

describe.each([
  { page: 'Toast', family: 'toast' },
  { page: 'Navigation Menu', family: 'navigation-menu' },
  { page: 'Forms', family: 'handbook-forms' },
])('the demos of the $page page', ({ family }) => {
  const pageDemos = demos.filter(({ name }) => name.startsWith(`${family}/`));
  const methods = [...new Set(pageDemos.map(({ variant }) => variant))];

  it.each(methods.map((method) => ({ method })))(
    'have no axe violation when the page shows them together ($method)',
    async ({ method }) => {
      // The frame shows the other variant of a demo that does not have the selected one.
      const shown = pageDemos.filter(
        ({ name, variant }) =>
          variant === method ||
          !pageDemos.some((other) => other.name === name && other.variant === method),
      );
      await mountDemo(DemoHost, { demos: shown });

      // axe compares the landmarks of the demos only when it reads them together. The viewport of
      // a toast provider is a landmark in a portal, outside the element of the render.
      await expectNoAxeViolations(document.body);
    },
  );
});

describe.each(['light', 'dark'])('menubar/hero (%s)', (theme) => {
  it.each(['css-modules', 'tailwind'])(
    'moves the open trigger background from File to Edit on ArrowRight (%s)',
    async (variant) => {
      const Demo = modules[`../../../docs/demos/menubar/hero/${variant}/index.vue`].default;
      await mountDemo(DemoHost, { class: theme, demos: [{ Demo, variant }] });
      const file = screen.getByRole('menuitem', { name: 'File' });
      const edit = screen.getByRole('menuitem', { name: 'Edit' });
      const closed = getComputedStyle(edit).backgroundColor;

      file.focus();
      await userEvent.keyboard('{Enter}');
      const open = await waitFor(() => {
        expect(screen.getByRole('menuitem', { name: 'New' })).toHaveFocus();
        const color = getComputedStyle(file).backgroundColor;
        expect(color).not.toBe(closed);
        return color;
      });

      await userEvent.keyboard('{ArrowRight}');
      await waitFor(() => {
        expect(screen.getByRole('menu', { name: 'Edit' })).toHaveFocus();
        expect(getComputedStyle(edit).backgroundColor).toBe(open);
        expect(getComputedStyle(file).backgroundColor).toBe(closed);
      });
    },
  );
});

it('shows and hides the same popup in the Motion demo with keepMounted', async () => {
  const { Demo } = demos.find(
    ({ name }) => name === 'handbook-animation/animated-popover-motion-keep-mounted-true',
  )!;
  const { user } = await mountDemo(Demo);
  const trigger = screen.getByRole('button', { name: 'Trigger' });
  const popup = await screen.findByText('Popup');
  expect(getComputedStyle(popup).opacity).toBe('0');

  await user.click(trigger);
  await waitFor(() => expect(getComputedStyle(popup).opacity).toBe('1'));
  expect(popup).toBeVisible();

  await user.click(trigger);
  await waitFor(() => expect(getComputedStyle(popup).opacity).toBe('0'));
  expect(popup).toBeInTheDocument();
});

describe('calendar/hero', () => {
  it('marks the day of the clock as today', async () => {
    mockToday('2027-03-05');
    const { Demo } = demos.find(
      ({ name, variant }) => name === 'calendar/hero' && variant === 'css-modules',
    )!;
    const { container } = await mountDemo(Demo);

    expect([...container.querySelectorAll('[aria-current="date"]')]).toEqual([
      screen.getByRole('button', { name: /March 5, 2027/ }),
    ]);
  });
});

describe('demos', () => {
  it('have no name of Base UI or React in their text or their links', () => {
    expect(sourcesThatMatch(/Base UI|BaseUI|base-ui|\bReact\b|\/react\//)).toEqual([]);
  });

  // VitePress adds no base path to a link in a demo. With a base path other than `/`, a link that
  // starts with `/` misses the page.
  it('start the path of each link to this site with the base path', () => {
    expect(sourcesThatMatch(/\bhref(?:="['`]?|:\s*['"`])\/(?!\/)/)).toEqual([]);
  });

  it('give no calendar a fixed today', () => {
    expect(sourcesThatMatch(/[\s:]today=/)).toEqual([]);
  });
});

import { describe, expect, it, onTestFinished } from 'vitest';
import { nextTick, reactive } from 'vue';
import { Toast } from '@vase-ui/vue/toast';
import { screen, waitFor, waitSingleFrame } from '#test-utils';
import NavigationLayout from './fixtures/NavigationLayout.vue';
import PopupMargin from './fixtures/PopupMargin.vue';
import SelectLayout from './fixtures/SelectLayout.vue';
import { mount } from './render';
import { recordStyleProperty } from './recordStyleProperty';
import { scaleOrigin } from './scaleOrigin';

it.each([true, false])(
  'publishes the first Select frame at zoom in RTL with item alignment %s',
  async (aligned) => {
    const style = document.documentElement.style;
    const zoom = style.zoom;
    style.zoom = '0.9';
    onTestFinished(() => {
      style.zoom = zoom;
    });
    const scene = reactive({ open: false, width: 160 });
    mount(SelectLayout, { scene, aligned });
    const positioner = () => screen.getByTestId('positioner');

    function expectPlacement() {
      const trigger = screen.getByTestId('trigger').getBoundingClientRect();
      if (aligned) {
        const value = screen.getByTestId('value').getBoundingClientRect();
        const item = screen.getByTestId('selected').getBoundingClientRect();
        expect(Math.abs(item.right - value.right)).toBeLessThan(1);
        expect(Math.abs(item.top + item.height / 2 - value.top - value.height / 2)).toBeLessThan(1);
      } else {
        const box = positioner().getBoundingClientRect();
        expect(Math.abs(box.right - trigger.right)).toBeLessThan(1);
        expect(Math.abs(box.top - trigger.bottom)).toBeLessThan(1);
      }
    }

    scene.open = true;
    // The positioner is hidden until its first place.
    await waitFor(() => expect(positioner().style.opacity).toBe(''));

    expectPlacement();
    expect(positioner().dataset.side).toBe(aligned ? 'none' : 'bottom');
    expect(parseFloat(positioner().dataset.width ?? '')).toBeGreaterThan(100);
    expect(positioner().dataset.width).toBe(positioner().style.getPropertyValue('--anchor-width'));
    expect(positioner().dataset.origin).toMatch(/px|%/);
    expect(positioner().dataset.origin).toBe(
      positioner().style.getPropertyValue('--transform-origin'),
    );
    if (aligned) {
      expect(positioner().dataset.height).toMatch(/px$/);
      expect(parseFloat(positioner().dataset.height ?? '')).toBeCloseTo(
        parseFloat(positioner().style.height),
        3,
      );
    }

    scene.open = false;
    await nextTick();
    expect(screen.getByTestId('popup')).not.toBeVisible();
    expect(positioner().style.pointerEvents).toBe('none');
    scene.width = 240;
    scene.open = true;
    await waitSingleFrame();
    expectPlacement();
    expect(screen.getByTestId('popup')).toBeVisible();
    expect(parseFloat(positioner().dataset.width ?? '')).toBeGreaterThan(200);
    expect(positioner().dataset.width).toBe(positioner().style.getPropertyValue('--anchor-width'));
    expect(positioner().dataset.origin).toMatch(/px|%/);
  },
);

it('updates the positioner when the controlled Navigation Menu value changes', async () => {
  const scene = reactive({ active: 'one' });
  mount(NavigationLayout, { scene });
  const { style } = await screen.findByTestId('positioner');
  await waitFor(() => expect(style.getPropertyValue('--positioner-width')).toBe('120px'));

  const popup = screen.getByTestId('popup');
  expect(popup.style.getPropertyValue('--popup-width')).toBe('');
  const widths = recordStyleProperty(popup, '--popup-width');
  scene.active = 'two';
  await waitFor(() => expect(style.getPropertyValue('--positioner-width')).toBe('180px'));
  expect(widths).toContain('120px');

  scene.active = 'one';
  await waitFor(() => expect(style.getPropertyValue('--positioner-width')).toBe('120px'));
});

describe('VUE-194: the transform origin of a popup with a margin', () => {
  const families = [
    'Tooltip',
    'Preview Card',
    'Menu',
    'Context Menu',
    'a submenu of a Menubar',
    'Navigation Menu',
    'Select',
    'Combobox',
    'Autocomplete',
    'an anchored Toast',
  ];

  it.each(families)(
    '%s: the popup grows from the center of the anchor, on its edge',
    async (family) => {
      const anchor = document.body.appendChild(document.createElement('div'));
      anchor.style.cssText = 'position: fixed; left: 100px; top: 200px; width: 50px; height: 20px';
      onTestFinished(() => anchor.remove());
      const toastManager = family === 'an anchored Toast' ? Toast.createToastManager() : undefined;
      mount(PopupMargin, { family, anchor, toastManager });
      const positionerId = toastManager
        ? toastManager.add({
            description: 'Copied',
            timeout: 0,
            positionerProps: { anchor, side: 'bottom', align: 'center', sideOffset: 8 },
          })
        : 'positioner';
      const positioner = () => screen.getByTestId(positionerId);
      await waitFor(() => expect(positioner().style.opacity).toBe(''));
      await waitFor(() =>
        expect(positioner().style.getPropertyValue('--transform-origin')).toMatch(/px/),
      );
      const box = anchor.getBoundingClientRect();
      const origin = scaleOrigin(screen.getByTestId('popup'));
      expect(Math.abs(origin.x - (box.left + box.width / 2))).toBeLessThanOrEqual(0.5);
      expect(Math.abs(origin.y - box.bottom)).toBeLessThanOrEqual(0.5);
    },
  );
});

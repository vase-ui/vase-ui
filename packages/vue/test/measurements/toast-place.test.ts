import { afterEach, expect, test } from 'vitest';
import { userEvent } from 'vitest/browser';

let root: HTMLElement | undefined;
afterEach(() => root?.remove());

const element = (id: string) => document.getElementById(id)!;
const activeId = () => document.activeElement?.id || document.activeElement?.localName;
const frames = () =>
  new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));

function gone() {
  const origin = element('origin');
  origin.remove();
  origin.focus();
}

/** Focuses an element that then leaves the container. */
function leaveWithElement() {
  const span = document.createElement('span');
  span.tabIndex = -1;
  element('vp').append(span);
  span.focus();
  span.remove();
}

const steps: Record<string, (id: string) => void | Promise<void>> = {
  'blur; the toast stays': (id) => element(id).blur(),
  'blur, then the toast leaves': (id) => {
    element(id).blur();
    element('toast').remove();
  },
  'a focus on a gone element, then the toast leaves with the focus': () => {
    gone();
    element('toast').remove();
  },
  'the toast leaves with the focus': () => element('toast').remove(),
  'inert, then the toast leaves': async () => {
    element('toast').inert = true;
    await frames();
    element('toast').remove();
  },
  'an element that leaves with the focus, then the toast leaves': () => {
    leaveWithElement();
    element('toast').remove();
  },
  'a focus on a gone element, an element that leaves with the focus, inert, then the toast leaves':
    async () => {
      gone();
      leaveWithElement();
      element('toast').inert = true;
      await frames();
      element('toast').remove();
    },
};

test('the place of the next Tab', { timeout: 60_000 }, async () => {
  const table: string[] = [];
  for (const [name, step] of Object.entries(steps)) {
    for (const id of ['action', 'vp']) {
      const row: (string | undefined)[] = [];
      for (const key of ['{Tab}', '{Shift>}{Tab}{/Shift}']) {
        root = document.body.appendChild(document.createElement('div'));
        root.innerHTML =
          '<button id="first">First</button><button id="before">Before</button><button id="origin">Origin</button><div id="vp" tabindex="-1"><div id="toast" tabindex="0"><button id="action">Undo</button></div></div><button id="after">After</button><button id="last">Last</button>';
        element(id).focus();
        await step(id);
        await frames();
        row.push(activeId());
        await userEvent.keyboard(key);
        row.push(activeId());
        root.remove();
      }
      table.push(`${name} | ${id} | ${row.join(' ')}`);
    }
  }
  expect(table.join('\n')).toBe('');
});

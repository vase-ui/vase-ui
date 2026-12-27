import { describe, expect, it, onTestFinished, vi } from 'vitest';
import { nextTick, reactive } from 'vue';
import TeleportedElement from '../../test/fixtures/TeleportedElement.vue';
import { flushMicrotasks } from '../../test/flushMicrotasks';
import { mount } from '../../test/render';
import { followRootNode } from './followRootNode';

/** Follows the root node of `element`, and records each root that the effect gets. */
function recordRoots(element: Element) {
  const roots: Node[] = [];
  const stop = followRootNode(element, (root) => {
    roots.push(root);
    return undefined;
  });
  onTestFinished(stop);
  return { roots, stop };
}

/** Records the nodes that observers start to observe, and the observers that disconnect. */
function spyObservers() {
  const observe = vi.spyOn(MutationObserver.prototype, 'observe');
  const disconnect = vi.spyOn(MutationObserver.prototype, 'disconnect');
  onTestFinished(() => {
    observe.mockRestore();
    disconnect.mockRestore();
  });
  return { observe, disconnect };
}

describe('followRootNode', () => {
  it('runs the cleanup before the effect on each new root', async () => {
    const host = document.createElement('div');
    const first = host.attachShadow({ mode: 'open' });
    const otherHost = document.createElement('div');
    const second = otherHost.attachShadow({ mode: 'open' });
    const input = document.createElement('input');
    host.append(input, otherHost);
    document.body.append(host);
    onTestFinished(() => host.remove());
    const calls: [string, Node][] = [];
    onTestFinished(
      followRootNode(input, (root) => {
        calls.push(['effect', root]);
        return () => {
          calls.push(['cleanup', root]);
        };
      }),
    );
    expect(calls).toEqual([['effect', document]]);

    first.append(input);
    await flushMicrotasks();
    second.append(input);
    await flushMicrotasks();

    expect(calls).toEqual([
      ['effect', document],
      ['cleanup', document],
      ['effect', first],
      ['cleanup', first],
      ['effect', second],
    ]);
  });

  it('keeps the effect while the root stays the same', async () => {
    const host = document.createElement('div');
    const shadow = host.attachShadow({ mode: 'open' });
    const input = document.createElement('input');
    shadow.append(input);
    const cleanup = vi.fn();
    const effect = vi.fn(() => cleanup);
    onTestFinished(followRootNode(input, effect));

    shadow.append(document.createElement('span'));
    await flushMicrotasks();

    expect(effect).toHaveBeenCalledOnce();
    expect(cleanup).not.toHaveBeenCalled();
  });

  it('runs the last cleanup once at the stop', async () => {
    const host = document.createElement('div');
    const shadow = host.attachShadow({ mode: 'open' });
    const input = document.createElement('input');
    host.append(input);
    document.body.append(host);
    onTestFinished(() => host.remove());
    const cleanup = vi.fn();
    const stop = followRootNode(input, (root) => () => cleanup(root));
    onTestFinished(stop);
    shadow.append(input);
    await flushMicrotasks();
    expect(cleanup.mock.calls).toEqual([[document]]);

    stop();
    stop();
    host.append(input);
    await flushMicrotasks();

    expect(cleanup.mock.calls).toEqual([[document], [shadow]]);
  });

  it('moves the observer after `Teleport` moves the element and disconnects the document observer', async () => {
    const host = document.createElement('div');
    const container = document.createElement('div');
    const shadow = host.attachShadow({ mode: 'open' });
    shadow.append(container);
    document.body.append(host);
    onTestFinished(() => host.remove());
    const scene = reactive({ moved: false });
    const { root } = mount(TeleportedElement, { to: container, scene });
    const { observe, disconnect } = spyObservers();
    const { roots } = recordRoots(root.querySelector('input')!);
    expect(observe.mock.calls.map(([node]) => node)).toEqual([document]);
    const documentObserver = observe.mock.contexts[0];

    scene.moved = true;
    await nextTick();
    await flushMicrotasks();

    expect(roots).toEqual([document, shadow]);
    expect(observe.mock.calls.map(([node]) => node)).toEqual([document, shadow]);
    expect(disconnect.mock.contexts).toEqual([documentObserver]);
  });

  it.each([{ name: 'the document' }, { name: 'a shadow root' }])(
    'follows an element into a detached tree and back to $name',
    async ({ name }) => {
      const host = document.createElement('div');
      document.body.append(host);
      onTestFinished(() => host.remove());
      const parent = name === 'the document' ? host : host.attachShadow({ mode: 'open' });
      const attached = parent.getRootNode();
      const wrapper = document.createElement('div');
      const other = document.createElement('div');
      const input = document.createElement('input');
      wrapper.append(input);
      parent.append(wrapper);
      const { roots } = recordRoots(input);

      wrapper.remove();
      await flushMicrotasks();
      expect(roots).toEqual([attached, wrapper]);
      other.append(input);
      await flushMicrotasks();
      expect(roots).toEqual([attached, wrapper, other]);
      parent.append(other);
      await flushMicrotasks();
      expect(roots).toEqual([attached, wrapper, other, attached]);
    },
  );

  it('stops both observers of a detached tree', async () => {
    const wrapper = document.createElement('div');
    const input = document.createElement('input');
    wrapper.append(input);
    const { observe, disconnect } = spyObservers();
    const { roots, stop } = recordRoots(input);
    expect(observe.mock.calls.map(([node]) => node)).toEqual([document, wrapper]);

    stop();
    expect(disconnect.mock.contexts).toEqual(observe.mock.contexts);
    document.body.append(wrapper);
    onTestFinished(() => wrapper.remove());
    await flushMicrotasks();

    expect(roots).toEqual([wrapper]);
  });

  it('sees the first attachment of a detached tree to its owner document', async () => {
    const doc = document.implementation.createHTMLDocument();
    const wrapper = doc.createElement('div');
    const input = doc.createElement('input');
    wrapper.append(input);
    const { roots } = recordRoots(input);

    doc.body.append(wrapper);
    await flushMicrotasks();

    expect(roots).toEqual([wrapper, doc]);
  });

  it('shares one observer in a root until the last stop', () => {
    const host = document.createElement('div');
    const shadow = host.attachShadow({ mode: 'open' });
    const first = document.createElement('input');
    const second = document.createElement('input');
    shadow.append(first, second);
    const { observe, disconnect } = spyObservers();
    const { stop: stopFirst } = recordRoots(first);
    const { stop: stopSecond } = recordRoots(second);
    expect(observe).toHaveBeenCalledOnce();

    stopFirst();
    expect(disconnect).not.toHaveBeenCalled();
    stopSecond();
    expect(disconnect.mock.contexts).toEqual(observe.mock.contexts);
  });

  it('stays stopped when the effect stops on a move', async () => {
    const host = document.createElement('div');
    const shadow = host.attachShadow({ mode: 'open' });
    const input = document.createElement('input');
    host.append(input);
    document.body.append(host);
    onTestFinished(() => host.remove());
    const roots: Node[] = [];
    const stop = followRootNode(input, (root) => {
      roots.push(root);
      if (root === shadow) stop();
      return undefined;
    });
    onTestFinished(stop);

    shadow.append(input);
    await flushMicrotasks();
    host.append(input);
    await flushMicrotasks();

    expect(roots).toEqual([document, shadow]);
  });
});

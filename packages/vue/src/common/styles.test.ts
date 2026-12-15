import { describe, expect, it, onTestFinished } from 'vitest';
import { nextTick, reactive } from 'vue';
import { flushMicrotasks, nextEvent } from '#test-utils';
import CSPStyleElements from '../../test/fixtures/CSPStyleElements.vue';
import ScrollAreaTeleport from '../../test/fixtures/ScrollAreaTeleport.vue';
import { mount } from '../../test/render';

const withNonce = { part: 'scroll-area', csp: { nonce: 'test-nonce' } };

function queryDisableScrollbarStyles(root: ParentNode) {
  return Array.from(root.querySelectorAll('style')).filter((element) =>
    element.textContent?.includes('.vase-ui-disable-scrollbar'),
  );
}

describe('the style element of ScrollArea.Root', () => {
  it('keeps one style element for two apps, and removes it with the last app', async () => {
    expect(queryDisableScrollbarStyles(document)).toHaveLength(0);

    const first = mount(CSPStyleElements, withNonce);
    const second = mount(CSPStyleElements, withNonce);
    await nextTick();

    const styles = queryDisableScrollbarStyles(document);
    expect(styles).toHaveLength(1);
    expect(document.head.firstElementChild).toBe(styles[0]);
    expect(styles[0]).toHaveAttribute('nonce', 'test-nonce');
    expect(first.root.querySelector('style')).toBeNull();
    expect(second.root.querySelector('style')).toBeNull();

    first.unmount();

    expect(queryDisableScrollbarStyles(document)).toHaveLength(1);

    second.unmount();

    expect(queryDisableScrollbarStyles(document)).toHaveLength(0);
  });

  it('follows disableStyleElements of the provider', async () => {
    const csp = reactive({ disableStyleElements: true });
    mount(CSPStyleElements, { part: 'scroll-area', csp });
    await nextTick();

    expect(queryDisableScrollbarStyles(document)).toHaveLength(0);

    csp.disableStyleElements = false;
    await nextTick();

    expect(queryDisableScrollbarStyles(document)).toHaveLength(1);

    csp.disableStyleElements = true;
    await nextTick();

    expect(queryDisableScrollbarStyles(document)).toHaveLength(0);
  });

  it('puts the style element in the shadow root of the root, and not in the document', async () => {
    const host = document.createElement('div');
    document.body.append(host);
    const shadowRoot = host.attachShadow({ mode: 'open' });
    onTestFinished(() => host.remove());
    mount(ScrollAreaTeleport, {}, shadowRoot);
    await nextTick();

    const styles = queryDisableScrollbarStyles(shadowRoot);
    expect(styles).toHaveLength(1);
    expect(shadowRoot.firstElementChild).toBe(styles[0]);
    expect(queryDisableScrollbarStyles(document)).toHaveLength(0);
  });

  it('moves the style element when `Teleport` moves the root into a shadow root and back', async () => {
    const host = document.createElement('div');
    const container = document.createElement('div');
    const shadowRoot = host.attachShadow({ mode: 'open' });
    shadowRoot.append(container);
    document.body.append(host);
    onTestFinished(() => host.remove());
    const scene = reactive({ moved: false });
    mount(ScrollAreaTeleport, { container, scene });
    await nextTick();
    expect(queryDisableScrollbarStyles(document)).toHaveLength(1);
    expect(queryDisableScrollbarStyles(shadowRoot)).toHaveLength(0);

    scene.moved = true;
    await flushMicrotasks();
    expect(queryDisableScrollbarStyles(shadowRoot)).toHaveLength(1);
    expect(queryDisableScrollbarStyles(document)).toHaveLength(0);

    scene.moved = false;
    await flushMicrotasks();
    expect(queryDisableScrollbarStyles(document)).toHaveLength(1);
    expect(queryDisableScrollbarStyles(shadowRoot)).toHaveLength(0);
  });

  it('adds the style element only after the consumer attaches the tree to the document', async () => {
    const container = document.createElement('div');
    onTestFinished(() => container.remove());
    mount(ScrollAreaTeleport, { container });
    await nextTick();
    expect(queryDisableScrollbarStyles(document)).toHaveLength(0);
    expect(queryDisableScrollbarStyles(container)).toHaveLength(0);

    document.body.append(container);
    await flushMicrotasks();

    expect(queryDisableScrollbarStyles(document.head)).toHaveLength(1);
    expect(queryDisableScrollbarStyles(container)).toHaveLength(0);
  });

  it('sets the nonce, so that a policy that needs the nonce accepts the style element', async () => {
    const frame = document.createElement('iframe');
    frame.srcdoc =
      '<!doctype html><html><head><meta http-equiv="Content-Security-Policy" content="style-src-elem \'nonce-test-nonce\'"></head><body></body></html>';
    const loaded = new Promise((resolve) => {
      frame.addEventListener('load', resolve, { once: true });
    });
    document.body.append(frame);
    onTestFinished(() => {
      frame.remove();
    });
    await loaded;
    const frameDocument = frame.contentDocument!;
    const violations: (EventTarget | null)[] = [];
    // `nextEvent` resolves in a listener of the control, and the case continues before the event
    // bubbles. A capture listener of the document gets the event before that listener.
    frameDocument.addEventListener(
      'securitypolicyviolation',
      (event) => {
        violations.push(event.target);
      },
      { capture: true },
    );
    mount(CSPStyleElements, withNonce, frameDocument.body);
    // The flush after the mount removes the style element of the first render.
    await nextTick();

    // A style element with no nonce gets no style sheet when the policy is in force. The browser
    // sends the violation events in a later task, in the order of the violations. The event of
    // this element thus comes after the event of each element that connected before it.
    const control = frameDocument.createElement('style');
    control.textContent = 'body{margin:0}';
    await nextEvent(control, 'securitypolicyviolation', {
      action: () => frameDocument.head.append(control),
    });

    expect(control.sheet).toBeNull();
    const styles = queryDisableScrollbarStyles(frameDocument);
    expect(styles).toHaveLength(1);
    expect(styles[0].parentElement).toBe(frameDocument.head);
    expect(styles[0].sheet).not.toBeNull();
    expect(violations).toHaveLength(1);
    expect(violations.at(0)).toBe(control);
  });

  it('writes the nonce attribute on the style element of the first client render', () => {
    const { root: container } = mount(CSPStyleElements, withNonce);

    // The flush that removes this element comes after the mount.
    expect(container.querySelector('style')).toHaveAttribute('nonce', 'test-nonce');
  });
});

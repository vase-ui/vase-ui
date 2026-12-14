import { defineVaporComponent, template } from 'vue';

// The demo icons are functional components that return vnodes. A Vapor app with no interop
// plugin needs the same SVG as a Vapor template.
function svg(node) {
  const element = globalThis.document.createElementNS('http://www.w3.org/2000/svg', node.type);
  for (const [name, value] of Object.entries(node.props ?? {})) {
    if (name === 'style') Object.assign(element.style, value);
    else element.setAttribute(name, value);
  }
  for (const child of node.children ?? []) element.append(svg(child));
  return element;
}

export function vaporIcon(icon) {
  if (import.meta.env.SSR) return icon;
  const node = icon({}, { attrs: {} });
  const create = template(svg(node).outerHTML, 1);
  return defineVaporComponent({ setup: () => create() });
}

type Child = Node | string | null | undefined | false;
type Props = Record<string, unknown>;

/**
 * Create an element. Text always becomes a text node, never HTML, so content
 * typed by players (names, messages) cannot inject markup.
 */
export function el<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  props: Props = {},
  ...children: Child[]
): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  applyProps(node, props);
  append(node, children);
  return node;
}

const SVG_NS = 'http://www.w3.org/2000/svg';

export function svg(tag: string, props: Props = {}, ...children: Child[]): SVGElement {
  const node = document.createElementNS(SVG_NS, tag);
  for (const [name, value] of Object.entries(props)) {
    if (value === undefined || value === null || value === false) continue;
    // The security policy of our pages forbids style attributes, but not setting styles from code.
    if (name === 'style') node.style.cssText = String(value);
    else node.setAttribute(name, String(value));
  }
  append(node, children);
  return node;
}

function append(node: Element, children: Child[]): void {
  for (const child of children) {
    if (child === null || child === undefined || child === false) continue;
    node.append(child);
  }
}

function applyProps(node: HTMLElement, props: Props): void {
  for (const [name, value] of Object.entries(props)) {
    if (value === undefined || value === null || value === false) continue;
    if (name.startsWith('on') && typeof value === 'function') {
      node.addEventListener(name.slice(2).toLowerCase(), value as EventListener);
    } else if (name === 'class') {
      node.className = String(value);
    } else if (name === 'vars') {
      for (const [key, entry] of Object.entries(value as Record<string, string>)) node.style.setProperty(key, entry);
    } else {
      node.setAttribute(name, value === true ? '' : String(value));
    }
  }
}

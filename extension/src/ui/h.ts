/**
 * A tiny element tree for the extension's UI.
 *
 * Badges and cards are described as plain objects and then built with
 * createElement, never innerHTML: pages like X enforce Trusted Types, and
 * token names come from anyone. The same tree prints to escaped HTML, which
 * is what the tests read.
 */
export type Child = El | string | null | undefined | false;

export interface El {
  tag: string;
  attrs: Record<string, string>;
  children: Child[];
}

export function h(tag: string, attrs: Record<string, string | number | boolean | null | undefined> = {}, ...children: (Child | Child[])[]): El {
  const clean: Record<string, string> = {};
  for (const [k, v] of Object.entries(attrs)) {
    if (v === false || v === null || v === undefined) continue;
    clean[k] = v === true ? '' : String(v);
  }
  return { tag, attrs: clean, children: children.flat() };
}

const SVG_NS = 'http://www.w3.org/2000/svg';
const VOID = new Set(['br', 'img', 'input', 'path', 'circle', 'rect']);

export function escapeHtml(s: string): string {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

/** Only these attribute names are ever written; anything else (on*, style from data) is dropped. */
const SAFE_ATTR =
  /^(class|checked|id|role|title|href|target|rel|type|tabindex|part|style|width|height|viewBox|d|fill|stroke|stroke-width|stroke-linejoin|stroke-linecap|opacity|transform|x|y|xmlns|aria-[a-z]+|data-[a-z-]+)$/;

/** Links may only go to http(s) pages. */
const safeHref = (v: string) => (/^https?:\/\//i.test(v) ? v : '#');

const attrValue = (k: string, v: string) => (k === 'href' ? safeHref(v) : v);

export function toHtml(node: Child): string {
  if (!node) return '';
  if (typeof node === 'string') return escapeHtml(node);
  const attrs = Object.entries(node.attrs)
    .filter(([k]) => SAFE_ATTR.test(k))
    .map(([k, v]) => (v === '' ? ` ${k}` : ` ${k}="${escapeHtml(attrValue(k, v))}"`))
    .join('');
  if (VOID.has(node.tag) && node.children.length === 0) return `<${node.tag}${attrs}/>`;
  return `<${node.tag}${attrs}>${node.children.map(toHtml).join('')}</${node.tag}>`;
}

/** Builds real DOM nodes. SVG elements (and everything inside an <svg>) get the SVG namespace. */
export function toDom(node: Child, doc: Document = document, inSvg = false): Node | null {
  if (!node) return null;
  if (typeof node === 'string') return doc.createTextNode(node);
  const svg = inSvg || node.tag === 'svg';
  const el = svg ? doc.createElementNS(SVG_NS, node.tag) : doc.createElement(node.tag);
  for (const [k, v] of Object.entries(node.attrs)) {
    if (!SAFE_ATTR.test(k) || k === 'xmlns') continue;
    // Through CSSOM, which a page's style-src CSP allows, unlike a style attribute.
    if (k === 'style') (el as HTMLElement | SVGElement).style.cssText = v;
    else el.setAttribute(k, attrValue(k, v));
  }
  for (const c of node.children) {
    const child = toDom(c, doc, svg);
    if (child) el.appendChild(child);
  }
  return el;
}

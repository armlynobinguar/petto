import { describe, expect, it } from 'vitest';
import { h, toHtml } from './h';

describe('h / toHtml', () => {
  it('prints elements, attributes and text', () => {
    expect(toHtml(h('a', { class: 'x', href: 'https://playpetto.xyz/pet/1', hidden: false }, 'Open ', h('b', {}, 'pet')))).toBe(
      '<a class="x" href="https://playpetto.xyz/pet/1">Open <b>pet</b></a>',
    );
  });

  it('escapes text and attributes, so a token name can never become markup', () => {
    expect(toHtml(h('span', { title: '"><img src=x onerror=alert(1)>' }, '<script>alert(1)</script>'))).toBe(
      '<span title="&quot;&gt;&lt;img src=x onerror=alert(1)&gt;">&lt;script&gt;alert(1)&lt;/script&gt;</span>',
    );
  });

  it('drops event handlers and other unknown attributes', () => {
    expect(toHtml(h('span', { onclick: 'alert(1)', onmouseover: 'x', srcdoc: 'x', 'aria-label': 'ok' }))).toBe('<span aria-label="ok"></span>');
  });

  it('only links to http(s)', () => {
    expect(toHtml(h('a', { href: 'javascript:alert(1)' }))).toBe('<a href="#"></a>');
    expect(toHtml(h('a', { href: 'data:text/html,x' }))).toBe('<a href="#"></a>');
  });

  it('skips empty children and flattens lists', () => {
    expect(toHtml(h('ul', {}, [h('li', {}, '1'), null, false, h('li', {}, '2')], undefined))).toBe('<ul><li>1</li><li>2</li></ul>');
  });

  it('self-closes SVG paths', () => {
    expect(toHtml(h('svg', { viewBox: '0 0 1 1' }, h('path', { d: 'M0 0' })))).toBe('<svg viewBox="0 0 1 1"><path d="M0 0"/></svg>');
  });
});

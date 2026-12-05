import { describe, expect, it } from 'vitest';
import { sharePageHtml, type SharePageMeta } from '../_lib/share';

const meta: SharePageMeta = {
  redirect: 'https://playpetto.xyz/pet/Dez',
  title: 'Mochi the $BONK Puppo is THRIVING',
  description: 'Best day ever!',
  url: 'https://playpetto.xyz/s/Dez',
  image: 'https://playpetto.xyz/api/share/Dez/card.png',
  imageAlt: 'Mochi the Puppo',
};

const content = (html: string, key: string) => new RegExp(`<meta (?:name|property)="${key}" content="([^"]*)"`).exec(html)?.[1];

describe('sharePageHtml', () => {
  const html = sharePageHtml(meta);

  it('carries a large-image preview for X and Open Graph', () => {
    expect(content(html, 'twitter:card')).toBe('summary_large_image');
    expect(content(html, 'twitter:image')).toBe(meta.image);
    expect(content(html, 'og:image')).toBe(meta.image);
    expect(content(html, 'og:image:width')).toBe('1200');
    expect(content(html, 'og:image:height')).toBe('630');
    expect(content(html, 'og:title')).toBe(meta.title);
    expect(content(html, 'og:url')).toBe(meta.url);
  });

  it('sends people straight on to the pet', () => {
    expect(html).toContain(`<meta http-equiv="refresh" content="0; url=${meta.redirect}" />`);
    expect(html).toContain(`<link rel="canonical" href="${meta.redirect}" />`);
    expect(html).toContain(`<a href="${meta.redirect}">`);
  });

  it('keeps share pages out of search results', () => {
    expect(html).toContain('<meta name="robots" content="noindex" />');
  });

  it('escapes token text so it cannot break out of the tags', () => {
    const evil = sharePageHtml({ ...meta, title: '"><script>alert(1)</script>', description: "it's <b>" });
    expect(evil).not.toContain('<script>');
    expect(content(evil, 'og:title')).toBe('&quot;&gt;&lt;script&gt;alert(1)&lt;/script&gt;');
    expect(content(evil, 'og:description')).toBe('it&apos;s &lt;b&gt;');
  });

  it('leaves og:url out when there is no canonical share URL', () => {
    expect(content(sharePageHtml({ ...meta, url: undefined }), 'og:url')).toBeUndefined();
  });
});

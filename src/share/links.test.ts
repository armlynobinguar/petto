import { describe, expect, it } from 'vitest';
import { ShareLinkError, shareUrls, xIntentUrl } from './links';

const BONK = 'DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263';

describe('shareUrls', () => {
  it('builds the share page, card image and profile on the given site', () => {
    expect(shareUrls('https://playpetto.xyz', BONK)).toEqual({
      page: `https://playpetto.xyz/s/${BONK}`,
      image: `https://playpetto.xyz/api/share/${BONK}/card.png`,
      profile: `https://playpetto.xyz/pet/${BONK}`,
    });
  });

  it('ignores any path or trailing slash on the origin', () => {
    expect(shareUrls('https://preview.vercel.app/zoo/', BONK).page).toBe(`https://preview.vercel.app/s/${BONK}`);
  });

  it('refuses anything that is not a mint address', () => {
    expect(() => shareUrls('https://playpetto.xyz', '../admin')).toThrow(ShareLinkError);
    expect(() => shareUrls('https://playpetto.xyz', '')).toThrow(ShareLinkError);
  });

  it('refuses origins that are not http(s)', () => {
    expect(() => shareUrls('javascript:alert(1)', BONK)).toThrow(ShareLinkError);
    expect(() => shareUrls('not a url', BONK)).toThrow(ShareLinkError);
  });
});

describe('xIntentUrl', () => {
  it('opens the X composer with the text and link encoded', () => {
    const url = new URL(xIntentUrl('My $BONK pet is thriving! #Petto', 'https://playpetto.xyz/s/x'));
    expect(url.origin + url.pathname).toBe('https://x.com/intent/post');
    expect(url.searchParams.get('text')).toBe('My $BONK pet is thriving! #Petto');
    expect(url.searchParams.get('url')).toBe('https://playpetto.xyz/s/x');
  });

  it('leaves the link out when there is none', () => {
    expect(new URL(xIntentUrl('hi')).searchParams.has('url')).toBe(false);
  });

  it('keeps & and # in the text from breaking the query', () => {
    const url = new URL(xIntentUrl('A & B #tag'));
    expect(url.searchParams.get('text')).toBe('A & B #tag');
    expect([...url.searchParams.keys()]).toEqual(['text']);
  });
});

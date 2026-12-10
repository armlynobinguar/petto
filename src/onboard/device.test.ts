import { describe, expect, it } from 'vitest';
import { isIOS, isPhoneOrTablet, isStandalone, readHints } from './device';

const IPHONE = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_2 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.2 Mobile/15E148 Safari/604.1';
const IPAD_DESKTOP = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.2 Safari/605.1.15';
const ANDROID = 'Mozilla/5.0 (Linux; Android 15; Pixel 9) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/141.0 Mobile Safari/537.36';
const WINDOWS = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/141.0 Safari/537.36';

describe('device hints', () => {
  it('spots iPhones, and iPads that pretend to be Macs', () => {
    expect(isIOS({ userAgent: IPHONE, maxTouchPoints: 5 })).toBe(true);
    expect(isIOS({ userAgent: IPAD_DESKTOP, maxTouchPoints: 5 })).toBe(true);
    expect(isIOS({ userAgent: IPAD_DESKTOP, maxTouchPoints: 0 })).toBe(false);
    expect(isIOS({ userAgent: ANDROID, maxTouchPoints: 5 })).toBe(false);
  });

  it('tells phones from desktops', () => {
    expect(isPhoneOrTablet({ userAgent: ANDROID, maxTouchPoints: 5 })).toBe(true);
    expect(isPhoneOrTablet({ userAgent: IPHONE, maxTouchPoints: 5 })).toBe(true);
    expect(isPhoneOrTablet({ userAgent: WINDOWS, maxTouchPoints: 0 })).toBe(false);
    // Touchscreen laptops are still desktops.
    expect(isPhoneOrTablet({ userAgent: WINDOWS, maxTouchPoints: 10 })).toBe(false);
  });

  it('knows when it runs as an installed app', () => {
    expect(isStandalone({ standaloneMedia: true })).toBe(true);
    expect(isStandalone({ standaloneMedia: false, iosStandalone: true })).toBe(true);
    expect(isStandalone({ standaloneMedia: false })).toBe(false);
  });

  it('reads empty hints outside a browser', () => {
    expect(readHints()).toEqual({ userAgent: '', maxTouchPoints: 0, standaloneMedia: false });
  });
});

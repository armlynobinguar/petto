import { CSS } from '../ui/styles';

let sheet: CSSStyleSheet | null = null;

/**
 * A closed shadow root carrying Petto's styles. A constructed stylesheet is
 * shared by every root and isn't blocked by a page's style-src; a <style>
 * element is the fallback where they aren't supported.
 */
export function shadowWithStyles(host: HTMLElement): ShadowRoot {
  const root = host.attachShadow({ mode: 'closed' });
  try {
    if (!sheet) {
      sheet = new CSSStyleSheet();
      sheet.replaceSync(CSS);
    }
    root.adoptedStyleSheets = [sheet];
  } catch {
    const style = host.ownerDocument.createElement('style');
    style.textContent = CSS;
    root.appendChild(style);
  }
  return root;
}

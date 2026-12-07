/**
 * @solana/web3.js for code that also runs in Edge Functions (the Blink and fan
 * wall endpoints, and what they import from src/).
 *
 * web3.js points browsers at its browser build through an object-form
 * "browser" field. Vercel's Edge bundler ignores that form and takes "module",
 * the Node build, which imports http, https, zlib and stream: the deploy then
 * fails. Importing the browser build by path works everywhere, and Vite
 * resolves the bare import to this same file, so the app keeps one copy.
 */
export * from '@solana/web3.js/lib/index.browser.esm.js';

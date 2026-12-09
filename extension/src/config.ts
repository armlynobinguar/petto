/**
 * The Petto site the extension talks to. The build script bakes it in
 * (PETTO_ORIGIN, default https://playpetto.xyz), so a dev build can point at
 * `pnpm dev` on localhost.
 */
declare const __PETTO_ORIGIN__: string | undefined;

export const ORIGIN: string = typeof __PETTO_ORIGIN__ === 'string' && __PETTO_ORIGIN__ ? __PETTO_ORIGIN__ : 'https://playpetto.xyz';

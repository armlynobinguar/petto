export function parseOrigin(argv: string[], env: Record<string, string | undefined>): string;
export function buildManifest<T extends object>(template: T, version: string, origin: string): T & { version: string; host_permissions: string[] };
export function buildExtension(opts?: { origin?: string; out?: string; log?: (msg: string) => void }): Promise<string>;
